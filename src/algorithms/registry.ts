import type { ArrayTrace } from '@/execution/trace';
import { bubbleSort } from './bubble-sort';
import bubbleSortSource from './bubble-sort.ts?raw';
import { recordArrayTrace } from './recording';

export const MAX_INPUT_SIZE = 64;
export const MAX_ABSOLUTE_VALUE = 1_000_000;

export interface InputConstraints {
  readonly minSize: number;
  readonly maxSize: number;
  readonly minValue: number;
  readonly maxValue: number;
}

export interface AlgorithmSource {
  readonly file: string;
  readonly language: 'TypeScript' | 'JavaScript' | 'Plain text';
  readonly text: string;
}

export interface AlgorithmDefinition {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  readonly description: string;
  readonly inputType: 'integer-array';
  readonly defaultInput: readonly number[];
  readonly constraints: InputConstraints;
  readonly complexity?: {
    readonly best?: string;
    readonly average?: string;
    readonly worst?: string;
    readonly space?: string;
    readonly stable?: boolean;
    readonly inPlace?: boolean;
    readonly adaptive?: boolean;
  };
  readonly source?: AlgorithmSource;
}

export type AlgorithmRegistration = AlgorithmDefinition &
  (
    | { readonly availability: 'unimplemented'; readonly execute?: never }
    | { readonly availability: 'implemented'; readonly execute: (input: number[]) => ArrayTrace }
  );

export function validateInput(input: readonly number[], limits: InputConstraints): void {
  if (input.length < limits.minSize || input.length > limits.maxSize) {
    throw new RangeError(`Enter between ${limits.minSize} and ${limits.maxSize} integers.`);
  }
  for (const value of input) {
    if (!Number.isSafeInteger(value) || value < limits.minValue || value > limits.maxValue) {
      throw new RangeError(
        `Values must be integers from ${limits.minValue} to ${limits.maxValue}.`,
      );
    }
  }
}

export function createAlgorithmRegistry(entries: readonly AlgorithmRegistration[]) {
  const registry = new Map<string, AlgorithmRegistration>();
  for (const entry of entries) {
    if (!entry.id.trim() || registry.has(entry.id)) {
      throw new Error(`Missing or duplicate algorithm ID: ${entry.id}`);
    }
    const { minSize, maxSize, minValue, maxValue } = entry.constraints;
    if (
      ![minSize, maxSize, minValue, maxValue].every(Number.isSafeInteger) ||
      minSize < 0 ||
      maxSize < minSize ||
      maxSize > MAX_INPUT_SIZE ||
      minValue < -MAX_ABSOLUTE_VALUE ||
      maxValue > MAX_ABSOLUTE_VALUE ||
      maxValue < minValue
    ) {
      throw new RangeError(`Invalid input constraints for ${entry.id}.`);
    }
    validateInput(entry.defaultInput, entry.constraints);
    registry.set(entry.id, entry);
  }

  return {
    entries: Object.freeze([...registry.values()]),
    get: (id: string) => registry.get(id),
  };
}

export const algorithmRegistry = createAlgorithmRegistry([
  {
    id: 'bubble-sort',
    name: 'Bubble Sort',
    category: 'Sorting',
    difficulty: 'Beginner',
    description:
      'The optimized Bubble Sort implementation exits when a pass completes without swaps.',
    availability: 'implemented',
    complexity: {
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1) excluding trace recording',
      stable: true,
      inPlace: true,
      adaptive: true,
    },
    source: { file: 'bubble-sort.ts', language: 'TypeScript', text: bubbleSortSource },
    execute: (input) => recordArrayTrace('bubble-sort', input, bubbleSort),
    inputType: 'integer-array',
    defaultInput: [12, 7, 24, -4, 0, 9],
    constraints: { minSize: 0, maxSize: 24, minValue: -999, maxValue: 999 },
  },
]);
