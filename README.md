# AlgoLab

**Learn data structures and algorithms by following real code, one step at a time.**

AlgoLab is a browser-based DSA learning workspace and portfolio project by [Mehul Negi](https://github.com/MehulNegi). I write the algorithms in TypeScript, Python, and Java as part of learning DSA. I use AI assistance to develop the application, execution infrastructure, visualizations, tests, and documentation.

![Merge Sort in the desktop split workspace, showing the recursion tree, active merge, playback timeline, and source code](docs/images/merge-sort-desktop.png)

[See the mobile workspace](docs/images/merge-sort-mobile.png)

## What you can do

- **Learn the algorithm.** Browse 12 curriculum categories and 32 topics. The four integrated sorts have full lessons with diagrams, guided walkthroughs, knowledge checks, and curated practice links.
- **Run and inspect it.** Enter an integer array or use an input preset. Read operation counts and scoped or current variables, follow source lines in the clean or instrumented code, and jump to a recorded step.
- **Control playback.** Play, pause, step in either direction, or seek on the timeline. Choose a Visual or Split layout, switch themes, and expand the visualization to fullscreen.
- **Follow recursion.** Merge Sort shows pending, active, and completed calls, the call stack, and how the left and right halves write into the destination array.

### Executable algorithms

| Algorithm      | Browser languages        | What to watch                                      |
| -------------- | ------------------------ | -------------------------------------------------- |
| Bubble Sort    | TypeScript, Python, Java | Adjacent comparisons, shrinking bounds, early exit |
| Selection Sort | TypeScript, Python, Java | Minimum-index tracking and conditional swaps       |
| Insertion Sort | TypeScript, Python, Java | The saved key, rightward shifts, and insertion     |
| Merge Sort     | TypeScript, Python, Java | Recursive splits, merge pointers, and writes       |

Each language runs its own developer-written implementation. The visualizer replays events observed during that run.

## Stack and architecture

The app is a client-side React SPA built with Vite, strict TypeScript, React Router, and Tailwind CSS. The interface uses Radix primitives, Lucide icons, Geist, and JetBrains Mono. Vitest covers application and integration behavior. Python and Java have separate native test harnesses.

TypeScript runs on the browser main thread. Python runs in a module Worker through Pyodide. Java compiles to Java 17 bytecode, then TeaVM produces a JavaScript module that runs in a separate Worker. Python and Java initialize when a run needs them. All three feed validated, immutable frames into the same playback controller. Guided lessons select checkpoints from actual TypeScript traces. [Architecture](docs/ARCHITECTURE.md) · [Trace contracts](docs/EXECUTION-TRACES.md) · [Runtime details](docs/MULTI-LANGUAGE-ARCHITECTURE.md)

## Run locally

From a local copy of this repository, install the prerequisites:

- **Node.js and npm.** Use Node 22.13+ on the 22.x line, 24.x, or 26+. See the [engine range](package.json).
- **JDK 17 or later and `tar`.** Make `java` and `javac` available on your PATH. On first use, the project downloads and verifies Maven 3.9.12 and retrieves TeaVM 0.17.1 dependencies from Maven Central. Build tooling and generated files are stored under `.build/`.
- **Python 3.9 or later** for the native Python suites and the Python integration checks in Vitest. The browser uses Pyodide 314.0.8 independently of the local Python installation.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. In the DSA Library, choose **Sorting → Merge Sort → Visualize**, pick a language, then select **Run algorithm**. Press **Ctrl+K** or **⌘K** for search. With the playback workspace focused, use **Space**, **Left**, **Right**, **Home**, and **End**.

## Test the project

Run the application checks from the repository root. The test command rebuilds the TeaVM module before running Vitest.

```sh
npm run lint
npm run typecheck
npm run format:check
npm test
```

Run the complete native suites with the following POSIX shell commands. On Windows, use the corresponding shell syntax and use `;` between entries in `PYTHONPATH`.

```sh
PYTHONPATH=src/algorithms/sorting/bubble-sort:src/algorithms/sorting/selection-sort:src/algorithms/sorting/insertion-sort:src/algorithms/sorting/merge-sort:src/algorithms/runtimes/python \
  python3 -m unittest discover -s tests/python -v
```

```sh
(
  mkdir -p .build &&
  test_dir="$(mktemp -d .build/native-java.XXXXXX)" &&
  javac --release 17 -d "$test_dir" \
    src/algorithms/runtimes/java/ArrayObserver.java \
    src/algorithms/sorting/*/*.java tests/java/*.java &&
  for suite in BubbleSortTest SelectionSortTest InsertionSortTest MergeSortTest \
    BubbleSortTraceTest MergeSortTraceTest; do
    java -cp "$test_dir" "$suite" || exit 1
  done
)
```

See [Adding algorithms](docs/ADDING-ALGORITHMS.md) for focused suites, observer conventions, and source mapping.

## Production build

```sh
npm run build
npm run preview
```

The build compiles the Java runtime, checks TypeScript, and writes static assets to `dist/`. Use `npm run build:java` to compile only the Java runtime. A static host needs to serve `.mjs` as JavaScript and use `index.html` as the fallback for client-side routes.

**Vercel.** The repository config builds the same site with a checksum-verified Java 17 toolchain and serves SPA routes alongside the static Worker assets. See the [Vercel deployment guide](docs/DEPLOYMENT.md) for dashboard settings and preview checks.

## Repository structure

| Path                      | Contents                                                   |
| ------------------------- | ---------------------------------------------------------- |
| `src/app/`, `src/routes/` | Application shell, navigation, and page entries            |
| `src/content/`            | Curriculum, practice links, and lesson definitions         |
| `src/algorithms/`         | Developer-written implementations, observers, and runtimes |
| `src/execution/`          | Trace contracts, validation, frame preparation, playback   |
| `src/features/`           | Visualizer, educational views, dashboard, and preferences  |
| `tests/`                  | Vitest and native Python and Java suites                   |
| `tools/java/`             | Pinned Maven and TeaVM build configuration                 |
| `docs/`                   | Architecture, design, contributor guides, and roadmap      |

## Roadmap and limitations

**Available today.** The DSA Library, four sorting lessons and visualizers, recursive Merge Sort, theme switching, and local recent-topic history.

**Planned.** More algorithm and data structure implementations, a structure playground, code and comparison workspaces, and persistent learning progress and bookmarks. Some catalogue topics show a short overview while their lessons and visualizations are planned. [Development roadmap](docs/ROADMAP.md)

The four browser visualizers accept up to 24 integers from −999 to 999 and cap traces at 4,000 events. Execution is limited to trusted bundled implementations. Python's first run uses the Pyodide CDN by default, and local preferences stay in the current browser. AlgoLab has no backend or account sync. [Runtime configuration](docs/MULTI-LANGUAGE-ARCHITECTURE.md#python-deployment-and-lifecycle)

## Author and third-party notices

**Mehul Negi** · [GitHub](https://github.com/MehulNegi)

[Third-party notices](public/licenses/third-party-notices.txt) cover the app's runtime packages and fonts. The TeaVM [license](public/licenses/teavm/LICENSE) and [notice](public/licenses/teavm/NOTICE) accompany the generated Java runtime. Self-hosted Pyodide distributions carry their own licenses and notices. Project licensing is pending.
