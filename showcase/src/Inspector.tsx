import { AlignCenter, AlignLeft, AlignRight, Copy, Shuffle } from "lucide-react";
import { useState } from "react";
import {
  ColorField,
  FieldGrid,
  FieldHint,
  IconButton,
  NumberField,
  Panel,
  ReadoutRow,
  Section,
  SegmentedControl,
  SelectField,
  SliderField,
  TextAreaField,
  TextField,
} from "../../src";

type Fill = "solid" | "noise" | "stripes";

const blendModes = [
  "Normal",
  "Darken",
  "Multiply",
  "Color burn",
  "Lighten",
  "Screen",
  "Color dodge",
  "Overlay",
  "Soft light",
  "Hard light",
  "Difference",
  "Exclusion",
  "Hue",
  "Saturation",
  "Color",
  "Luminosity",
].map((label) => ({ value: label.toLowerCase().replace(" ", "-"), label }));

/** A layer inspector assembled only from kit components, as an app would. */
export function Inspector() {
  const [frame, setFrame] = useState({ x: 128, y: 64, width: 512, height: 512, rotation: 0 });
  const [name, setName] = useState("Hazard stripes");
  const [fill, setFill] = useState<Fill>("stripes");
  const [color, setColor] = useState("#ffcc00");
  const [angle, setAngle] = useState(45);
  const [density, setDensity] = useState(0.6);
  const [opacity, setOpacity] = useState(100);
  const [blend, setBlend] = useState("normal");
  const [align, setAlign] = useState("left");
  const [text, setText] = useState("CAUTION");
  const [font, setFont] = useState("mono");
  const [seed, setSeed] = useState(4127);
  const set = (patch: Partial<typeof frame>) => setFrame((current) => ({ ...current, ...patch }));

  const band = 4 + (1 - density) * 28;
  const paint =
    fill === "solid"
      ? color
      : fill === "stripes"
        ? `repeating-linear-gradient(${angle}deg, ${color} 0 ${band}px, transparent ${band}px ${band * 2}px)`
        : `radial-gradient(circle, ${color} ${density * 2}px, transparent ${density * 2 + 0.5}px) 0 0 / 8px 8px`;

  return (
    <div className="sc-inspector-demo">
      <div className="sc-preview" aria-hidden>
        <div
          className="sc-preview__shape"
          style={{
            width: frame.width / 2,
            height: frame.height / 2,
            transform: `rotate(${frame.rotation}deg)`,
            opacity: opacity / 100,
            background: paint,
          }}
        >
          <span style={{ fontFamily: font === "mono" ? "var(--font-mono)" : "var(--font-sans)" }}>
            {text}
          </span>
        </div>
      </div>
      <Panel className="sc-inspector" aria-label="Sample inspector">
        <Section title="Layer">
          <TextField label="Name" value={name} maxLength={40} onChange={setName} />
          <SliderField
            label="Opacity"
            value={opacity}
            min={0}
            max={100}
            unit="%"
            onChange={setOpacity}
          />
        </Section>
        <Section title="Transform">
          <FieldGrid>
            <NumberField
              label="X"
              unit="px"
              value={frame.x}
              min={-4096}
              max={4096}
              onChange={(x) => set({ x })}
            />
            <NumberField
              label="Y"
              unit="px"
              value={frame.y}
              min={-4096}
              max={4096}
              onChange={(y) => set({ y })}
            />
            <NumberField
              label="W"
              ariaLabel="Width"
              unit="px"
              value={frame.width}
              min={1}
              max={4096}
              onChange={(width) => set({ width })}
            />
            <NumberField
              label="H"
              ariaLabel="Height"
              unit="px"
              value={frame.height}
              min={1}
              max={4096}
              onChange={(height) => set({ height })}
            />
            <NumberField
              label="Angle"
              ariaLabel="Rotation"
              unit="°"
              value={frame.rotation}
              min={-180}
              max={180}
              onChange={(rotation) => set({ rotation })}
            />
          </FieldGrid>
          <FieldHint>
            {frame.width} × {frame.height} px
          </FieldHint>
        </Section>
        <Section title="Fill">
          <SegmentedControl
            ariaLabel="Fill type"
            value={fill}
            options={[
              { value: "solid", label: "Solid" },
              { value: "noise", label: "Noise" },
              { value: "stripes", label: "Stripes" },
            ]}
            onChange={setFill}
          />
          <ColorField label="Color" value={color} onChange={setColor} />
          <SelectField label="Blend" value={blend} options={blendModes} onChange={setBlend} />
          <SliderField
            label="Angle"
            value={angle}
            min={0}
            max={180}
            unit="°"
            disabled={fill !== "stripes"}
            onChange={setAngle}
          />
          <SliderField
            label="Density"
            value={density}
            min={0}
            max={1}
            step={0.01}
            onChange={setDensity}
          />
          <ReadoutRow
            label="Seed"
            value={seed}
            action={
              <IconButton
                label="New seed"
                icon={<Shuffle size={14} />}
                onClick={() => setSeed(Math.floor(Math.random() * 10_000))}
              />
            }
          />
        </Section>
        <Section title="Text">
          <TextAreaField label="Content" value={text} rows={2} onChange={setText} />
          <SegmentedControl
            label="Align"
            value={align}
            options={[
              { value: "left", label: <AlignLeft size={14} />, ariaLabel: "Left" },
              { value: "center", label: <AlignCenter size={14} />, ariaLabel: "Center" },
              { value: "right", label: <AlignRight size={14} />, ariaLabel: "Right" },
            ]}
            onChange={setAlign}
          />
          <SelectField
            label="Font"
            value={font}
            options={[
              { value: "geist", label: "Geist" },
              { value: "mono", label: "Geist Mono" },
            ]}
            onChange={setFont}
          />
        </Section>
        <Section title="Export" defaultOpen={false}>
          <ReadoutRow
            label="Size"
            value="1024 × 1024"
            action={<IconButton label="Copy size" icon={<Copy size={14} />} />}
          />
        </Section>
      </Panel>
    </div>
  );
}
