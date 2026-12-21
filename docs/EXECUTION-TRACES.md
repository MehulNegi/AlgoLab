# Execution traces and playback

## Contract and invariants

`ArrayTrace` is a readonly TypeScript contract with an `array` kind, a trace ID, an initial step, and ordered events. The initial step carries the input, optional variables, and the same ID and description metadata as events. Every step can have a source location with a positive, one-based line number and an optional file label. Source locations are descriptive and do not execute or load code.

- Engine step 0 is the initial frame. Event at index `i` produces step `i + 1`. The preview displays human-readable step numbers starting at 1.
- Every step ID must be nonempty and unique within its trace, including the initial ID. Trace IDs and descriptions must be nonempty. IDs are opaque strings.
- The array has fixed length and zero-based indices. Inputs, event values, and variables accept finite numbers, strings, booleans, and null. Inputs and index lists must be dense.
- Each frame carries the current operation, description, and optional source location. Highlights and source metadata are local to each frame. Variables, values, and counters carry forward.
- Completion is optional. When supplied, it must be the final event. Playback ends at the last frame, including traces without a completion event. An empty event list still exposes the initial frame.

| Event        | Frame behavior                                                                                             | Counter                 |
| ------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------- |
| Initial step | Copy initial values and variables. Start with no highlighted indices.                                      | All zero                |
| `compare`    | Highlight one array operand for a scalar comparison, or two for an array comparison. Values remain intact. | One comparison          |
| `swap`       | Exchange the values at two indices and highlight both. A same-index swap is valid.                         | One swap                |
| `read`       | Highlight the read index and leave its value intact.                                                       | One read                |
| `write`      | Replace the value at an index and highlight it. Writing the same value is valid.                           | One write               |
| `shift`      | Copy the value at `from` to `to`, where `to === from + 1`, and highlight both cells.                       | One shift and one write |
| `highlight`  | Highlight the supplied indices. Repeated indices collapse into one. An empty list highlights nothing.      | None                    |
| `variable`   | Set or replace a named scalar variable.                                                                    | None                    |
| `source`     | Mark a required source location.                                                                           | None                    |
| `describe`   | Display the supplied description.                                                                          | None                    |
| `complete`   | Mark the terminal event.                                                                                   | None                    |

Counters measure explicit trace events. A comparison or swap does not implicitly increment reads or writes. A producer can record those operations separately when it wants them counted. Bubble Sort records actual index reads and writes. Its swap frame applies both writes atomically, and its following write events count the individual stores using the same values. A shift counts its destination write and requires a separate read event when the implementation reads its source. The source remains intact, so a shift can show temporary duplicates while a saved key is held in variables. Key insertion is a regular write. The optional `shifts` counter is absent until the first shift and reads as zero for enabled displays. Highlights are event-local, so playback has no persistent sorted-element overlay.

## Interpreter

`prepareArrayTrace(input)` accepts unknown input and throws `TraceValidationError` for malformed known fields, unknown event types, or invalid array indices. Validation messages identify the affected part of the trace. Extra fields are ignored. The result exposes `initialInput`, `finalStep`, and `frameAt(step)`. Frame lookup throws `RangeError` outside the integer range. It returns frozen frames with frozen nested values, highlights, variables, source locations, and metrics. The interpreter leaves the input untouched and retains no dependencies on its mutable fields.

Frames are prepared eagerly so arbitrary frame lookup is constant-time. Arrays are shared across unaffected frames and copied on writes, shifts, and swaps. Variables and counters are copied only when updated. Preparation retains one frame per step and can use more memory for long traces with frequent mutations. Checkpoints or compact deltas can be evaluated when real workloads justify them. Each trace kind validates and interprets its own events. Both use the same immutable frame preparation and the generic `PreparedTrace<Frame>` interface.

## Playback

`createPlaybackController(preparedTrace, options?)` exposes `getSnapshot`, `subscribe`, `play`, `pause`, `next`, `previous`, `restart`, `seek`, `jumpToEnd`, `setSpeed`, `loadTrace`, and `dispose`. A snapshot includes the selected frame, zero-based step, total frame count, status, and speed multiplier. Subscribe returns an unsubscribe function. A subscriber can then read the same snapshot object until state changes.

| Action                 | Transition                                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Start or load a trace  | Select step 0 and pause, or report `ended` for an initial-only trace. Loading preserves speed.                         |
| Play or tick           | Play from the current position if there is a subsequent step. Each tick advances one step and ends on the final frame. |
| Pause                  | Keep the current step and cancel the timer.                                                                            |
| Next or previous       | Move one step within bounds and end automatic playback.                                                                |
| Seek                   | Select the requested step. Preserve playback before the final frame if already playing.                                |
| Restart or jump to end | Select the initial or final frame and end automatic playback.                                                          |
| Set speed              | Keep the step and status. When playing, begin a new delay at the selected speed.                                       |
| Dispose                | Cancel scheduling, release subscribers, and make subsequent actions inert.                                             |

