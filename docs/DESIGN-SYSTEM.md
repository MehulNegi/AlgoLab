# Design system

Tokens live in `src/app/styles.css`. The root defaults to dark and `data-theme="light"` supplies light overrides. Use semantic tokens in components so surfaces and interactive states remain consistent across both themes.

| Token family            | Usage                                                               |
| ----------------------- | ------------------------------------------------------------------- |
| Background and surfaces | Canvas, navigation, panels, hover states, and dialogs               |
| Borders                 | Separators, control boundaries, and active accents                  |
| Text                    | Primary text and secondary labels                                   |
| Accent                  | Current route, links, focus outlines, and primary actions           |
| Semantic                | Success, warning, and danger states                                 |
| Typography              | Geist for the interface and JetBrains Mono for counts and shortcuts |
| Spacing                 | Shared 4, 8, 12, 16, 20, 24, and 32 px steps                        |
| Radii                   | 6 px controls, 9 px panels, and 13 px larger containers             |
| Shadow                  | Reserved for floating tooltips and dialogs                          |

Use `IconButton` for named icon-only actions, `Hint` for tooltips, and `ModalContent` for Radix dialog surfaces. Prefer native links, buttons, and disclosures. Preserve visible focus, give icon-only controls accessible names, and respect reduced motion. The desktop navigation scrolls independently and becomes a modal drawer on smaller screens.

## Visualizer workspace

Keep algorithm selection and input actions in compact rows with generator settings in a disclosure. Integrate transport controls into the primary canvas. The Visual layout places a tabbed inspector below the canvas. The Split layout puts both panes side by side with a keyboard-accessible divider. Stack both layouts on narrow screens and offer a fullscreen control on the canvas. Keep cumulative metrics visible above the panes. Reuse neutral surfaces and monospaced values, indices, metrics, source, and shortcuts. Pair the accent highlight with a diamond marker on active values and a patterned fill on active bars. Plot signed values from a shared dashed zero baseline. Indicate unavailable source, unavailable execution, and pending input changes with text.

## DSA library

Use category cards for the library and compact linked rows for category entries. Show implementation availability in text and label category implementation counts explicitly. Use the path-aware sidebar and breadcrumbs for hierarchy. Detail sections use links so each view has a shareable URL and browser history.

## Algorithm lessons

Use a readable editorial column and a compact secondary rail for section links, registry facts, prerequisites, and related entries. Stack the rail on smaller screens. Reserve bordered surfaces for diagrams, guided playback, and growth figures. Use Geist for explanations and JetBrains Mono for cell values and step indicators.

Mark active cells with an accent underline and finalized cells with a dashed boundary. Describe these states in accessible array labels and diagram captions. Use native buttons for guided steps and grouped radio inputs for knowledge checks. Keep feedback text visible and announce it politely. Respect reduced-motion preferences.

## Recursive visualizations

Use a compact topology above the merge workspace. Identify pending, active,
on-stack, completed, and base states with text and semantic borders. Pending
nodes show arrays that already exist. Completed nodes show the call's returned
values. Keep large trees horizontally scrollable and keyboard focusable without
widening the page.

Show left, right, and destination arrays alongside their scoped pointers, with
accessible cell labels and distinct compared, selected, consumed, and written
states. Outline untouched destination cells with a dashed border. Reuse the
existing fullscreen and transport controls. The Call stack tab replaces Variables
only for recursive traces. Show depth and locals in the frame they belong to.
