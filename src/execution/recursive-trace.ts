import type {
  ArrayFrame,
  ArrayTrace,
  ExecutionMetrics,
  PreparedTrace,
  StepMetadata,
  Variables,
} from './trace';

export type ArrayCell = { readonly array: string; readonly index: number };

type RecursiveOperation =
  | {
      readonly type: 'enter';
      readonly call: string;
      readonly parent: string | null;
      readonly array: string;
      readonly function: 'sort';
    }
  | {
      readonly type: 'enter';
      readonly call: string;
      readonly parent: string;
      readonly array: string;
      readonly function: 'merge';
      readonly left: string;
      readonly right: string;
    }
  | { readonly type: 'return' | 'base' | 'merged'; readonly call: string }
  | {
      readonly type: 'subarray';
      readonly call: string;
      readonly array: string;
      readonly from: string;
      readonly start: number;
      readonly end: number;
    }
  | {
      readonly type: 'variable';
      readonly call: string;
      readonly name: string;
      readonly value: number;
    }
  | {
      readonly type: 'pointers';
      readonly call: string;
      readonly i: number;
      readonly j: number;
      readonly k: number;
    }
  | {
      readonly type: 'compare';
      readonly call: string;
      readonly left: ArrayCell;
      readonly right: ArrayCell;
    }
  | { readonly type: 'read'; readonly call: string; readonly cell: ArrayCell }
  | {
      readonly type: 'write';
      readonly call: string;
      readonly cell: ArrayCell;
      readonly value: number;
    }
  | {
      readonly type: 'copy';
      readonly phase?: 'selection' | 'remainder';
      readonly call: string;
      readonly from: ArrayCell;
      readonly to: ArrayCell;
      readonly value: number;
    }
  | { readonly type: 'complete' };

export type RecursiveEvent = StepMetadata & RecursiveOperation;
export type ExecutionTrace = ArrayTrace | RecursiveTrace;

export interface RecursiveTrace {
  readonly kind: 'recursive';
  readonly id: string;
  readonly rootArray: string;
  readonly initial: StepMetadata & { readonly input: readonly number[] };
  readonly events: readonly RecursiveEvent[];
}

export interface RecursiveCall {
  readonly id: string;
  readonly parent: string | null;
  readonly array: string;
  readonly depth: number;
  readonly function: 'sort' | 'merge';
  readonly status: 'active' | 'returned';
  readonly base: boolean;
  readonly variables: Variables;
  readonly result?: readonly number[];
}

export interface MergeFrame {
  readonly call: string;
  readonly left: string;
  readonly right: string;
  readonly destination: string;
  readonly written: readonly number[];
  readonly completed: boolean;
}

export interface RecursiveState {
  readonly rootArray: string;
  readonly arrays: Readonly<Record<string, readonly number[]>>;
  readonly calls: Readonly<Record<string, RecursiveCall>>;
  readonly splits: Readonly<Record<string, readonly string[]>>;
  readonly stack: readonly string[];
  readonly merge?: MergeFrame;
  readonly compared?: readonly [ArrayCell, ArrayCell];
  readonly selected?: ArrayCell;
  readonly written?: ArrayCell;
}

export interface PreparedRecursiveTrace extends PreparedTrace<
  ArrayFrame & { readonly recursive: RecursiveState }
> {
  readonly kind: 'recursive';
  readonly id: string;
  readonly initialInput: readonly number[];
}

export const zeroRecursiveMetrics = Object.freeze({
  comparisons: 0,
  swaps: 0,
  reads: 0,
  writes: 0,
  sortingCalls: 0,
  maxDepth: 0,
  merges: 0,
  auxiliaryElements: 0,
  subarrayWrites: 0,
  mergeWrites: 0,
}) satisfies ExecutionMetrics;
