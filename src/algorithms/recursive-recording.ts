import type { RecursiveEvent, RecursiveTrace } from '@/execution/recursive-trace';
import { MAX_TRACE_EVENTS } from './recording';

/** Language-neutral observer bridge for the current recursive array producers. */
export type RecursiveObserver = (
  site: string,
  type: string,
  call: string,
  a?: string,
  b?: string,
  i?: number,
  j?: number,
  value?: number,
  c?: string,
) => void;

export function sourceSites(source: string) {
  const sites = new Map<string, number>();
  for (const [index, line] of source.split('\n').entries()) {
    const site = line.match(/@step (\w+)\s*$/)?.[1];
    if (!site) continue;
    if (sites.has(site)) throw new Error(`Duplicate source marker: ${site}.`);
    sites.set(site, index + 1);
  }
  return sites;
}

export function recordRecursiveTrace(
  id: string,
  input: readonly number[],
  file: string,
  sites: ReadonlyMap<string, number>,
  run: (values: number[], observe: RecursiveObserver) => void,
): RecursiveTrace {
  const events: RecursiveEvent[] = [];
  const initial = [...input];
  const emit: RecursiveObserver = (
    site,
    type,
    call,
    a = '',
    b = '',
    i = 0,
    j = 0,
    value = 0,
    c = '',
  ) => {
    if (events.length >= MAX_TRACE_EVENTS - 1)
      throw new RangeError('Recursive trace event limit reached.');
    const line = sites.get(site);
    if (!line) throw new Error(`Missing source marker ${site} in ${file}.`);
    const meta = { id: `step-${events.length + 1}`, call, source: { file, line } };
    const cell = (array: string, index: number) => ({ array, index });
    switch (type) {
      case 'sort':
        events.push({
          ...meta,
          type: 'enter',
          function: 'sort',
          parent: a || null,
          array: call,
          description: 'Enter merge sort.',
        });
        break;
      case 'merge':
        events.push({
          ...meta,
          type: 'enter',
          function: 'merge',
          parent: a,
          array: a,
          left: b,
          right: c,
          description: 'Start merging the sorted halves.',
        });
        break;
      case 'base':
        events.push({
          ...meta,
          type,
          description: 'A half with at most one element is already sorted.',
        });
        break;
      case 'return':
        events.push({ ...meta, type, description: 'Return to the caller.' });
        break;
      case 'merged':
        events.push({ ...meta, type, description: 'The destination contains the merged result.' });
        break;
      case 'subarray':
        events.push({
          ...meta,
          type,
          array: a,
          from: call,
          start: i,
          end: j,
          description: `Copy indices ${i} through ${j - 1} into a new half.`,
        });
        break;
      case 'variable':
        events.push({ ...meta, type, name: a, value: i, description: `Set ${a} to ${i}.` });
        break;
      case 'pointers':
        events.push({
          ...meta,
          type,
          i,
          j,
          k: value,
          description: `Advance the pointers to i = ${i}, j = ${j}, k = ${value}.`,
        });
        break;
      case 'compare':
        events.push({
          ...meta,
          type,
          left: cell(a, i),
          right: cell(b, j),
          description: `Compare left[${i}] with right[${j}].`,
        });
        break;
      case 'copy': {
        const remainder = site.startsWith('drain');
        events.push({
          ...meta,
          type,
          from: cell(a, i),
          phase: remainder ? 'remainder' : 'selection',
          to: cell(b, j),
          value,
          description: `${remainder ? 'Copy remaining value' : 'Copy selected value'} ${value} to destination[${j}].`,
        });
        break;
      }
      default:
        throw new Error(`Unsupported recursive observer event: ${type}.`);
    }
  };
  run([...initial], emit);
  events.push({ id: 'complete', type: 'complete', description: 'Merge sort finished.' });
  return {
    id,
    kind: 'recursive',
    rootArray: 'root',
    initial: { id: 'initial', input: initial, description: 'Load the input array.' },
    events,
  };
}
