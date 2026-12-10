# Architecture

AlgoLab is a React single-page application built with Vite and strict TypeScript. React Router handles deep links and browser history. Tailwind v4 exposes design tokens and provides utility classes. Shared controls follow the shadcn/ui convention of owning component code locally over Radix primitives. Radix provides dialog focus management and accessible tooltip behavior. Lucide provides icons, and Fontsource bundles Geist and JetBrains Mono for local delivery.

## Modules

| Location                    | Responsibility                                                         |
| --------------------------- | ---------------------------------------------------------------------- |
| `src/main.tsx`              | Application entry point and router                                     |
| `src/app/`                  | Shell, route registration, workspace navigation, global CSS and tokens |
| `src/routes/`               | Page-level layouts and route entry components                          |
| `src/shared/ui/`            | Shared controls and dialog presentation                                |
| `src/features/overview/`    | Dashboard and locally persisted topic history                          |
| `src/features/preferences/` | Theme state and persistence                                            |
| `src/content/`              | Curriculum metadata reused by routes, navigation, Overview, and search |
| `tests/`                    | Vitest coverage for application behavior                               |

Add `src/algorithms/`, `src/data-structures/`, and `src/visualization/` with their first corresponding implementation. Keep pure utilities with their owning feature until multiple features need them. The `@/` alias resolves to `src/` in TypeScript, Vite, and Vitest.

## State and persistence

Search, sidebar, and disclosure state stay with the controls that own them. Theme state is owned by the shell and shared with Settings through props. The HTML entry point applies the persisted theme before React renders. Visit history stores up to five unique topic paths and validates them against the curriculum on read. Both features tolerate unavailable browser storage. Add Zustand when a feature such as playback genuinely needs a shared store across independent controls and views.

## Future execution boundary

The developer owns plain TypeScript algorithm and data structure implementations. These modules must stay independent of React, routing, rendering, theme, playback timing, and browser state.

A future adapter will translate an execution into ordered trace frames with stable identifiers and enough state for deterministic rendering. The playback layer will own the current frame, play/pause, stepping, and timing. Visualizers will render the selected frame and expose presentation controls. Replaying or seeking through an existing trace should never rerun or mutate the underlying implementation. Use synthetic trace fixtures to test infrastructure independently of the developer's solutions.
