import type { ArrayEvent, ArrayTrace } from '@/execution/trace';
import { recordArrayTrace, MAX_TRACE_EVENTS } from '../../recording';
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

export interface JavaPrograms {
  traceBubbleSort(values: Int32Array, listen: JavaTraceListener, maxEvents: number): void;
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
  programs: JavaPrograms,
  algorithm: string,
  input: readonly number[],
): ArrayTrace {
  if (algorithm !== 'bubble-sort') throw new Error('Unknown bundled Java algorithm.');
  const { minSize, maxSize, minValue, maxValue } = bubbleSortLimits;
  if (
    !Array.isArray(input) ||
    input.length < minSize ||
    input.length > maxSize ||
    Array.from(input).some((value) => !isJavaInt(value) || value < minValue || value > maxValue)
  ) {
    throw new RangeError(
      `Java Bubble Sort accepts ${minSize}–${maxSize} integers from ${minValue} to ${maxValue}.`,
    );
  }
  return recordArrayTrace(algorithm, input, (values, emit) => {
    let step = 0;
    programs.traceBubbleSort(
      Int32Array.from(values),
      (line, type, description, index, second, name, value, booleanValue) => {
        const metadata = {
          id: `java-${++step}`,
          description,
          source: { file: 'BubbleSort.java', line },
        };
        let event: ArrayEvent;
        switch (type) {
          case 'read':
            event = { ...metadata, type, index };
            break;
          case 'write':
            event = { ...metadata, type, index, value };
            break;
          case 'compare':
          case 'swap':
            event = { ...metadata, type, indices: [index, second] };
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
