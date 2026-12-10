# Architecture

AlgoLab is a React single-page application built with Vite and strict TypeScript. React Router handles deep links and browser history. Tailwind v4 exposes design tokens and provides utility classes. Shared controls follow the shadcn/ui convention of owning component code locally over Radix primitives. Radix provides dialog focus management and accessible tooltip behavior. Lucide provides icons, and Fontsource bundles Geist and JetBrains Mono for local delivery.

## Modules

| Location                    | Responsibility                                                             |
| --------------------------- | -------------------------------------------------------------------------- |
| `src/main.tsx`              | Application entry point and router                                         |
| `src/app/`                  | Shell, route registration, workspace navigation, global CSS and tokens     |
| `src/routes/`               | Page-level layouts and route entry components                              |
| `src/shared/ui/`            | Shared controls and dialog presentation                                    |
| `src/features/overview/`    | Dashboard and locally persisted topic history                              |
| `src/features/preferences/` | Theme state and persistence                                                |
| `src/execution/`            | Framework-independent trace contract, interpreter, and playback controller |
| `src/features/visualizer/`  | React playback adapter and synthetic visualizer preview                    |
| `src/content/`              | Curriculum metadata reused by routes, navigation, Overview, and search     |
| `tests/`                    | Vitest coverage for application behavior                                   |

Add `src/algorithms/` and `src/data-structures/` when the developer authors the first implementations. The Phase 2 renderer lives with the visualizer feature. Keep pure utilities with their owning feature until multiple features need them. The `@/` alias resolves to `src/` in TypeScript, Vite, and Vitest.

## State and persistence

Search, sidebar, and disclosure state stay with the controls that own them. Theme state is owned by the shell and shared with Settings through props. The HTML entry point applies the persisted theme before React renders. Visit history stores up to five unique topic paths and validates them against the curriculum on read. Both features tolerate unavailable browser storage. Add Zustand when a feature such as playback genuinely needs a shared store across independent controls and views.

## Execution boundary

The developer owns plain TypeScript algorithm and data structure implementations. These modules must stay independent of React, routing, rendering, theme, playback timing, and browser state.

A developer implementation or an adjacent adapter will emit ordered trace events. The interpreter validates and prepares immutable frames. The generic playback controller selects a frame and owns timing. React subscribes to the current frame, and the visualizer renders it. Seeking and replay never rerun the original implementation. Each feature owns its controller, so the current workspace needs no shared store.

See [Execution traces and playback](EXECUTION-TRACES.md) for contracts, invariants, metrics, lifecycle details, and a synthetic integration example.
