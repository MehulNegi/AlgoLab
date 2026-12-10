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
| `src/content/`              | Curriculum metadata reused by routes, navigation, Overview, and search            |
| `tests/`                    | Vitest coverage for application behavior                                          |

New implementations belong in `src/algorithms/`. Add `src/data-structures/` when its first implementation is available. Keep pure utilities with their owning feature until multiple features need them. The `@/` alias resolves to `src/` in TypeScript, Vite, and Vitest.

## State and persistence

Search, sidebar, and disclosure state stay with the controls that own them. Theme state is owned by the shell and shared with Settings through props. The HTML entry point applies the persisted theme before React renders. Visit history stores up to five unique topic paths and validates them against the curriculum on read. Both features tolerate unavailable browser storage. Add Zustand when a feature such as playback genuinely needs a shared store across independent controls and views.

## Execution boundary

The developer owns plain TypeScript algorithm and data structure implementations. These modules must stay independent of React, routing, rendering, theme, playback timing, and browser state.

A developer implementation or an adjacent adapter will emit ordered trace events. The interpreter validates and prepares immutable frames. The generic playback controller selects a frame and owns timing. React subscribes to the current frame, and the visualizer renders it. Seeking and replay never rerun the original implementation. Each feature owns its controller, so the current workspace needs no shared store.

See [Execution traces and playback](EXECUTION-TRACES.md) for contracts, invariants, metrics, lifecycle details, and a synthetic integration example.

## Visualizer sessions

The lightweight registry has explicit implemented and unimplemented branches. Selection starts a new session, so state and timers from another algorithm cannot carry over. The synthetic playback fixture is a separate selector group. Within a session, drafts remain independent of a loaded trace. An adapter receives a mutable copy, and a validated trace replaces the previous session frame only after successful preparation. The prepared trace identity recreates the playback controller at its initial step and default speed. The Phase 2 interpreter and playback controller are reused as-is.

The workspace applies integer input limits and finite trace budgets before eager frame allocation. Source is an optional static resource matched by file and one-based line. Read-only syntax coloring is lightweight tokenization. Inspector history is paged for longer traces. Supporting panels stack at narrow widths, collapse individually, and can be hidden through focus mode. The workspace uses a fixed split on desktop.

See [Adding algorithms](ADDING-ALGORITHMS.md) for the registry contract, limits, source association, and developer onboarding.
