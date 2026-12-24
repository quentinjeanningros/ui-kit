# UI kit

The shared React interface kit of Kube & Pill projects: tokens, inspector fields, buttons, menus,
popovers, a toolbar and a docked debug panel. Dark by default, light with `data-theme="light"`.

Run `bun run dev` for the showcase: every token and component, in every state, in both themes.

## Install

React 19, React DOM and `lucide-react` are peer dependencies: the app provides them.

```sh
bun add @quentinjeanningros/ui-kit
```

The kit is public on npmjs.com: no `.npmrc`, registry setting or token is needed.

`dist/` is also committed, so `bun add github:quentinjeanningros/ui-kit#v0.7.0` works without a
registry or a build step.

### Local link, while working on the kit

```sh
cd ~/Projects/ui-kit && bun install && bun link
cd ~/Projects/my-app && bun link @quentinjeanningros/ui-kit
```

That adds `"@quentinjeanningros/ui-kit": "link:@quentinjeanningros/ui-kit"` to the app. The app
uses the kit's `dist/`, so run `bun run build` in the kit after a change. A linked kit has its own
`node_modules`; make Vite use the app's copies of the peers, or React breaks with two copies:

```ts
// vite.config.ts
export default defineConfig({
  resolve: { dedupe: ["react", "react-dom", "lucide-react"] },
});
```

## Use

Import the stylesheet once, at the app's entry. It holds the Geist fonts, the tokens and every
component's styles, plus defaults scoped to the kit's own elements (box sizing, type, the focus
ring): it never styles the app's `body` or elements.

A full app built on the kit also imports `page.css`, after it: the kit's background, type,
focus ring and selection colour on the whole page, and no body margin. An app that only borrows a
few components, say a debug dock, leaves it out and keeps its own page styles.

```tsx
// Full app
import "@quentinjeanningros/ui-kit/styles.css";
import "@quentinjeanningros/ui-kit/page.css";

// Only some components
import "@quentinjeanningros/ui-kit/styles.css";
```

The stylesheets are compiled CSS: an app needs no Tailwind to use the kit. An app that runs
Tailwind v4 itself can share the kit's tokens: import `theme.css` after Tailwind, and its utilities
read the kit's values (`bg-field`, `text-text-muted`, `font-mono`, `rounded-sm`, `p-2` on the 4px
grid). The kit's own utilities are prefixed `uk:` and never match the app's classes.

```css
@import "tailwindcss";
@import "@quentinjeanningros/ui-kit/theme.css";
```

```tsx
import "@quentinjeanningros/ui-kit/styles.css";
import { Panel, Section, SliderField, ColorField } from "@quentinjeanningros/ui-kit";

function Inspector() {
  const [size, setSize] = useState(24);
  const [color, setColor] = useState("#ffcc00");
  return (
    <Panel>
      <Section title="Fill">
        <SliderField label="Size" value={size} min={0} max={100} unit="px" onChange={setSize} />
        <ColorField label="Color" value={color} onChange={setColor} />
      </Section>
    </Panel>
  );
}
```

Switch themes with `document.documentElement.dataset.theme = "light"` (remove it, or set `"dark"`,
for dark).

Motion follows the system's reduced-motion setting. For an app-level setting that wins over it, set
`document.documentElement.dataset.motion` to `"full"` or `"reduced"`; remove it to follow the system
again.

### Checkbox

```tsx
<Checkbox
  label="maya@gmail.com"
  description="2 of 5 folders"
  checked={all}
  indeterminate={some && !all}
  onChange={selectAll}
/>
<Checkbox ariaLabel="Select the message" checked={selected} onChange={setSelected} />
```

`Checkbox` is controlled, like `Switch`. `indeterminate` shows the box as partly on
(`aria-checked="mixed"`) whatever `checked` says, and a click then calls `onChange(true)`: the app
turns everything under it on. The whole row is clickable. Without a `label`, give it an `ariaLabel`.

### Dates and times

```tsx
<DateField label="Send on" value={day} min="2026-12-23" onChange={setDay} />
<TimeField label="Send at" value={time} onChange={setTime} />
<DateTimeField label="Send later" value={date} min={now} onChange={setDate} />
<DateTimePicker label="Send at" value={date} min={now} onChange={setDate} />
```

`DateField` holds `"2026-12-24"`, `TimeField` `"08:00"`, and `DateTimeField` a `Date`; all are `null`
when empty. Use `DateTimeField` to plan something: only an instant tells apart the two passes of an
hour the clocks go through twice.

`DateTimePicker` is `DateTimeField` without the popover: always open, under a date field and a time
field, for a sheet. It fills its parent's width (290px at least) and puts the time below the weeks
when both do not fit. For a sheet taller than its window, let the part around the picker scroll and
keep the buttons out of it:

```css
.sheet {
  display: flex;
  flex-direction: column;
  max-height: 100%;
}
.sheet-middle {
  min-height: 0;
  overflow-y: auto;
}
```

Language, first day of the week and AM/PM come from the browser's locale. A browser does not tell
when the user changed the first day or the clock in the system's own settings: an app that knows
passes `weekStart` (0 for Sunday) and `hours` (12 or 24).

### Skeletons

```tsx
<SkeletonGate
  loading={mail.loading}
  skeleton={
    <div className="mail-row">
      <SkeletonAvatar />
      <SkeletonLine width={90} />
      <SkeletonLine width={150} />
    </div>
  }
  error={mail.error && <LoadFailed onRetry={mail.retry} />}
>
  <MailRow mail={mail.data} />
</SkeletonGate>;
```

