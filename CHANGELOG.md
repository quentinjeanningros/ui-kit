# Changelog

## 0.4.0

- The kit is styled with Tailwind v4, with no visual change: 292 screenshots of the showcase, every
  component in every state in both themes, are pixel-identical to 0.3.2.
- `styles.css` and `page.css` are still plain compiled CSS at the same paths. No preflight, no
  cascade layers, no `@property` and no `--tw-*` variables: the build fails if Tailwind adds any.
  Every token keeps its name (`--color-*`, `--font-sans`, `--duration-fast`, `--ease-out`…).
- The kit's utilities are prefixed `uk:` (`uk:flex`), so they never restyle an app's markup, and
  the build fails on any class in `styles.css` that is neither `uk-` nor `uk:`. The `uk-` classes
  and data attributes stay as they were.
- New export `theme.css`: the tokens with their Tailwind `@theme` map, for an app that runs
  Tailwind itself (`@import "tailwindcss"; @import "@quentinjeanningros/ui-kit/theme.css";`).
- `src/styles/tokens.css` is now `src/styles/theme.css`.

## 0.3.2

- Light fields show on the light page: a new `--color-field-edge` token (a 1px `rgb(0 0 0 / 0.1)`
  edge in light, transparent in dark) outlines every field row, TextAreaField and
  SegmentedControl.
- ReadoutRow drops the field chrome: no background, no edge, no hover or press, so read-only rows
  no longer look editable.
- The dark primary button's hover is clearly visible: `--color-primary-hover` is `#CCCCCC`
  (was `#FFFFFF`) and `--color-primary-active` `#B3B3B3` (was `#D4D4D4`).
- SliderField's drag differs from its hover: while dragged (or pressed) the row keeps its hover
  background and a 2px bar marks the value's edge.
- Disabled field rows and TextAreaField keep their label readable; only the control part (value,
  input, fill, swatch, segments) dims to `--opacity-disabled`.
- MenuItem's `current` adds a trailing check, so the current item is not marked by colour alone.
- Optical text balance (first made in 0.2.1, now on main): buttons, field rows, scrub numbers,
  segments, SelectField options, section headers and dock titles take `--text-optical-offset`
  (1px) of top padding at the same height, so Geist moves down half a pixel to sit centred.

## 0.3.1

- Focus rings only on keyboard focus. While a field is typed into, only its row shows the focus:
  the inner inputs (NumberField, SliderField, ScrubNumber, TextField, TextAreaField, SelectField,
  the ColorPicker hex) never draw a ring of their own. `page.css`'s focus ring now has zero
  specificity, so it no longer overrides the kit's (or the app's) focus rules.
- SelectField opens the kit's own list instead of the browser's: a raised Panel with menu-style
  options in the kit font, a check on the current option, gray highlights. A select-only combobox
  (WAI-ARIA): arrows, Alt+Down, Home / End, Page Up / Down, type-ahead, Enter / Space to pick,
  Escape or an outside press to close with focus back on the row. It flips up when there is no
  room below and scrolls long lists. Same props and `onChange`; no app change needed.

## 0.3.0

- A palette from the owner's Gradient Wallpaper Figma file: four gradients, `dusk`, `volt`,
  `dune` and `tide`, each as `--gradient-<name>` (a top-to-bottom `linear-gradient` with Figma's
  stop positions, ending in black) and one `--palette-<name>-<n>` per stop. Decorative content
  colour, the same in both themes; the interface stays gray.
- The showcase has a Palette section.

## 0.2.0

- The accent is now the soft blue `#A2C1EA` of the owner's VS Code and Orca themes (hover
  `#B5CEEF`), and `#24589E` (hover `#1E4A85`) in light, replacing `#4D8DFF` and `#2F6FE4`.
- New tokens: `--color-accent-hover`, `--color-on-accent` (text on solid accent fills),
  `--color-focus` (the accent at 75% in dark, solid in light; every focus ring uses it) and
  `--color-selection` (the accent at 25%; used by `page.css`).
- Grays are unchanged.

## 0.1.0

- First release.
