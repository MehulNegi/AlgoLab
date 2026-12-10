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

Use a primary canvas and playback column with collapsible source and inspector panels. Stack the supporting panels on narrow screens and offer a focus control to hide them. Reuse neutral surfaces and monospaced values, indices, metrics, source, and shortcuts. Pair the accent highlight with a diamond marker on active values and a patterned fill on active bars. Plot signed values from a shared dashed zero baseline. Indicate unavailable source, unavailable execution, and pending input changes with text.
