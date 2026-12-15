# UI kit

Decalab's interface as a shared React kit: tokens, inspector fields, buttons, menus, popovers, a
toolbar and a docked debug panel. Dark by default, light with `data-theme="light"`.

Run `bun run dev` for the showcase: every token and component, in every state, in both themes.

## Install

The kit is published to GitHub Packages, not npm. React 19, React DOM and `lucide-react` are peer
dependencies: the app provides them.

### From GitHub Packages

Commit this `.npmrc` at the app's root, exactly:

```ini
@quentinjeanningros:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

Set `NPM_TOKEN` to a GitHub token with `read:packages` (in the shell profile locally), then:

```sh
bun add @quentinjeanningros/ui-kit
```

The `.npmrc` only names the variable: a token is never committed. On Vercel, add `NPM_TOKEN` as a
project environment variable (Settings → Environment Variables, for every environment that builds);
the install step reads it through the committed `.npmrc`.

`dist/` is also committed, so `bun add github:quentinjeanningros/ui-kit#v0.1.0` still works without
a registry or a build step.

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

A full app built on the kit (Decalab) also imports `page.css`, after it: the kit's background, type,
focus ring and selection colour on the whole page, and no body margin. An app that only borrows a
few components, say a debug dock (Seed Journal), leaves it out and keeps its own page styles.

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

For content, not for the interface: four gradients from the owner's Gradient Wallpaper Figma
file, the same in both themes. Each is a `--gradient-<name>` token, a top-to-bottom
`linear-gradient` ending in black, with one `--palette-<name>-<n>` colour per stop:

| Gradient          | Stops                                                |
| ----------------- | ---------------------------------------------------- |
| `--gradient-dusk` | `#A2C2EA` 3.2%, `#E5674B` 36.264%, `#FF2E00` 50.421% |
| `--gradient-volt` | `#F0FF80` 3.2%, `#5E84FE` 33.731%, `#001CFD` 49.839% |
| `--gradient-dune` | `#606139` 3.2%, `#FF7E51` 30.446%, `#D5D2C9` 50.421% |
| `--gradient-tide` | `#CDB9DF` 3.2%, `#6E7FB2` 29.477%, `#1A7B5D` 50.615% |

All four reach black at 72%. In Figma the black is a blurred overlay rather than a stop; 72% is
where the wallpaper render turns black.

```css
.hero {
  background: var(--gradient-dusk);
}
```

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

1. Bump `version` in `package.json`.
2. `bun run build`, then `bun run check`.
3. Commit (with `dist/`) and tag `vX.Y.Z`.

The owner pushes and publishes with `bun publish`. Publishing needs a GitHub token with
`write:packages`, either in `NPM_TOKEN` (read by the `.npmrc` above) or in `~/.npmrc` as
`//npm.pkg.github.com/:_authToken=<token>`. `publishConfig` in `package.json` sends it to GitHub
Packages, and `files` ships only `dist/`, the README and `package.json`.
