# AlgoLab agent instructions

## Developer-owned DSA implementations

The developer writes algorithms and data structures manually as part of learning DSA. AI agents must not implement any actual algorithm or data structure without explicit permission from the developer for that implementation. Do not solve DSA exercises, fill in implementation scaffolds, or include finished solutions in tests, examples, fixtures, or visualization adapters unless explicitly asked.

Agents may work on architecture, interface design, visualization infrastructure, execution contracts, playback, test infrastructure, and integration. Future implementations belong in plain TypeScript modules independent of React and UI concerns. Visualizers consume execution traces produced by implementations or their adapters.

## Project workflow

- Use npm and preserve strict TypeScript.
- Keep the workspace client-side. Add specialist libraries and shared stores only when a concrete feature needs them.
- Reuse the shell, design tokens, and shared controls. Verify light and dark appearance and keyboard access for UI changes.
- Run lint, type checking, tests, and the production build before reporting completion.
- Obtain approval before committing, merging, or pushing.

Place developer-authored implementations in `src/algorithms/`. Follow [Adding algorithms](docs/ADDING-ALGORITHMS.md) for registration and instrumentation. Keep synthetic fixtures separate from unavailable curriculum entries.
