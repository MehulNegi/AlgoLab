# Adding algorithms

## Write and test the implementation

The first developer-authored implementation lives in `src/algorithms/sorting/bubble-sort/bubble-sort.ts` and exposes this signature:

```ts
import type { ArrayObserver } from '../../recording';

export declare function bubbleSort(values: number[], observe?: ArrayObserver): void;
```

Bubble Sort operates on the supplied array in place. The observer is optional, so callers can run the function with just the array. The nine tests in `tests/bubble-sort.test.ts` verify correctness independently from playback. Use this separation when onboarding future developer-authored algorithms.

## Run native correctness tests

Keep each algorithm's language files together under `src/algorithms/<category>/<algorithm>/`. The Bubble Sort Python implementation is `src/algorithms/sorting/bubble-sort/bubble_sort.py`. The Java implementation is `src/algorithms/sorting/bubble-sort/BubbleSort.java`. Both accept a mutable array-like input, update it in place, and return no sorted collection.

From the repository root, run the standard-library Python tests with Python 3.9 or newer:

```sh
PYTHONPATH=src/algorithms/sorting/bubble-sort python3 -m unittest discover -s tests/python -p 'test_bubble_sort.py' -v
```

Run the Java harness with a JDK that provides both `javac` and `java`. Use the same JDK for compilation and execution:

```sh
mkdir -p .build/java/bubble-sort
javac --release 17 -d .build/java/bubble-sort \
  src/algorithms/runtimes/java/ArrayObserver.java \
  src/algorithms/sorting/bubble-sort/BubbleSort.java \
  tests/java/BubbleSortTest.java tests/java/BubbleSortTraceTest.java
java -cp .build/java/bubble-sort BubbleSortTest &&
java -cp .build/java/bubble-sort BubbleSortTraceTest
```

Java class files under `.build/` and Python bytecode are ignored by Git. The native Bubble Sort suites include the TypeScript correctness scenarios and an all-equal array. Future algorithms can follow the same structure with native tests under `tests/python/` and `tests/java/` and a per-algorithm Java build directory. Keep native correctness tests independent of browser registration and trace instrumentation. Python runs in the browser through Pyodide. Java runs through the native harness and the TeaVM-generated browser module.

## Selection Sort correctness exercises

The three developer-owned implementations under `src/algorithms/sorting/selection-sort/` are executable in the visualizer. Run each correctness suite independently from the repository root:

```sh
npx vitest run tests/selection-sort.test.ts
PYTHONPATH=src/algorithms/sorting/selection-sort python3 -m unittest discover -s tests/python -p 'test_selection_sort.py' -v
mkdir -p .build/java/selection-sort
javac --release 17 -d .build/java/selection-sort \
  src/algorithms/runtimes/java/ArrayObserver.java \
  src/algorithms/sorting/selection-sort/SelectionSort.java tests/java/SelectionSortTest.java &&
java -cp .build/java/selection-sort SelectionSortTest
```

Plain `npm test` runs the TypeScript correctness suite and the integration tests. For Selection Sort, the existing trace recorder counts two reads per comparison and two additional reads and two writes per real swap. The minimum-index variable and highlight events add no array operations. A pass with the minimum already in place records completion without a swap. In the inspector, `minIndex` identifies the current candidate even when a comparison highlights two indices.

Adding Selection Sort required three observer integrations and source projections, a registry entry, an entry in each Worker’s bundled dispatch, and one TeaVM compiler include. The Java bridge now accepts the existing highlight event. The execution engine, Worker lifecycle, and playback controls serve both algorithms. As the catalogue grows, a shared manifest could consolidate bundled IDs, limits, and source filenames. Source-location validation could also be centralized across languages.

## Insertion Sort correctness exercises

The three executable implementations live in `src/algorithms/sorting/insertion-sort/`. The exercises check the caller's array after each call. Run them independently from the repository root:

```sh
npx vitest run tests/insertion-sort.test.ts
PYTHONPATH=src/algorithms/sorting/insertion-sort python3 -m unittest discover -s tests/python -p 'test_insertion_sort.py' -v
mkdir -p .build/java/insertion-sort
javac --release 17 -d .build/java/insertion-sort \
  src/algorithms/runtimes/java/ArrayObserver.java \
  src/algorithms/sorting/insertion-sort/InsertionSort.java tests/java/InsertionSortTest.java &&
java -cp .build/java/insertion-sort InsertionSortTest
```

The application suite includes the Insertion Sort correctness and trace tests. To run all native Python suites, including the Merge Sort exercise:

