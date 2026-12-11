export type TraceValue = number | string | boolean | null;
export type Variables = Readonly<Record<string, TraceValue>>;

export interface SourceLocation {
  readonly line: number;
  readonly file?: string;
}

interface StepMetadata {
  readonly id: string;
  readonly description: string;
  readonly source?: SourceLocation;
}

export type ArrayEvent = StepMetadata &
  (
    | { readonly type: 'compare'; readonly indices: readonly [number] | readonly [number, number] }
    | { readonly type: 'shift'; readonly from: number; readonly to: number }
    | { readonly type: 'swap'; readonly indices: readonly [number, number] }
    | { readonly type: 'read'; readonly index: number }
    | { readonly type: 'write'; readonly index: number; readonly value: TraceValue }
    | { readonly type: 'highlight'; readonly indices: readonly number[] }
    | { readonly type: 'variable'; readonly name: string; readonly value: TraceValue }
    | { readonly type: 'source'; readonly source: SourceLocation }
    | { readonly type: 'describe' | 'complete' }
  );

export interface ArrayTrace {
  readonly kind: 'array';
  readonly id: string;
  readonly initial: StepMetadata & {
    readonly input: readonly TraceValue[];
    readonly variables?: Variables;
  };
  readonly events: readonly ArrayEvent[];
}

export interface ExecutionMetrics {
  readonly comparisons: number;
  readonly swaps: number;
  readonly reads: number;
  readonly writes: number;
  readonly shifts?: number;
}

export interface ArrayFrame {
  readonly id: string;
  readonly operation: 'initial' | ArrayEvent['type'];
  readonly description: string;
  readonly source?: SourceLocation;
  readonly values: readonly TraceValue[];
  readonly highlights: readonly number[];
  readonly variables: Variables;
  readonly metrics: ExecutionMetrics;
}

export interface PreparedTrace<Frame> {
  readonly finalStep: number;
  frameAt(step: number): Frame;
}

export interface PreparedArrayTrace extends PreparedTrace<ArrayFrame> {
  readonly kind: 'array';
  readonly id: string;
  readonly initialInput: readonly TraceValue[];
}

export class TraceValidationError extends Error {
  constructor(location: string, message: string) {
    super(`${location}: ${message}`);
    this.name = 'TraceValidationError';
  }
}
