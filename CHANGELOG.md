# Changelog

## Unreleased

- `SkeletonLine`, `SkeletonAvatar` and `SkeletonBlock`: placeholders for what the network has not
  sent yet, in any layout, with one dithered band sweeping across them all. The band only moves by
  `transform`, stops off screen and in a hidden page, and is absent under reduced motion.
- `SkeletonGate`: shows a skeleton only after 200 ms of loading, keeps it at least 300 ms, then fades
  to the content, or to the `error`, in 120 ms. `Skeleton` is the region alone, without the timing.
- New tokens: `--color-skeleton`, `--color-skeleton-dot` and `--duration-sweep`.
- The time columns can be dragged with the mouse, a finger or a pen. A quick release carries on a
  little, and the column always settles on a time that can be picked: the closest one, never round
  the wheel (from 14:20 on, let go at 14:05 gives 14:20). The value changes once, on release. A
  press in place still picks the row pressed. Under reduced motion the column goes straight to the
  time.
- In the calendar, the 1st of another month no longer has the month's name above it: every day is
  a plain number, and colour alone tells the month in view. Today and the chosen day keep the weight
  of the other days, so no day moves when its state changes.
- Late in an hour, when none of its 5-minute steps is left (from 23:57 on), the time columns offer
  its first minute to come, as typing already did, and picking today takes it instead of midnight.
- A second finger on a slider or number field no longer takes over or ends the drag of the first.
- A menu or popover whose content changes size while open moves in the same frame: it no longer
  shows for one frame at its old place.

## 0.18.0

- `Switch`, `SegmentedControl` and `SelectField` take `aria-describedby`, set on the control that
  takes the focus (each segment for `SegmentedControl`), so a hint under a row can be tied to it.
- New token `--color-chosen-edge`: in dark, the chosen segment has a 1px inner edge (`#8A8A8A`) on
  the same fill, so it stands out at 3:1. It is transparent in light, and nothing moves.
- Light theme: the thumb of an off switch is `#646464` instead of white (4.07:1 on its track).

## 0.17.0

- `Checkbox`: off, on or partly on (`indeterminate`), alone with an `ariaLabel` or in a clickable row with a label and a description. It is a native checkbox, so the keyboard and screen readers work as usual, and it stands still with reduced motion.

## 0.16.0

- `SkeletonLine`, `SkeletonAvatar`, `SkeletonBlock` and `Skeleton`: quiet shapes for content that is still loading, with one dithered band moving across all of them together. It stands still with reduced motion and pauses off screen.
- `SkeletonGate`: shows the skeleton only after 200 ms, then for at least 300 ms, and fades the content in; an error takes its place. Screen readers hear a busy region, not the shapes.

## 0.15.0

- Time columns can be dragged with the mouse, a finger or a pen. They glide a little and settle on the nearest time that can be chosen; with reduced motion they settle at once.
- Calendar: the 1st of a month is a plain number like the other days, so no number moves while scrolling. Screen readers still hear the month.
- Menus and popovers that change size while open move to their place before the paint.
- Late in an hour the minute columns always offer a time, also after 23:55.
- `useNumberScrub`: a second finger or a missed release no longer cuts or sticks a drag.

## 0.14.0

- `DateTimePicker`: a day and a time picked in place, always open, for a sheet. It is made of the
  calendar and the time columns of `DateTimeField`, under a date field and a time field: typing
  moves the picker, picking moves the fields. It takes the same options, and asks which of the two
  when the clocks repeat the hour. `onChange` always gives a `Date`: emptied text comes back.
- It is as wide as its parent. From 440px (496px with AM/PM) the time sits beside the weeks, below
  that under them, down to 290px. It never scrolls by itself: its parent does.
- An arrow key in the calendar scrolls a parent just enough to keep the weeks in view.

## 0.13.0

- `DateField`: a day, typed ("24 12", "24 Dec", "tomorrow", "mon") or picked in a calendar whose
  weeks scroll without end, with a quick jump by month and year. `min` turns earlier days off.
- `TimeField`: a time, typed to the minute or picked in columns that go round in steps of 5.
- `DateTimeField`: both in one field and one popover. Its value is a `Date`, so the day the clocks
  change is exact: the hour they skip is off, and for the hour they repeat it asks which one.
  `timeZone` sets another zone than the system's.
- All three follow the browser's language and region: first day of the week, AM/PM or 24 hours,
  names and order. `locale`, `weekStart` and `hours` override them. No date library is used.
- New token `--color-calendar`: the panel of these fields.

## 0.12.1

- On screens at 2x and above, 12px and 16px text in one-line boxes (buttons, segmented controls,
  field rows, selects and their options, one-line tooltips) sits half a pixel lower. The font's
  rounded metrics left it a quarter of a pixel high, which the eye reads as off; it is now a quarter
  low, which reads as centred. Other sizes and other screens are unchanged, and so are icons.
- New token `--text-drop`: what such a box adds above its line, worked out from the font size (1px
  or 0). One rule, in `centre.css`, sets it as `padding-block` on the kit's boxes. An app that gives
  one of them a `padding` undoes it: set `padding-inline`. An app's own one-line boxes take
  `padding-block: var(--text-drop) 0`; text in a font with other metrics sets the token anew.

## 0.12.0

- Text sits in the middle of its box at every size and in every theme. Browsers round a font's
  ascent and descent, and round the space above a line down, so the old `line-height: 1.4` left text
  up to 1px too high. Every element now takes `line-height: var(--line-text)`, a new token: about
  1.4, but a whole and even number of pixels over the font's own height (12px on 16px, 13px on 19px,
  14px on 20px). `page.css` does the same for the app's elements.
