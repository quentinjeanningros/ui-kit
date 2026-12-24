# kit-a11y-edges

Three changes for one release. No version bump, nothing pushed or published.

## Changes

1. `aria-describedby` on `Switch` (the checkbox input), `SelectField` (the combobox) and
   `SegmentedControl` (every radio, since a segment takes the focus and the group does not).
2. New token `--color-chosen-edge`: `#8a8a8a` in dark, `transparent` in light. The chosen segment
   draws it with `box-shadow: inset 0 0 0 1px var(--color-chosen-edge)`; the `#404040` fill is
   unchanged. A disabled chosen segment keeps the edge, dimmed with the rest.
3. Light `--color-switch-thumb` is `var(--color-text-subtle)`, which is `#646464` (was `#ffffff`).

Apps get the token from `styles.css` or `theme.css` and use the same `box-shadow` for their own
chosen items (current sidebar section, picked view icon). The name follows the kit's `--color-*`
tokens rather than the `--uk-chosen-edge` example.

## Contrast (WCAG, computed from the tokens)

Light switch, off:

| Pair                                            | Ratio  |
| ----------------------------------------------- | ------ |
| Thumb on track, before (`#ffffff` on `#d6d6d6`) | 1.45:1 |
| Thumb on track, after (`#646464` on `#d6d6d6`)  | 4.07:1 |
| Thumb on hover track (`#cbcbcb`)                | 3.65:1 |

Off and disabled stay different. Disabled is the switch at 40 % opacity:

| Background       | Disabled thumb on its track     | Off thumb against disabled thumb |
| ---------------- | ------------------------------- | -------------------------------- |
| Row `#ececec`    | 1.58:1 (`#b6b6b6` on `#e3e3e3`) | 2.92:1                           |
| Card `#ffffff`   | 1.57:1                          | 3.29:1                           |
| Window `#e9e9e9` | 1.59:1                          | 2.85:1                           |

A disabled row also shows the not-allowed cursor and the control reports `disabled`.

Dark chosen edge: 4.10:1 on `#2b2b2b`, 4.50:1 on `#242424`, 4.83:1 on `#1e1e1e`, 5.24:1 on
`#161616`, 3.00:1 on its own fill.

The Paper proposal gives 3.55:1 for the hover track; the tokens compute to 3.65:1.

## Checks

`bun run build` and `bun run check` pass: types, lint, 338 tests in 28 files, `dist/` up to date.

In the showcase's state table, every element with a `uk-` class has the same size and position
before and after (to 0.1 px), in both themes. The token list above it has one more swatch
(`--color-chosen-edge`), so the table sits 40 px lower on the page.

## Pictures

State table of the showcase, before is `c34dcbf` (0.17.0):

|       | Before                                           | After                                          |
| ----- | ------------------------------------------------ | ---------------------------------------------- |
| Dark  | ![before dark](kit-a11y-edges/before-dark.png)   | ![after dark](kit-a11y-edges/after-dark.png)   |
| Light | ![before light](kit-a11y-edges/before-light.png) | ![after light](kit-a11y-edges/after-light.png) |

## Design board

Values read from the two proposal frames of the Paper "UI Kit" file (option A in each), which are
still titled "not approved". The board and its Tokens frame were not edited.
