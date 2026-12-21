import mergeSortJava from '../../sorting/merge-sort/MergeSort.java?raw';
import { mergeSortLimits } from '../../sorting/merge-sort/limits';
import {
  recordRecursiveTrace,
  sourceSites,
  type RecursiveObserver,
} from '../../recursive-recording';
import type { ExecutionTrace } from '@/execution/recursive-trace';
import { insertionSortLimits } from '../../sorting/insertion-sort/limits';
import type { InputConstraints } from '../../registry';
import type { ArrayEvent, ArrayTrace } from '@/execution/trace';
import { recordArrayTrace, MAX_TRACE_EVENTS } from '../../recording';
import { selectionSortLimits } from '../../sorting/selection-sort/limits';
import { bubbleSortLimits } from '../../sorting/bubble-sort/limits';

export type JavaTraceListener = (
  line: number,
  type: string,
  description: string,
  index: number,
  second: number,
  name: string | null,
  value: number,
  booleanValue: boolean,
) => void;

type JavaProgram = (values: Int32Array, listen: JavaTraceListener, maxEvents: number) => void;

export interface JavaPrograms {
  traceBubbleSort: JavaProgram;
  traceSelectionSort: JavaProgram;
  traceInsertionSort: JavaProgram;
  traceMergeSort: (values: Int32Array, listen: RecursiveObserver, maxEvents: number) => void;
}

const registrations = new Map<
  string,
  {
    entry: Exclude<keyof JavaPrograms, 'traceMergeSort'>;
    name: string;
    file: string;
    limits: InputConstraints;
  }
>([
  [
    'bubble-sort',
    {
      entry: 'traceBubbleSort',
      name: 'Bubble Sort',
      file: 'BubbleSort.java',
      limits: bubbleSortLimits,
    },
  ],
  [
    'selection-sort',
    {
      entry: 'traceSelectionSort',
      name: 'Selection Sort',
      file: 'SelectionSort.java',
      limits: selectionSortLimits,
    },
  ],
  [
    'insertion-sort',
    {
      entry: 'traceInsertionSort',
      name: 'Insertion Sort',
      file: 'InsertionSort.java',
      limits: insertionSortLimits,
    },
  ],
] as const);

export function hasJavaPrograms(programs: Partial<JavaPrograms>): programs is JavaPrograms {
  return (
    typeof programs.traceMergeSort === 'function' &&
    [...registrations.values()].every(({ entry }) => typeof programs[entry] === 'function')
  );
}

export function isJavaInt(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= -2147483648 &&
    value <= 2147483647
  );
}

export function runJavaProgram(
  programs: Partial<JavaPrograms>,
  algorithm: 'bubble-sort' | 'selection-sort' | 'insertion-sort',
  input: readonly number[],
): ArrayTrace;
export function runJavaProgram(
  programs: Partial<JavaPrograms>,
  algorithm: string,
  input: readonly number[],
): ExecutionTrace;
export function runJavaProgram(
  programs: Partial<JavaPrograms>,
  algorithm: string,
  input: readonly number[],
): ExecutionTrace {
  if (algorithm === 'merge-sort') {
    validateJavaInput(input, mergeSortLimits, 'Merge Sort');
    const run = programs.traceMergeSort;
    if (!run) throw new Error('The Java module is missing its bundled entry point.');
    return recordRecursiveTrace(algorithm, input, 'MergeSort.java', mergeSites, (values, emit) => {
      run(Int32Array.from(values), emit, MAX_TRACE_EVENTS);
    });
  }
  const registration = registrations.get(algorithm);
  if (!registration) throw new Error('Unknown bundled Java algorithm.');
  validateJavaInput(input, registration.limits, registration.name);
  const run = programs[registration.entry];
  if (!run) throw new Error('The Java module is missing its bundled entry point.');
  return recordJavaArrayTrace(algorithm, input, run, registration.file);
}

const mergeSites = sourceSites(mergeSortJava);

function validateJavaInput(input: readonly number[], limits: InputConstraints, name: string) {
  const { minSize, maxSize, minValue, maxValue } = limits;
  if (
    !Array.isArray(input) ||
    input.length < minSize ||
    input.length > maxSize ||
    Array.from(input).some((value) => !isJavaInt(value) || value < minValue || value > maxValue)
  ) {
    throw new RangeError(
      `Java ${name} accepts ${minSize}–${maxSize} integers from ${minValue} to ${maxValue}.`,
    );
  }
}

function recordJavaArrayTrace(
  algorithm: string,
  input: readonly number[],
  run: JavaProgram,
  file: string,
) {
  return recordArrayTrace(algorithm, input, (values, emit) => {
    let step = 0;
    run(
      Int32Array.from(values),
      (line, type, description, index, second, name, value, booleanValue) => {
        const metadata = {
          id: `java-${++step}`,
          description,
          source: { file, line },
        };
        let event: ArrayEvent;
        switch (type) {
          case 'read':
            event = { ...metadata, type, index };
            break;
          case 'write':
            event = { ...metadata, type, index, value };
            break;
          case 'shift':
            event = { ...metadata, type, from: index, to: second };
            break;
          case 'compare':
            event = { ...metadata, type, indices: second === -1 ? [index] : [index, second] };
            break;
          case 'swap':
            event = { ...metadata, type, indices: [index, second] };
            break;
          case 'highlight':
            event = { ...metadata, type, indices: [index] };
            break;
          case 'variable':
            if (!name) throw new Error('Java variable event is missing its name.');
            event = { ...metadata, type, name, value: booleanValue ? value !== 0 : value };
            break;
          case 'describe':
          case 'complete':
            event = { ...metadata, type };
            break;
          default:
            throw new Error(`Unsupported Java trace event: ${type}.`);
        }
        emit(event);
      },
      MAX_TRACE_EVENTS,
    );
  });
}
