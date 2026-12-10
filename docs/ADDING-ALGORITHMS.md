# Adding algorithms

## Write and test the implementation

The first developer-authored implementation lives in `src/algorithms/bubble-sort.ts` and exposes this signature:

```ts
import type { ArrayObserver } from './recording';

export declare function bubbleSort(values: number[], observe?: ArrayObserver): void;
```

Bubble Sort operates on the supplied array in place. The observer is optional, so callers can run the function with just the array. The nine tests in `tests/bubble-sort.test.ts` verify correctness independently from playback. Use this separation when onboarding future developer-authored algorithms.

## Record explicit events

The optional `ArrayObserver` accepts an `ArrayEvent`. Emit only operations that your implementation performs, in execution order. Give each event a unique step ID within the run. The recorder reserves the ID `initial` for its initial frame.

The recorder makes a working copy, captures the original input, and collects the events you emit. It adds the initial frame metadata. It leaves completion, operation events, and source locations to you. This synthetic fixture illustrates the API using two manually authored events:

```ts
import { recordArrayTrace } from '@/algorithms/recording';

const demonstration = recordArrayTrace('synthetic-write', [-2, 0, -2], (_values, emit) => {
  emit({ id: 'replace', type: 'write', index: 0, value: 0, description: 'Synthetic write.' });
  emit({ id: 'finish', type: 'complete', description: 'End the demonstration.' });
});
```

This trace has one write, zero comparisons, zero swaps, and zero reads. Events explicitly drive each counter. A swap contributes one swap. Emit read and write events separately only when they should count as individual operations under your instrumentation.

## Register the implementation

Bubble Sort is registered as `implemented` in `src/algorithms/registry.ts`. A future entry can follow its adapter pattern after its correctness tests pass:

```ts
execute: (input) => recordArrayTrace('bubble-sort', input, bubbleSort);
```

`AlgorithmRegistration` combines ID, name, category, difficulty, description, input type, default input, and constraints with optional complexity and source metadata. Implemented entries provide `execute(input: number[]): ArrayTrace`. Unimplemented entries have no adapter. The registry rejects duplicate IDs and invalid input bounds or defaults. Adding an entry populates the category selector automatically. The synthetic demo is a separate fixture and stays outside the registry.

The visualizer validates the draft and passes a fresh mutable array to the adapter. The returned trace must start with the submitted input in the same order. The engine prepares immutable frames, and the React adapter subscribes to playback updates. Editing the draft preserves a loaded trace until the next successful run.

## Associate real source

For a TypeScript implementation, import its actual text with Vite's `?raw` suffix:

```ts
import bubbleSortSource from './bubble-sort.ts?raw';

// Add to the registration.
const source = { file: 'bubble-sort.ts', language: 'TypeScript', text: bubbleSortSource } as const;
```

Use one-based locations such as `source: { file: 'bubble-sort.ts', line: actualLine }` on events. Omit `file` to refer to the registered primary source. The viewer highlights only an in-range line whose file matches the source. Update event locations when editing the source and cover significant mappings in your tests. Missing source or locations are allowed.

## Workspace limits

| Resource       | Limit                                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Integer array  | Each registration sets its own size and value limits, within 64 cells and ±1,000,000. Bubble Sort is configured for 0–24 values from −999 to 999. |
| Input text     | 4,096 characters. Empty input is valid when the selected algorithm permits zero cells.                                                            |
| Trace          | Up to 4,000 events plus the initial frame. Writes must be safe integers within ±1,000,000.                                                        |
| Trace metadata | Up to 64 named variables, 64 indices in an explicit highlight, and 512 characters per checked text field.                                         |

Adapters run synchronously on the client. The recorder limits emitted events during execution, and the visualizer checks the returned trace before allocating prepared frames. Keep experiments small enough that an individual developer-authored run remains responsive. [Execution engine reference](EXECUTION-TRACES.md)

## Bubble Sort instrumentation

The observer records `n` at initialization, `i` when a pass begins, and `j` when an adjacent pair is visited. It records the reset of `swapped` for each pass and its first transition to true. The variable inspector retains the latest recorded value for each name across frames. A no-swap pass emits an early-exit description at the existing break. Runs with fewer than two values emit initialization and completion.

Each comparison records two array reads. An exchange records two additional reads and two writes. The swap event applies the exchange atomically during replay, and the following write events record the actual destinations and values without changing the already exchanged frame. The trace limit stays at 4,000 events. At the 24-element limit, there are at most 276 comparisons and 23 passes. With up to nine events per comparison, three per pass, and up to three for initialization, early exit, and completion, the upper bound is 2,556 events.

The source viewer uses the registered raw TypeScript. When editing the implementation, update its one-based line table and run the integration tests. Index highlighting describes the active event. The current contract has no persistent sorted-element state.
