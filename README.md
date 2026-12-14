# UI kit

Decalab's interface as a shared React kit: tokens, inspector fields, buttons, menus, popovers, a
toolbar and a docked debug panel. Dark by default, light with `data-theme="light"`.

Run `bun run dev` for the showcase: every token and component, in every state, in both themes.

## Install

The kit is not on npm. `dist/` is committed, so neither way needs a build step in the app.
React 19, React DOM and `lucide-react` are peer dependencies: the app provides them.

### From GitHub, at a tagged version

```sh
bun add github:quentinjeanningros/ui-kit#v0.1.0
# private repo over SSH:
bun add git+ssh://git@github.com/quentinjeanningros/ui-kit.git#v0.1.0
```

Upgrade by changing the tag.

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

Import the stylesheet once, at the app's entry. It holds the Geist fonts, the tokens, page
defaults and every component's styles.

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

### Debug panel

Debug controls go in a `DebugDock`, never in a panel floating over the content:

```tsx
<DebugDock title="Debug">
  <SliderField label="Speed" value={speed} min={0} max={4} step={0.1} onChange={setSpeed} />
</DebugDock>;
```

The page shrinks beside it: the dock sets `--dock-inset-right` (or `-left`) on `<html>` and the
body's margin follows. A layout that is `position: fixed` to the viewport uses the same variables,
e.g. `right: var(--dock-inset-right)`.
