# AlgoLab

AlgoLab is a client-side workspace for learning data structures and algorithms by implementing them yourself. The Algorithm Visualizer includes bars and cells, playback controls, source inspection, and execution history. Browse the DSA Library at `/dsa`. Open Sorting → Bubble Sort → Visualize, choose an input, and select Run algorithm. The synthetic demonstration is available at `/visualizer/demo`.

## Getting started

Use Node.js 22.13+ on the 22.x line, 24.x, or 26+, with npm, JDK 17 or newer, and `tar`. The first Java build downloads pinned tooling from Maven Central into the project-local `.build/` directory. The browser needs no installed Java runtime.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Use Ctrl+K or Command+K to search pages and topics. Theme and recently opened topics are stored in the current browser. Focus the playback workspace to use Space, Left, Right, Home, and End.

| Command                | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | Start the Vite development server                    |
| `npm run lint`         | Check code with ESLint                               |
| `npm run typecheck`    | Run strict TypeScript checks                         |
| `npm test`             | Run the Vitest suite once                            |
| `npm run test:watch`   | Rerun tests on changes                               |
| `npm run format`       | Apply Prettier formatting                            |
| `npm run format:check` | Verify Prettier formatting                           |
| `npm run build:java`   | Compile bundled Java and generate the TeaVM module   |
| `npm run build`        | Type-check and write the production build to `dist/` |
| `npm run preview`      | Serve the local production build                     |

Static deployments need an HTML fallback to `index.html` for client-side route URLs and a JavaScript MIME type for `.mjs` assets.

## Project documentation

- [Agent instructions](AGENTS.md)
- [Architecture and execution boundary](docs/ARCHITECTURE.md)
- [Execution traces and playback](docs/EXECUTION-TRACES.md)
- [Adding algorithms](docs/ADDING-ALGORITHMS.md)
- [Multi-language runtime and build requirements](docs/MULTI-LANGUAGE-ARCHITECTURE.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Development roadmap](docs/ROADMAP.md)
