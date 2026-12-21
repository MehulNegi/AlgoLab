# Deploying AlgoLab to Vercel

AlgoLab deploys as a static Vite site. A build from source compiles Java with TeaVM before Vite packages the site. TypeScript runs in the page, while the Java and Python module Workers are loaded on demand.

## Recommended setup

Vercel documents an Amazon Linux 2023 build image and Node.js 22.x, 24.x, and 26.x. The documented Java package is Corretto 11 headless. AlgoLab needs a JDK with `javac` 17 or newer. The repository's Node range permits all three supported major versions, with 22.13 as its minimum on the 22.x line. Use **26.x** for the Vercel project. The broad package engine range can override the dashboard choice and currently permits Vercel's default 26.x. Vercel manages updates within the chosen major. [Vercel build image](https://vercel.com/docs/builds/build-image) · [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

After deployment is approved, import `MehulNegi/AlgoLab` from GitHub and use the following values. An import can start a build. The repository's [Vercel configuration](../vercel.json) supplies the framework, install command, build command, and output directory. Leave dashboard overrides off when those configuration values are shown.

| Vercel setting        | Value                                                                             |
| --------------------- | --------------------------------------------------------------------------------- |
| Git repository        | `MehulNegi/AlgoLab`                                                               |
| Production branch     | `main`                                                                            |
| Root directory        | Repository root (`.`)                                                             |
| Framework preset      | Vite                                                                              |
| Node.js version       | 26.x                                                                              |
| Install command       | `npm ci --include=dev`                                                            |
| Build command         | `node tools/vercel/build.mjs`                                                     |
| Output directory      | `dist`                                                                            |
| Environment variables | None required. Leave `VITE_PYODIDE_INDEX_URL` unset to use the pinned public CDN. |

Use an approved Preview deployment to check the hosted build and response headers before releasing to Production.

## Java toolchain and alternatives

The [build wrapper](../tools/vercel/build.mjs) selects a pinned Amazon Corretto **17.0.21.1.2** archive for Linux x64 or ARM64, downloads it over HTTPS, verifies its published SHA-256 digest before extraction, and sets `JAVA_HOME` and `PATH` for the build. It stores the extracted JDK under the ignored `.build/` directory and works without system-package changes. macOS archives are also pinned for local rehearsal of the same command. The ordinary `npm run build` command continues to use your local JDK. [Corretto release and checksums](https://github.com/corretto/corretto-17/releases/tag/17.0.21.1.2)

The existing [Java build](../tools/java/build.mjs) verifies the pinned Maven **3.9.12** distribution, resolves dependencies in the project-local Maven cache, compiles with `--release 17`, and stages the TeaVM **0.17.1** JavaScript module before Vite starts. Cold builds need access to npm, the Corretto archive, and Maven Central. Vite emits a content-hashed Java Worker and `.mjs` module in `dist/assets/`. Release builds regenerate them from source.

| Strategy                           | When to use it                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pinned JDK during the Vercel build | Recommended for this repository. The Git checkout is the source of truth, the build uses the existing pipeline, and each deployment can be reproduced from pinned tool inputs.                                                                                                                                                                        |
| Java build in GitHub Actions       | Useful if the Vercel build cannot fetch its tools or if a gated release workflow is preferred. Install the pinned toolchain on the runner and build the whole site there, including the Vite asset hashes and notices.                                                                                                                                |
| Vercel prebuilt deployment         | Fallback for a previously verified build. Run `vercel pull` for the target environment and `vercel build` on a trusted runner to produce `.vercel/output`. After approval, upload that output with `vercel deploy --prebuilt` and the appropriate environment target. This consumes the Vercel Build Output API format, not a bare `dist/` directory. |

The Actions and prebuilt paths need a linked Vercel project and authorized CI credentials. Keep compiled assets and Vercel CLI output outside Git in all three strategies. [Vercel external CI/CD](https://vercel.com/docs/git/external-pipelines) · [Vercel build](https://vercel.com/docs/cli/build)

## Routes, assets, and headers

- **SPA routes.** The configuration rewrites known page shapes, including `/dsa`, category and topic pages, legacy `/learn` pages, and the visualizer. The browser keeps the original path and query string so React Router can read `tab` and `lang` after a direct visit or refresh. Trailing slashes redirect to the canonical form. [Vercel rewrites](https://vercel.com/docs/routing/rewrites)
- **Runtime files.** Worker scripts, modules, fonts, notices, and optional self-hosted Pyodide files are served as static assets. Page rules exclude dotted file names, `/assets/`, `/licenses/`, and `/vendor/`. Missing assets should return 404. The generated TeaVM `.mjs` is explicitly served as JavaScript. Pyodide **314.0.8** uses its versioned jsDelivr distribution by default, including the Wasm and standard library files. [Pyodide deployment](https://pyodide.org/en/stable/usage/downloading-and-deploying.html)
- **Caching.** The one-year immutable browser cache applies to content-hashed JS, CSS, and fonts in `/assets/`. The HTML shell and notices use the platform's normal revalidation behavior. Keep unversioned public files outside this hashed asset pattern. [Vercel caching](https://vercel.com/docs/caching/cache-control-headers)
- **Security headers.** The config sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`. Keep cross-origin isolation and additional script restrictions off unless validated with Worker module loading, Pyodide's CDN and WebAssembly, and the inline theme bootstrap. If self-hosting, serve `.mjs` as JavaScript and `.wasm` as `application/wasm` with the distribution's license files.
- **Notices.** The build copies `public/licenses/third-party-notices.txt` and the TeaVM `LICENSE` and `NOTICE` into `dist/licenses/`.

## Pre-release checks

1. Run the [complete app and native test suites](../README.md#test-the-project) and `npm run build`. To rehearse the pinned toolchain on a supported machine, run `node tools/vercel/build.mjs` after `npm ci --include=dev`.
2. Open the built site and run all four algorithms in all three languages. Test a cold Python run with network logging and check that an Overview visit loads neither Worker.
3. On the approved Preview, open and refresh `/dsa/sorting/merge-sort?tab=visualize&lang=java` and `/dsa/sorting/merge-sort?tab=code&lang=python`. Confirm the selected tab and language survive. Run Java and Python and confirm the Worker files and Java module return JavaScript, the CDN Wasm loads, and an absent `/assets/missing.wasm` returns 404.
4. Check the Preview response headers and all three notice URLs before releasing to Production. The local build and browser tests exercise the static output; the Preview check verifies Vercel's own build image and edge routing.