```sh
PYTHONPATH=src/algorithms/sorting/bubble-sort:src/algorithms/sorting/selection-sort:src/algorithms/sorting/insertion-sort:src/algorithms/sorting/merge-sort:src/algorithms/runtimes/python python3 -m unittest discover -s tests/python -v
```

Insertion Sort uses a one-index comparison for the array operand against its saved `key`. A successful rightward copy emits a `shift` after the separate read. The interpreter applies the destination write on the shift frame, so no additional write event is needed. Inserting the saved key emits a normal write. When the position is unchanged, the pass records a note and leaves writes unchanged. The comparison observer sits behind the original short-circuit boundary check.

For `[5, 3, 4, 1, 2]`, the four passes make 1, 2, 3, and 4 element comparisons. The last pass compares the saved 2 with 1 after three shifts. Including that terminating comparison gives 10 comparisons, 8 shifts, 22 reads, 12 writes, and zero swaps.

## Merge Sort correctness exercises

The developer-authored implementations live in `src/algorithms/sorting/merge-sort/`. The matching suites check the caller's array after each call, including an input of 24 values. Run them independently from the repository root:

```sh
npx vitest run tests/merge-sort.test.ts

PYTHONPATH=src/algorithms/sorting/merge-sort python3 -m unittest discover -s tests/python -p 'test_merge_sort.py' -v

mkdir -p .build/java/merge-sort
javac --release 17 -d .build/java/merge-sort \
  src/algorithms/sorting/merge-sort/MergeSort.java tests/java/MergeSortTest.java &&
java -cp .build/java/merge-sort MergeSortTest
```

The TypeScript suite also runs as part of plain `npm test`. The full native Python
suite above discovers Merge Sort with the other sorts. The pre-integration baseline
was 169 application tests, 51 Python tests, 47 Java correctness cases, and one Java
observer test. Compile into a fresh directory and run the Java harness only if
`javac --release 17` succeeds.

### Register a recursive algorithm

Keep the standalone function and its algorithmic approach. Add optional observer
calls next to executed operations. For Merge Sort, structural identities use the
root ID and append a left or right suffix for each new half. The helper has a
separate call ID and references its parent's destination array. Those names are a
producer convention. The interpreter uses explicit parent and array references.

1. Emit balanced call entries and returns and register each copied array before
   referencing it. Record the source range immediately after the real copy.
2. Emit merge comparisons from the operands the implementation read. Capture the
   selected value from its actual read and send one copy event after its store.
   Report pointer values at initialization and after each update. Keep ordinary
   callers able to run without an observer.
3. Use executable `@step` source markers for the observer bridge. Update the
   reviewed clean projection when the algorithm changes and test significant
   mappings. Python implicit returns can be visible only in Instrumented view.
4. Register the trace kind and adapters, extend the two bundled Worker dispatch
   paths, and add Java to the TeaVM compiler includes. Exercise the same inputs
   through the native, generated Java, and browser paths.
5. Reuse `PreparedTrace.frameAt`, the shared controls, history, and source viewer.
   Extend the view for the algorithm's state if it has no merge helper.