`SkeletonGate` keeps the time: nothing shows for the first 200 ms, then the skeleton stays at least
300 ms and fades to the content in 120 ms (`SKELETON_DELAY`, `SKELETON_MIN`, `SKELETON_FADE`). The
skeleton holds its room from the start, so nothing around it moves. `children` are drawn only once
`loading` is false; `error` takes the place of both, even while `loading` is true. The gate is
`aria-busy` until then, and the parts are hidden from screen readers. To refresh content that stays
on screen, leave `loading` false.

- `SkeletonLine`: an 8px bar, as tall as a line at the font size around it, so lines stack like the
  text they stand for. `width` in px or any CSS width.
- `SkeletonAvatar`: 22px, or `size`.
- `SkeletonBlock`: `width` and `height` of the picture; it shrinks in a narrower parent and keeps its
  shape. 16:9 without a height, as wide as its parent without a width.
- `Skeleton`: the same region without the timing, always shown.

One band sweeps across all the parts of a region. It is placed against the region, so a box with a
`position` or a `transform` between the two (a virtual list's row, say) gets a band of its own: the
same one if it is as wide as the region. The band stops off screen, in a hidden page and under
reduced motion.

### Colour

The interface is pure gray (R = G = B), so it never tints the content it edits. The one hue is the
accent, the soft blue `#A2C1EA` of the owner's VS Code and Orca themes, darkened to `#24589E` in
light for contrast:

- `--color-focus` for focus rings: the accent at 75% in dark, solid in light.
- `--color-selection` for selected text and ranges: the accent at 25%.
- `--color-accent` and `--color-accent-hover` for the odd solid fill (a badge, a primary call to
  action), with `--color-on-accent` text on it: `#0E0E0D` in dark, `#FAFAFA` in light.

`--color-danger` is for errors only. Every text colour passes 4.5:1 and the focus ring 3:1 on the
kit's surfaces in both themes.

### Palette

For content, not for the interface: five gradients from the owner's Gradient Wallpaper Figma
file, the same in both themes. Each is a `--gradient-<name>` token, a top-to-bottom
`linear-gradient` ending in black, with one `--palette-<name>-<n>` colour per stop:

| Gradient           | Stops                                                |
| ------------------ | ---------------------------------------------------- |
| `--gradient-dusk`  | `#A2C2EA` 3.2%, `#E5674B` 36.264%, `#FF2E00` 50.421% |
| `--gradient-volt`  | `#F0FF80` 3.2%, `#5E84FE` 33.731%, `#001CFD` 49.839% |
| `--gradient-dune`  | `#606139` 3.2%, `#FF7E51` 30.446%, `#D5D2C9` 50.421% |
| `--gradient-tide`  | `#CDB9DF` 3.2%, `#6E7FB2` 29.477%, `#1A7B5D` 50.615% |
| `--gradient-berry` | `#B3EDE0` 3.2%, `#E192C8` 33%, `#CC667B` 50%         |

All five reach black at 72%. In Figma the black is a blurred overlay rather than a stop; 72% is
where the wallpaper render turns black.

```css
.hero {
  background: var(--gradient-dusk);
}
```

Some palette colours also have a darker `--palette-<name>-<n>-light` shade for icons and text on
light surfaces: `dusk-3` `#D40000`, `volt-1` `#925E00`, `volt-2` `#3E5ED4`, `dune-1` `#6A6C43`,
`dune-2` `#BB3F05`, `tide-3` `#21792C`, `berry-1` `#007575`, `berry-2` `#995083`, `berry-3`
`#AA485E`. Two have a lighter `--palette-<name>-<n>-dark` shade for icons and text on dark surfaces:
`dune-1` `#828347` and `tide-3` `#338E6F`. Like the palette, these shades are the same in both
themes.

### Debug panel

Debug controls go in a `DebugDock`, never in a panel floating over the content:

```tsx
<DebugDock title="Debug">
  <SliderField label="Speed" value={speed} min={0} max={4} step={0.1} onChange={setSpeed} />
</DebugDock>;
```

The page shrinks beside it, with or without `page.css`: while a dock is mounted it sets
`--dock-inset-right` (or `-left`) on `<html>` and sets the body's side margins to them. A layout
that is `position: fixed` to the viewport uses the same variables, e.g.
`right: var(--dock-inset-right)`; they are `0px` without a dock. The margin animates when the dock
opens or collapses, never on load, so a layout measured on the first frames gets its final width.

## Release

1. Bump `version` in `package.json` (and add a `CHANGELOG.md` entry).
2. `bun run build`, then `bun run check`.
3. Commit (with `dist/`) and tag `vX.Y.Z`, the same version with a `v`.
4. Push with tags: `git push --follow-tags`.

The tag starts `.github/workflows/publish.yml`, which publishes to npmjs.com with trusted
publishing (OIDC) and provenance. It fails early if the tag is not `v` + the `package.json`
version, then runs `bun install`, `bun run check` and `bun run build`, and `npm publish`. No npm
token or repository secret is used. `publishConfig` in `package.json` makes the package public on
the npm registry, and `files` ships only `dist/`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, the README
and `package.json`.

### One-time setup on npmjs.com

The owner links the package to the workflow once, on npmjs.com: the package's **Settings**, then
**Trusted Publisher**, choose **GitHub Actions**, and enter:

- Organization or user: `quentinjeanningros`
- Repository: `ui-kit`
- Workflow filename: `publish.yml`
- Environment: leave empty

Then, in the same settings, publishing access can be set to require two-factor authentication and
disallow tokens, so only the workflow can publish.

## License

[Mozilla Public License 2.0](LICENSE). The Geist fonts are under the SIL Open Font License 1.1;
see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
