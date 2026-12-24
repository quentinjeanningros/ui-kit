# CLAUDE.md

Guidance for Claude Code in this repository.

## What this is

The shared React interface kit of Kube & Pill projects, open source under MPL-2.0 (`LICENSE`).
Apps install it from npmjs.com or through `bun link` (see README). The Paper file "UI Kit"
(board "00 — Tokens") is the design reference for the tokens; `src/styles/theme.css` is the code
source of truth. The `showcase/` app stands in for the Paper component page.

## Rules

- **Tokens only.** Component CSS uses `var(--…)` from `theme.css`, never raw colors or sizes
  (small fixed geometry like a 16px swatch is fine). The UI is pure gray; `--color-accent` is only
  for focus and selection, `--color-danger` only for errors. A new token goes in both themes, in
  the `@theme` map at the end of `theme.css`, and in the showcase's token list.
- **Utilities or CSS, one place per element.** Tailwind v4 builds the stylesheet. An element's
  styles go in its JSX as `uk:` utilities (`className="uk-menu uk:flex uk:flex-col uk:gap-0.5"`)
  only when it needs five or fewer and no state, variant, pseudo-element, `:has()` or other rule
  touches the same properties; otherwise they all stay in `Name.css` under the `uk-` class, as
  plain CSS with tokens (no `@apply`). The `uk-` class is always kept: it is the public hook.
  Never use utilities that need Tailwind's `--tw-*` properties (borders, shadows, rings,
  transforms, transitions): the build fails on `@layer`, `@property`, `--tw-` or a class that is
  neither `uk-` nor `uk:` in `styles.css`.
  No preflight and no Tailwind default theme: only the kit's tokens exist.
- **Nothing global.** `styles.css` only styles `uk-` elements (and the body's side margins while a
  dock is mounted). Page-wide rules go in `page.css`, which apps opt into.
- **Reduced motion** styles go in `@variant reduced { … }` (defined in `styles.css`), in a rule of
  their own so the build stays free of nested CSS, never in a bare `prefers-reduced-motion` query:
  the root's `data-motion` overrides the system.
- **No app state.** Components are controlled (`value` + `onChange`), know nothing about stores,
  routing or storage, and never fetch.
- **States are required.** Every interactive control has rest, hover, active, focus-visible and
  disabled styles, and a row in the showcase's state matrix (`showcase/src/States.tsx`, forced
  states mirrored in `showcase.css`).
- **Debug panels dock.** Debug controls live in `DebugDock`: a fixed side panel the page shrinks
  beside, never one floating over content. This is the owner's rule for all projects.
- **No licensed assets.** Fonts are Geist and Geist Mono from `@fontsource-variable` only (OFL,
  noted in `THIRD_PARTY_NOTICES.md`). Never add a font or asset under a license that forbids
  redistribution; a new third-party asset gets its notice in `THIRD_PARTY_NOTICES.md`.
- **Accessible.** Proper roles and names, every control usable from the keyboard, visible focus.
- Ask before adding a dependency of any weight; runtime dependencies are the two Fontsource
  packages and nothing else. Tailwind (`tailwindcss`, `@tailwindcss/node`, `/oxide`, `/vite`) is
  build-only: apps get compiled CSS and need no Tailwind.

## Layout

- `src/components/Name.tsx` + `Name.css`: one component per file, classes prefixed `uk-`
  (`uk-name`, `uk-name__part`, `uk-name--variant`). Rows share `Field.css` (`uk-row`,
  `uk-row__label`, `uk-row__value`, `uk-row__input`).
