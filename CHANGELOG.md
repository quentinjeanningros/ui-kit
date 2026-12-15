# Changelog

## 0.3.1

- Focus rings only on keyboard focus. While a field is typed into, only its row shows the focus:
  the inner inputs (NumberField, SliderField, ScrubNumber, TextField, TextAreaField, SelectField,
  the ColorPicker hex) never draw a ring of their own. `page.css`'s focus ring now has zero
  specificity, so it no longer overrides the kit's (or the app's) focus rules.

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
