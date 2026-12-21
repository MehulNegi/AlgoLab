# Roadmap

## Completed

1. **Project foundation.** Establish tooling, themes, navigation, Overview, curriculum metadata, and tool previews. Completion starts at zero and recent visits reflect actual browsing.
2. **Trace and playback infrastructure.** Phase 2 adds an array trace contract, immutable frames, deterministic playback, and a synthetic visualizer preview.
3. **Algorithm visualizer workspace.** Phase 3 adds the registry, numeric input tools, array rendering modes, source and execution inspection, and developer onboarding. The developer-authored Bubble Sort is integrated as the default algorithm. The synthetic fixture remains available separately.
4. **DSA Library.** Organize learning by category and entry, with integrated overview, visualization, source, and practice sections.
5. **Multi-language foundation.** Add language-specific registration, URL selection and async execution. TypeScript runs the existing implementation. Research lazy-loaded Pyodide and build-time TeaVM for future developer-authored Python and Java. See [Multi-language architecture](MULTI-LANGUAGE-ARCHITECTURE.md).
6. **Python browser execution.** Run developer-authored Python through lazy-loaded Pyodide in a dedicated Worker. Verify native and browser traces with the existing interpreter. Pyodide assets load only when a Python run starts.
7. **Java browser execution.** Compile developer-authored Java to a static ES module with TeaVM, execute it in a dedicated Worker, and verify trace metrics across all three languages. Bubble Sort, Selection Sort, and Insertion Sort share the same runtimes and playback controls. Insertion Sort adds shift-aware array traces and uses the variable inspector for the saved key.
8. **Recursive sorting.** Integrate developer-authored Merge Sort across TypeScript, Python, and Java. Add validated recursive traces, a recursion tree and merge workspace, scoped inspection, and a guided lesson. Reuse the shared playback for future recursive topics.

## Planned

1. **Developer implementation and structure playground.** Extend trace contracts and renderers as developer-authored structures become available.
2. **Code and comparison workspaces.** Evaluate editor and isolated execution requirements. Add side-by-side tracing and complexity analysis over common inputs.
3. **Learning content and personal progress.** Add lessons and exercises, explicit completion, and bookmarks across the curriculum.

The developer owns the core DSA implementations in every phase.
