# AlgoLab

AlgoLab is a client-side workspace for learning data structures and algorithms by implementing them yourself. Phase 2 adds a deterministic playback engine and a synthetic trace preview in Algorithm Visualizer.

## Getting started

Use Node.js 22.13+ on the 22.x line, 24.x, or 26+, with npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Use Ctrl+K or Command+K to search pages and topics. Theme and recently opened topics are stored in the current browser.

| Command                | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | Start the Vite development server                    |
| `npm run lint`         | Check code with ESLint                               |
| `npm run typecheck`    | Run strict TypeScript checks                         |
| `npm test`             | Run the Vitest suite once                            |
| `npm run test:watch`   | Rerun tests on changes                               |
| `npm run format`       | Apply Prettier formatting                            |
| `npm run format:check` | Verify Prettier formatting                           |
| `npm run build`        | Type-check and write the production build to `dist/` |
| `npm run preview`      | Serve the local production build                     |

Static deployments need an HTML fallback to `index.html` for client-side route URLs.

## Project documentation

- [Agent instructions](AGENTS.md)
- [Architecture and execution boundary](docs/ARCHITECTURE.md)
- [Execution traces and playback](docs/EXECUTION-TRACES.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Development roadmap](docs/ROADMAP.md)