- An app whose element uses a font with other metrics than Geist sets `--line-text` on it. A
  `line-height` set on a container no longer reaches the elements inside it: set it on them, or set
  `--line-text`, which is inherited.
- Removed `--text-optical-offset` and its Tailwind name `optical`: the padding it added is no longer
  needed.

## 0.11.0

- App-level motion setting: `data-motion="full"` or `"reduced"` on `<html>` wins over the system's
  `prefers-reduced-motion` in every kit component (Switch, Popover, DebugDock, Tooltip). Without the
  attribute, the kit follows the system as before.

## 0.10.1

- Palette: lighter `--palette-<name>-<n>-dark` shades for icons and text on dark surfaces:
  `--palette-dune-1-dark` (`#828347`) and `--palette-tide-3-dark` (`#338E6F`). Tailwind names:
  `dune-1-dark`, `tide-3-dark`.

## 0.10.0

- Palette: a fifth gradient, `--gradient-berry` (`--palette-berry-1` to `-3`), and darker
  `--palette-<name>-<n>-light` shades for icons and text on light surfaces (dusk-3, volt-1,
  volt-2, dune-1, dune-2, tide-3, berry-1 to 3). Tailwind names: `berry-1`, `berry-1-light`.

## 0.9.1

- Switch: clicking the thumb of a standalone switch that is on now turns it off (the thumb no longer
  catches the click meant for the input).

## 0.9.0

- New Switch component: square on/off switch (30x18 track, 4px radius), controlled (`checked` +
  `onChange`, `label` or `ariaLabel`), native checkbox with role=switch. New `--color-switch-thumb`
  token.

## 0.8.3

- New `--color-control-edge` token (#808080 in light, transparent in dark). `--color-field-edge`
  (field rows, SegmentedControl, TextAreaField) now uses it, so light controls get a 3:1 edge.

## 0.8.2

- Light theme contrast: subtle text #808080 -> #646464 and danger #D93A3A -> #C22F2F, so both
  reach 4.5:1 on the background. Dark theme unchanged.

## 0.8.1

- Popover keeps its panel placed after it opens: it watches the panel and its button for size
  changes (and ancestors for scroll), so a panel that grows flips or shifts to stay clear of the
  button and inside the window. The transform-origin follows, and the open animation does not
  replay.

## 0.8.0

- Popover (and so every Menu and ColorField panel) now flips above its button when there is not
  enough room below (or below when there is none above), takes the other horizontal alignment when
  it would overflow a side, then shifts to stay 8px inside the window. It repositions on window
  resize.
- It opens with a light scale and fade (120ms) from the edge facing its button, horizontally
  aligned with the button's centre, computed from the placement it actually took. With
  `prefers-reduced-motion` it only fades, for 80ms.
- `placePanel` in `src/lib/placement.ts` holds the decision, with tests.

## 0.7.0

- Open source under the Mozilla Public License 2.0 (`LICENSE`). The Geist fonts' SIL Open Font
  License is noted in `THIRD_PARTY_NOTICES.md`; both ship in the package.
- Published publicly on npmjs.com instead of GitHub Packages. Apps drop the
  `@quentinjeanningros:registry` line and the token from their `.npmrc` (and `NPM_TOKEN` on
  Vercel, if nothing else needs it), then reinstall.
- No code or style changes.

## 0.6.0

- No full-caps labels anywhere. Section headers, Popover titles, Menu labels and the DebugDock
  title (open and on the collapsed rail) are in normal case: 11px (`--text-xs`), letter-spacing 0,
  line height 14px, as in Dose mail. Section headers keep the muted grey, one step above subtle.
- Removed the `--tracking-caps` token. Apps that used it should drop it.
- Hex values are shown as typed or stored (no forced uppercase) in ColorField, ColorPicker
  swatches and the hex input.
- Showcase labels (subtitles, state matrix headers) follow the same rule.

## 0.5.0

- New `Tooltip`, from the Paper board "09 — Tooltip": a flat name tag with an optional shortcut
  in Geist Mono, placed top, bottom, left or right of its trigger, 6px away. It flips when there
  is no room, then tries the other axis, and stays 8px inside the window; labels wrap at 240px
  (less in a narrower window). Use it as a wrapper
  (`<Tooltip label="Duplicate" shortcut="Ctrl D"><button …/></Tooltip>`) or through
  `useTooltip` for a custom trigger.
- Behaviour: the first hover waits 400ms (`TOOLTIP_DELAY`) and fades in over 120ms; within 300ms
  of one hiding (`TOOLTIP_GRACE`) the next shows at once. Focus shows it without the wait when
  the trigger shows its focus ring (`:focus-visible`); mouse focus, touch and focus coming back
  with the window never do. Leave, blur, press, a scroll around the trigger, a resize and Escape
  hide it, and that Escape no longer reaches a popover or dialog around it. No fade under reduced
  motion. It has `role="tooltip"` and, while shown, is in the trigger's `aria-describedby` unless
  it only repeats the trigger's name. Hidden tooltips render nothing; shown ones are manual
  popovers in the top layer, above modal dialogs, inside one `uk-tooltip-layer` element at the
  end of `<body>` that takes no layout box.
- The kit no longer sets any native `title`: `IconButton` shows its `label` in the tooltip (or
  its `title`, when given), `Button`'s `title` now feeds the tooltip, ColorPicker swatches show
  their hex, and a NumberField with an `ariaLabel` shows it. `Button` and `IconButton` take
  `shortcut` and `tooltipPlacement`; DebugDock's collapse button points its tooltip into the page.
- New tokens: `--color-tooltip` (`--color-field` in dark, `--color-surface-raised` in light),
  `--shadow-tooltip` and `--duration-exit` (80ms).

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