See the [recursive trace contract](EXECUTION-TRACES.md#recursive-array-traces)
for validation and logical operation counts.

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

Run Python trace tests together with the native correctness suite:

```sh
PYTHONPATH=src/algorithms/sorting/bubble-sort:src/algorithms/runtimes/python python3 -m unittest discover -s tests/python -p 'test_bubble_sort*.py' -v
```

## Register a bundled Python implementation

1. Write and test a plain Python algorithm in its own directory. Keep an optional observer parameter so normal callers can run it without records.
2. Emit explicit events through `observe(line, event_type, description, **details)`. Supply the one-based executable line for the operation, its typed event name, and the fields required by the [ArrayTrace contract](EXECUTION-TRACES.md). Emit completion explicitly. The Python recorder creates IDs, snapshots the input, and caps the event count.
3. Add its ID, raw source, real filename, function name, and constraints to the fixed program map in `src/algorithms/runtimes/python/pyodide.worker.ts`. Share those constraints with the registration. Add the Python implementation slot in `src/algorithms/registry.ts`, using `createPythonAdapter(algorithmId)` and the same raw source used by the Worker.
4. Where needed, create a guarded clean projection and a test for the executable-to-display mapping. The visualizer reads it from the existing source registration. It needs no per-algorithm or per-language changes.

Use fixture-based native trace tests to verify access counts and source locations. The Python and TypeScript Bubble Sort versions count two array reads per comparison and two more reads plus two writes per exchange. The atomic swap event changes the replay array and increments the swap count. Subsequent write events reflect the actual values assigned. Observer bookkeeping is excluded.

## Register a bundled Java implementation

1. Keep the developer-owned Java source in its algorithm directory. Keep the original callable method and delegate to an overload with a nullable `ArrayObserver`. Native callers can continue using the original method.
2. Emit through the observer's `variable`, `flag`, `read`, `write`, `pair`, and `note` helpers with one-based Java source locations. Only emit actual operations. Bubble Sort records the first read into `temp`, the second read before the left assignment, the atomic swap after both assignments, and two write events for the actual assigned values. Capturing temporary values for trace events does not add an array access.
3. Add the file to the compiler includes in `tools/java/pom.xml`, export a fixed entry point with `@JSExport` in `JavaPrograms.java`, and dispatch to the export in `src/algorithms/runtimes/java/trace.ts`. Reuse the trace bridge and validate the algorithm's input limits before making an `Int32Array`. Register the bundled ID with `createJavaAdapter` alongside the same raw Java source that Maven compiles.
4. Add a guarded clean source projection and tests. Keep locations for observable Java statements, and let the existing source inspector explain unmapped completion or instrumentation lines. Run the native tests, `npm run build:java`, and the generated-module tests.

See [Java build and runtime](MULTI-LANGUAGE-ARCHITECTURE.md#java-build-and-runtime) for the pinned toolchain and CI requirements.

## Register a TypeScript implementation

Bubble Sort has an implemented TypeScript slot in `src/algorithms/registry.ts`. A developer-authored TypeScript implementation can use this pattern after its correctness tests pass:

```ts
{
  language: 'typescript',
  status: 'implemented',
  runtime: {
    status: 'available',
    adapter: createTypeScriptAdapter((input) => recordArrayTrace('bubble-sort', input, bubbleSort)),
  },
}
```

`AlgorithmRegistration` holds shared metadata and an array of language implementations. Each slot owns its adapter, runtime availability, source, and any language-specific input limits. Add a single learning entry with the same stable ID in `src/content/dsa.ts`. Each algorithm contributes at most once to the implementation count. The synthetic demo stays outside the registry.

The workspace validates a submitted input snapshot and asynchronously requests a trace. The TypeScript recorder makes the mutable working copy. The result must start with the submitted input in the same order. Editing a draft preserves the loaded trace until another run succeeds. Switching implementation languages resets the workspace session. See [Multi-language architecture](MULTI-LANGUAGE-ARCHITECTURE.md) for adapter details and future Python and Java paths.

## Associate real source

For a TypeScript implementation, import its actual text with Vite's `?raw` suffix:

```ts
import bubbleSortSource from './sorting/bubble-sort/bubble-sort.ts?raw';

// Add to the TypeScript implementation slot.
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

The TypeScript runtime adapter exposes an async lifecycle around synchronous client-side execution. The recorder limits emitted events during execution, and the visualizer checks the returned trace before allocating prepared frames. Keep experiments small enough that an individual developer-authored run remains responsive. [Execution engine reference](EXECUTION-TRACES.md)

## Bubble Sort instrumentation

The observer records `n` at initialization, `i` when a pass begins, and `j` when an adjacent pair is visited. It records the reset of `swapped` for each pass and its first transition to true. The variable inspector retains the latest recorded value for each name across frames. A no-swap pass emits an early-exit description at the existing break. Runs with fewer than two values emit initialization and completion.

Each comparison records two array reads. An exchange records two additional reads and two writes. The swap event applies the exchange atomically during replay, and the following write events record the actual destinations and values without changing the already exchanged frame. The trace limit stays at 4,000 events. At the 24-element limit, there are at most 276 comparisons and 23 passes. With up to nine events per comparison, three per pass, and up to three for initialization, early exit, and completion, the upper bound is 2,556 events.

The source viewer uses the selected language’s registered raw source. When editing the implementation, update its one-based line table and run the integration tests. Index highlighting describes the active event. The current contract has no persistent sorted-element state.

## Add an algorithm lesson

Add an `AlgorithmLesson` keyed by the catalogue ID in `src/content/lessons/` and register it in the lesson lookup. Supply the summary, teaching sections, illustrative array snapshots, guided input and checkpoints, quiz questions, and related catalogue IDs. The shared Overview owns headings, layout, controls, and navigation. Prerequisites and complexity facts come from the catalogue and registry.

Use semantic frame predicates for checkpoints, such as the first comparison or a change in an observed variable. Choose checkpoints in execution order and use a small input. The Overview runs the registered TypeScript implementation, validates the trace, and shows only the curated frames through the existing playback controller. Test that each predicate still matches after changes to trace instrumentation. Quiz choices need one correct answer and feedback for every option.
