# Changelog

## 0.2.1

- Optical text balance: buttons, field rows, scrub numbers, segments, section headers and dock
  titles take `--text-optical-offset` (1px) of top padding at the same height, so Geist moves
  down half a pixel to sit centred.

## 0.2.0

- The accent is now the soft blue `#A2C1EA` of the owner's VS Code and Orca themes (hover
  `#B5CEEF`), and `#24589E` (hover `#1E4A85`) in light, replacing `#4D8DFF` and `#2F6FE4`.
- New tokens: `--color-accent-hover`, `--color-on-accent` (text on solid accent fills),
  `--color-focus` (the accent at 75% in dark, solid in light; every focus ring uses it) and
  `--color-selection` (the accent at 25%; used by `page.css`).
- Grays are unchanged.

## 0.1.0

- First release.
