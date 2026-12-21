# Architecture

AlgoLab is a React single-page application built with Vite and strict TypeScript. React Router handles deep links and browser history. Tailwind v4 exposes design tokens and provides utility classes. Shared controls follow the shadcn/ui convention of owning component code locally over Radix primitives. Radix provides dialog focus management and accessible tooltip behavior. Lucide provides icons, and Fontsource bundles Geist and JetBrains Mono for local delivery.

## Modules

| Location                    | Responsibility                                                                    |
| --------------------------- | --------------------------------------------------------------------------------- |
| `src/main.tsx`              | Application entry point and router                                                |
| `src/app/`                  | Shell, route registration, workspace navigation, global CSS and tokens            |
| `src/routes/`               | Page-level layouts and route entry components                                     |
| `src/shared/ui/`            | Shared controls and dialog presentation                                           |
| `src/features/overview/`    | Dashboard and locally persisted topic history                                     |
| `src/features/preferences/` | Theme state and persistence                                                       |
| `src/execution/`            | Framework-independent trace contract, interpreter, and playback controller        |
| `src/algorithms/`           | Developer-owned implementations, typed registration, and explicit trace recording |
| `src/features/visualizer/`  | Workspace panels, input handling, trace limits, and React playback adapter        |
| `src/content/`              | DSA catalogue and canonical learning route resolution                             |
| `tests/`                    | Vitest coverage for application behavior                                          |

New implementations belong in `src/algorithms/`. Add `src/data-structures/` when its first implementation is available. Keep pure utilities with their owning feature until multiple features need them. The `@/` alias resolves to `src/` in TypeScript, Vite, and Vitest.

## State and persistence

Search, sidebar, and disclosure state stay with the controls that own them. Theme state is owned by the shell and shared with Settings through props. The HTML entry point applies the persisted theme before React renders. Visit history stores up to five unique learning paths. Reads normalize the fifteen legacy learning URLs to canonical destinations and remove duplicates after normalization. The next recorded visit writes the canonical list using the existing key. Sidebar expansion uses a new preference key, with the active category opened automatically on a deep link. Both features tolerate unavailable browser storage. Add Zustand when a feature such as playback genuinely needs a shared store across independent controls and views.

## Execution boundary

The developer owns plain TypeScript, Python, and Java algorithm and data structure implementations. These modules must stay independent of React, routing, rendering, theme, playback timing, and browser state.

A developer implementation or an adjacent adapter will emit ordered trace events. The interpreter validates and prepares immutable frames. The generic playback controller selects a frame and owns timing. React subscribes to the current frame, and the visualizer renders it. Seeking and replay never rerun the original implementation. Each feature owns its controller, so the current workspace needs no shared store.

See [Execution traces and playback](EXECUTION-TRACES.md) for contracts, invariants, metrics, lifecycle details, and a synthetic integration example.

## Visualizer sessions

The registry has one registration per algorithm, with explicit implementation and runtime status for each language. An algorithm or language change starts a new session and disposes its previous playback state. The synthetic playback fixture is a separate selector group. Within a session, drafts remain independent of a loaded trace. An adapter receives a validated readonly snapshot. The TypeScript recorder owns the mutable working copy. The async request lifecycle aborts superseded runs and accepts only a validated trace from the current request. The prepared trace identity recreates the playback controller at its initial step and default speed. The interpreter supports shift frames that copy a value one position right and count its destination write. Insertion Sort selects shifts for its metric strip. The generic playback controller is unchanged.

The workspace applies integer input limits and finite trace budgets before eager frame allocation. Source is an optional static resource matched by file and one-based line. Read-only syntax coloring is lightweight tokenization. Inspector history is paged for longer traces. The visualizer stores its selected layout and preferred split proportion locally. Split mode clamps each pane to a usable width and supports pointer and keyboard resizing. Short screens use stacked panes. The visualization expands through the Fullscreen API with an in-workspace fallback. The inspector uses keyboard-navigable tabs and keeps metrics visible outside the scrolling panels.

All four browser-integrated sorts register clean projections for their executable sources. Bubble Sort, Selection Sort, and Insertion Sort select reviewed lines and remove observer-only code. Merge Sort maps executable source markers to the reviewed pre-instrumentation listing. Events on unmapped lines use the existing Instrumented view behavior.

See [Adding algorithms](ADDING-ALGORITHMS.md) for the registry contract, limits, source association, and developer onboarding. See [Multi-language architecture](MULTI-LANGUAGE-ARCHITECTURE.md) for language selection, adapter lifecycle, and runtime feasibility.

## DSA catalogue and routes

The typed catalogue owns stable category and entry IDs, descriptions, ordering, prerequisites, and practice links. Entries distinguish algorithms, data structures, and techniques. The execution registry references catalogue names and descriptions and owns runtime adapters, input constraints, actual source, and implementation facts. Category implementation counts join algorithm IDs against registry entries with at least one implemented language. Learning completion remains separate.

The library uses `/dsa`, category pages use `/dsa/:category`, and topic details use `/dsa/:category/:entry`. The optional `tab` query selects Overview, Visualize, Code, or Practice. The Visualize section scopes the existing workspace to the current registered algorithm. The Code section presents registered source by language and reuses the clean and instrumented source viewer. The production catalogue has TypeScript, Python, and Java source for Bubble Sort, Selection Sort, Insertion Sort, and Merge Sort. All three languages are executable in the browser. Python and Java use dedicated Workers.

Legacy `/learn` and `/learn/:topic` paths redirect to the library or mapped topic. `/visualizer` redirects to Bubble Sort's Visualize section. The synthetic trace remains at `/visualizer/demo`. The links for personal pages and tools retain their existing routes. Theme and visualizer layout preference keys are preserved. Bookmarks and completion tracking currently have placeholder pages without a stored data schema.

## Algorithm Overview lessons

Rich lesson content lives in `src/content/lessons/` and is separated from runtime registration. The lazy-loaded Overview component uses the catalogue for relationships and the execution registry for authoritative complexity and properties. Planned entries retain a brief fallback.

A guided walkthrough executes a small fixed input through the registered TypeScript adapter. It projects selected immutable frames from the validated trace into the existing playback controller. It does not initialize a Python or Java Worker. Knowledge-check answers are local React state and reset when leaving the Overview. They do not update learning completion.

## Recursive visualization

The Merge Sort registry entry declares a recursive trace. The run boundary checks
the trace kind and input before passing it to the appropriate interpreter. Both
interpreters produce immutable frames for the same playback controller and
transport. The recursive view consumes frame state to render the tree and merge
workspace, and the existing inspector provides the call stack, source, and history.
The lesson walkthrough projects checkpoints from a real TypeScript recursive
trace. The lesson can show its teaching diagram before any execution.

Future recursive producers can reuse the shared call stack, logical array
identities, scoped locals, visual components, and playback. A different recursion
strategy can extend the trace data for its domain, such as representing a range
of an existing array rather than allocating a new slice. Keep preparation separate
from React and derive visual state from the selected frame.