- `PickerField` is the shell of the date and time fields (typed text, popover, message); `Calendar`,
  `TimeColumns` and their parts are internal, not exported. `DateTimeField` (popover) and
  `DateTimePicker` (inline) share `DateTimePanel` (weeks and time), `PickerRow` (the text's box),
  `useTypedText` (typed text until confirmed) and `lib/dateTimePlan.ts` (value, minimum and zone).
- `Skeleton` (the region, with its band) holds the parts; `SkeletonGate` adds the timing
  (`useSkeletonPhase`). The band relies on the parts not being positioned: see `Skeleton.css`.
- `src/hooks/`: `useNumberScrub` (drag / type / keys for every number control), `useRowDrag`
  (the time columns pulled by the pointer), `useDismiss`,
  `usePlacedPanel` (where a popover goes), `useRowWindow` (a long list that draws only what shows).
- `src/lib/`: pure helpers (math, color, cx, dates) with tests. Days are whole numbers (`days.ts`),
  never `Date`; only `zone.ts` knows time zones and clock changes; `dateLocale.ts` holds what `Intl`
  tells of a language.
- `src/styles/`: `theme.css` (the tokens as plain `:root` properties, then their Tailwind
  `@theme inline reference` map; shipped raw as `dist/theme.css` for apps on Tailwind), `base.css` (defaults scoped to `uk-` elements: box sizing, type,
  focus ring), `centre.css` (after the components: the one rule that puts `--text-drop` above the
  line of every one-line box; add a new such box to its list, never a nudge of its own), `page.css`
  (opt-in page defaults, shipped as `dist/page.css`).
- `src/styles.css`: the stylesheet entry (fonts, tokens, `base.css`, every component, then the
  `uk:` utilities found in `src/components/*.tsx`), never
  styling the app's own elements. Full apps add `page.css` after it; partial users leave it out.
  The dock's page inset lives in `DebugDock.css`: while mounted, the dock sets `data-dock-<side>` on
  `<html>`, which drives `--dock-inset-*` and the body's side margins; the margin transition waits
  for `data-dock-<side>-motion`, set two frames after mount.
- `src/index.ts`: the public API.
- `dist/`: built output, committed so git installs need no build.

## Adding a component

1. `src/components/Name.tsx` and `Name.css`, tokens only, with all states.
2. `@import "./components/Name.css";` in `src/styles.css`; export it from `src/index.ts`.
3. Behaviour tests next to it (`Name.test.tsx`, Vitest + Testing Library on happy-dom).
4. A showcase entry: live in `showcase/src/App.tsx` (or the inspector), and a row in `States.tsx`
   if it is interactive.
5. `bun run build` and commit `dist/` with the change; `bun run check` must pass.

## Commands

```sh
bun install
bun run dev          # showcase on http://localhost:5173
bun run test         # Vitest
bun run typecheck    # tsc --noEmit (TypeScript 7)
bun run lint         # Biome (bun run format to fix)
bun run build        # dist/: index.js, .d.ts, styles.css (Tailwind), page.css, theme.css
bun run check:dist   # fails if dist/ is not what the source builds
bun run check        # all of the above checks
```

A release: bump `version` in `package.json`, `bun run build`, commit with `dist/`, tag `vX.Y.Z`.
The owner pushes with tags (`git push --follow-tags`); `.github/workflows/publish.yml` then
publishes to npmjs.com through trusted publishing (OIDC, with provenance): it fails if the tag is
not `v` + the `package.json` version, runs `bun run check` and `bun run build`, then
`npm publish`. No npm token or repository secret exists or is needed. Actions in the workflow are
pinned by full commit SHA, with the version tag in a comment. Never push, publish, merge or open
a PR.

Apps install it from npmjs.com with no `.npmrc` or token. A token is never committed. `files`
ships only `dist/`, `LICENSE`, `THIRD_PARTY_NOTICES.md` and the README: check with
`npm pack --dry-run`.

## Conventions

- Strict TypeScript with `noUncheckedIndexedAccess`; prefer narrowing over non-null assertions.
- Biome: 2 spaces, double quotes, 100 columns.
- Code written to be reviewed: simple and readable. Comments are rare, only above genuinely
  complex functions or blocks, never inside them.