Any active position before the final frame is `paused` or `playing`. The final frame is always `ended`. Seeking to an invalid index or setting a nonpositive or nonfinite speed throws `RangeError` without changing playback. A same-position seek and unchanged speed leave the current timer intact. The default base delay is 900 ms divided by speed, bounded to the host timer range. A pure transition function selects the next position. The controller owns a single one-shot timer and ignores obsolete callbacks after a seek, speed change, pause, reload, or disposal. Tests can use fake timers or inject an asynchronous scheduler.

## React integration

`usePlayback(trace)` returns `{ snapshot, actions }` via `useSyncExternalStore`. Give it an immutable trace with stable identity. A new trace prop creates a new controller at default speed, while calling the controller's `loadTrace` explicitly preserves the current speed. Construction schedules no work. Layout cleanup pauses the old controller on unmount or replacement, and React releases the subscription. Pausing allows React Strict Mode to rehearse cleanup and subscribe again without reusing a disposed controller. Non-React consumers can call `dispose` when permanently finished. The production workspace uses `usePreparedPlayback(preparedTrace)` after validating and preparing a trace at the run boundary.

## Synthetic integration example

```ts
import { prepareArrayTrace } from '@/execution/interpreter';
import { createPlaybackController } from '@/execution/playback';
import type { ArrayTrace } from '@/execution/trace';

const demonstration = {
  kind: 'array',
  id: 'synthetic-write',
  initial: { id: 'start', description: 'Load one value.', input: [10] },
  events: [
    { id: 'write', type: 'write', index: 0, value: 14, description: 'Replace the first value.' },
    { id: 'finish', type: 'complete', description: 'Finish the demonstration.' },
  ],
} as const satisfies ArrayTrace;

const playback = createPlaybackController(prepareArrayTrace(demonstration));
playback.next();
console.log(playback.getSnapshot().frame.values); // [14]
playback.previous();
console.log(playback.getSnapshot().frame.values); // [10]
playback.dispose();
```

For a developer-authored implementation, keep the computation in a plain TypeScript module. Capture the input before the run and use either an optional observer or an adjacent adapter to record typed events with stable step IDs. Record observed reads, comparisons, swaps, and writes in execution order. Supply optional source locations and variable changes as needed. Prepare the finished trace once and pass it to the controller, or supply the raw trace to the React hook. Test the implementation's result separately from its trace. [Adding algorithms](ADDING-ALGORITHMS.md) describes registry integration and workspace resource limits.

## Recursive array traces

A `recursive` trace supplies a root array ID and an initial input. Each call has
its own ID, an explicit parent or null for root, an array ID, and a role. Sorting
calls are nodes in the recursion tree. Helpers are separate stack frames and
inherit the parent sorting depth. Root sorting depth is **zero**. Each frame
exposes a stack, immutable array and call records, per-call locals, and the
current merge operands and written positions.

| Event                      | Validation and replay                                                                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Enter                      | Unique ID and a valid top-of-stack parent. A merge starts after both child sorts return, and uses their arrays and the parent's destination.                                                                 |
| Subarray                   | Create a unique array from the active call's recorded source range. The range must be nonempty and within bounds. Replay materializes the copy as one structural step.                                       |
| Base case and return       | Base case applies to a sorting call before it splits. Return must match the stack top. A merge must finish before returning. Returned nodes keep their result snapshot.                                      |
| Variable and pointers      | Update locals of the active call. Merge pointer positions include the exhausted position just past the last element.                                                                                         |
| Compare, read, write, copy | Array references must exist, be visible to the active call, and be in range. Copy validates the recorded value against its source and applies the actual store. Remainder copies clear the prior comparison. |
| Merged and complete        | The merge destination must be fully written before reporting a merge. Completion needs a returned root and is the last event.                                                                                |

Replay uses structural sharing for unchanged arrays, scopes, stack, and metrics.
It retains a frame per event and keeps allocated arrays reachable for reconstruction.
A pending node represents an existing subarray that has yet to start a sorting
call. Replay does not forecast subarrays. Seeking restores the tree, active
context, pointers, comparisons, and destination writes from the same frame.

### Recursive operation metrics

- **Comparisons** counts one element comparison. A two-operand comparison includes
  two logical array reads. Loop bounds, pointer checks, and length reads are excluded.
- **Reads and writes** count logical element accesses. A copy from a merge operand
  adds one source read and one destination write. A subarray copy adds one read
  and one subarray write per copied element. Merge writes are shown as a separate
  subset of writes. Observer work is excluded.
- **Sort calls** includes root and base cases. **Max depth** starts at zero and
  excludes helper frames. **Merges** counts completed helper merges.
- **Auxiliary cells** counts cumulative elements created in temporary subarrays.
  It excludes the caller's array, trace snapshots, allocation headers, and GC
  overhead. It measures logical allocation volume, rather than peak live space
  or bytes.

For `[2, 1]` the split copies two cells, the helper compares once and copies two
cells back. This gives 6 reads, 4 writes (2 split and 2 merge), 3 sort calls, depth
1, 1 merge, and 2 auxiliary cells. At length 24 the tree has 47 sorting calls,
23 merges and 112 cumulative auxiliary cells. The event bound is 639, including
completion, which fits the existing 4,000-event budget.
