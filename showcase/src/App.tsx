import { Moon, Sun } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import {
  Button,
  Checkbox,
  ColorPicker,
  DebugDock,
  FieldHint,
  NumberField,
  Panel,
  ReadoutRow,
  ScrubNumber,
  Section,
  SegmentedControl,
  SliderField,
  Switch,
} from "../../src";
import { DateTimeDemo } from "./DateTimeDemo";
import { Inspector } from "./Inspector";
import { Palette } from "./Palette";
import { SendAtDemo } from "./SendAtDemo";
import { SkeletonDemo } from "./SkeletonDemo";
import { States } from "./States";
import { Tokens } from "./Tokens";
import { ToolbarDemo } from "./ToolbarDemo";
import { TooltipDemo } from "./TooltipDemo";

type Theme = "dark" | "light";

const FOLDERS = ["Inbox", "Work / Clients", "Work / Invoices", "Newsletters"];

function initialTheme(): Theme {
  const asked = new URLSearchParams(location.search).get("theme");
  return asked === "light" ? "light" : "dark";
}

function useViewportWidth() {
  const [width, setWidth] = useState(document.body.clientWidth);
  useEffect(() => {
    const observer = new ResizeObserver(() => setWidth(document.body.clientWidth));
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);
  return width;
}

function Block({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="sc-block" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="sc-title">
        {title}
      </h2>
      <p className="sc-intro">{intro}</p>
      {children}
    </section>
  );
}

export function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [color, setColor] = useState("#2f6fe4");
  const [layers, setLayers] = useState(80);
  const [gap, setGap] = useState(48);
  const [scale, setScale] = useState(1);
  const [snap, setSnap] = useState(true);
  const [hideBoxes, setHideBoxes] = useState(false);
  const [folders, setFolders] = useState([true, true, false, false]);
  const allFolders = folders.every(Boolean);
  const pageWidth = useViewportWidth();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const themeOptions = [
    { value: "dark" as const, label: <Moon size={14} />, ariaLabel: "Dark" },
    { value: "light" as const, label: <Sun size={14} />, ariaLabel: "Light" },
  ];

  return (
    <>
      <main className="sc-page" style={{ gap }}>
        <header className="sc-header">
          <div>
            <h1 className="sc-h1">UI kit</h1>
            <p className="sc-intro">
              The shared React interface kit of Kube & Pill projects. Pure grays, one soft blue
              accent for focus and selection, dark by default.
            </p>
          </div>
          <SegmentedControl
            ariaLabel="Theme"
            value={theme}
            options={themeOptions}
            onChange={setTheme}
          />
        </header>

        <Block
          id="tokens"
          title="Tokens"
          intro="CSS custom properties from theme.css. Values follow the theme."
        >
          <Tokens key={theme} />
        </Block>

        <Block
          id="palette"
          title="Palette"
          intro="Decorative content colour from the owner's gradient wallpapers, the same in both themes. Never for the interface: it stays gray, with the accent for focus and selection."
        >
          <Palette />
        </Block>

        <Block
          id="states"
          title="States"
          intro="Rest, hover, active, focus-visible and disabled for every control. Hover, active and focus are forced here for display; everything is live too."
        >
          <States />
        </Block>

        <Block id="components" title="Components" intro="The rest of the kit, live.">
          <div className="sc-grid">
            <Panel className="sc-card">
              <Section title="Buttons">
                <div className="sc-row">
                  <Button variant="primary">Export PNG</Button>
                  <Button>Save JSON</Button>
                  <Button variant="ghost">Cancel</Button>
                </div>
                <Button block>Block button</Button>
              </Section>
              <Section title="Numbers">
                <SliderField
                  label="Scale"
                  value={scale}
                  min={0.25}
                  max={4}
                  step={0.05}
                  unit="×"
                  onChange={setScale}
                />
                <NumberField label="Layers" value={layers} min={0} max={500} onChange={setLayers} />
                <ReadoutRow
                  label="Inline scrub"
                  value={
                    <ScrubNumber
                      label="Inline opacity"
                      value={layers}
                      min={0}
                      max={500}
                      onChange={setLayers}
                    />
                  }
                />
                <FieldHint>Drag sideways, click to type, arrows to nudge (Shift ×10).</FieldHint>
              </Section>
              <Section title="Switches">
                <Switch label="Snap to grid" checked={snap} onChange={setSnap} />
                <Switch label="Hide image boxes" checked={hideBoxes} onChange={setHideBoxes} />
                <Switch label="Locked" checked disabled onChange={setSnap} />
                <div className="sc-row">
                  <Switch ariaLabel="Snap, alone" checked={snap} onChange={setSnap} />
                  <Switch ariaLabel="Disabled, alone" checked={false} disabled onChange={setSnap} />
                </div>
              </Section>
              <Section title="Checkboxes">
                <Checkbox
                  label="maya@gmail.com"
                  description={`${folders.filter(Boolean).length} of ${folders.length} folders`}
                  checked={allFolders}
                  indeterminate={!allFolders && folders.some(Boolean)}
                  onChange={(next) => setFolders(folders.map(() => next))}
                />
                <div className="sc-indent">
                  {FOLDERS.map((name, index) => (
                    <Checkbox
                      key={name}
                      label={name}
                      checked={folders[index] ?? false}
                      onChange={(next) => setFolders(folders.with(index, next))}
                    />
                  ))}
                </div>
                <Checkbox
                  label="Star"
                  description="Gmail only"
                  checked={false}
                  disabled
                  onChange={setSnap}
                />
                <div className="sc-row">
                  <Checkbox ariaLabel="Snap box, alone" checked={snap} onChange={setSnap} />
                  <Checkbox ariaLabel="Disabled box, alone" checked disabled onChange={setSnap} />
                </div>
              </Section>
              <Section title="Closed section" defaultOpen={false}>
                <FieldHint>Hidden until opened.</FieldHint>
              </Section>
            </Panel>
            <Panel className="sc-card">
              <Section title="ColorPicker">
                <ColorPicker value={color} onChange={setColor} />
                <FieldHint>{color}</FieldHint>
              </Section>
            </Panel>
          </div>
        </Block>

        <Block
          id="editor"
          title="Menu, popover and toolbar"
          intro="Generic editor primitives. Arrow keys move inside the toolbar and menus; Escape closes and returns focus."
        >
          <ToolbarDemo />
        </Block>

        <Block
          id="date-time"
          title="Date and time"
          intro="Pick or type: 24 12, 24 Dec, tomorrow, mon, 8:37, 8pm. Down goes into the popover, Enter confirms, Escape closes."
        >
          <DateTimeDemo />
        </Block>

        <Block
          id="inline-picker"
          title="Date and time, inline"
          intro="Always open, for a sheet. Type in either field or pick below: both follow. The sheet's middle scrolls and its buttons stay."
        >
          <SendAtDemo />
        </Block>

        <Block
          id="tooltip"
          title="Tooltip"
          intro="The kit's name tag for controls. The first hover waits 400 ms; a neighbour within 300 ms shows at once. Keyboard focus shows it, a press, Escape or scroll hides it, touch never shows it."
        >
          <TooltipDemo />
        </Block>

        <Block
          id="skeleton"
          title="Skeleton"
          intro="Holds the place of what the network has not sent yet. It shows after 200 ms, stays at least 300 ms and fades to the content in 120 ms: a fast load shows nothing. Still under reduced motion."
        >
          <SkeletonDemo />
        </Block>

        <Block
          id="inspector"
          title="Sample inspector"
          intro="A layer inspector built only from kit components."
        >
          <Inspector />
        </Block>
      </main>

      <DebugDock title="Debug">
        <Section title="Showcase">
          <SegmentedControl
            label="Theme"
            value={theme}
            options={themeOptions}
            onChange={setTheme}
          />
          <SliderField
            label="Block gap"
            value={gap}
            min={16}
            max={96}
            unit="px"
            onChange={setGap}
          />
        </Section>
        <Section title="Readouts">
          <ReadoutRow label="Page width" value={`${pageWidth} px`} />
          <ReadoutRow label="Layers" value={layers} />
        </Section>
        <FieldHint>The page shrinks beside this dock. Collapse it with the button above.</FieldHint>
      </DebugDock>
    </>
  );
}
