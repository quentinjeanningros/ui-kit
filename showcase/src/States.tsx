import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import {
  Button,
  Checkbox,
  ColorField,
  DateField,
  DateTimeField,
  DateTimePicker,
  IconButton,
  Menu,
  MenuItem,
  NumberField,
  ReadoutRow,
  ScrubNumber,
  SegmentedControl,
  SelectField,
  SliderField,
  Switch,
  TextField,
  TimeField,
} from "../../src";

type State = "rest" | "hover" | "active" | "focus" | "disabled";
const STATES: readonly State[] = ["rest", "hover", "active", "focus", "disabled"];

const noop = () => {};

interface Control {
  name: string;
  render: (disabled: boolean) => ReactNode;
  /** The focus column shows the typing ring instead of the outline. */
  types?: boolean;
}

const CONTROLS: readonly Control[] = [
  {
    name: "Button primary",
    render: (disabled) => (
      <Button variant="primary" disabled={disabled}>
        Export
      </Button>
    ),
  },
  {
    name: "Button secondary",
    render: (disabled) => (
      <Button icon={<Plus size={14} />} disabled={disabled}>
        Add layer
      </Button>
    ),
  },
  {
    name: "Button ghost",
    render: (disabled) => (
      <Button variant="ghost" disabled={disabled}>
        Cancel
      </Button>
    ),
  },
  {
    name: "IconButton",
    render: (disabled) => <IconButton label="Add" icon={<Plus size={16} />} disabled={disabled} />,
  },
  {
    name: "SliderField",
    render: (disabled) => (
      <SliderField
        label="Opacity"
        value={64}
        min={0}
        max={100}
        unit="%"
        disabled={disabled}
        onChange={noop}
      />
    ),
  },
  {
    name: "NumberField",
    render: (disabled) => (
      <NumberField
        label="W"
        ariaLabel="Width"
        unit="px"
        value={1024}
        min={1}
        max={8192}
        disabled={disabled}
        onChange={noop}
      />
    ),
  },
  {
    name: "TextField",
    types: true,
    render: (disabled) => (
      <TextField label="Name" value="Hero decal" disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "SelectField",
    render: (disabled) => (
      <SelectField
        label="Blend"
        value="normal"
        options={[
          { value: "normal", label: "Normal" },
          { value: "multiply", label: "Multiply" },
        ]}
        disabled={disabled}
        onChange={noop}
      />
    ),
  },
  {
    name: "ColorField",
    render: (disabled) => (
      <ColorField label="Fill" value="#2f6fe4" disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "DateField",
    render: (disabled) => (
      <DateField label="Date" value="2026-12-24" disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "TimeField",
    render: (disabled) => (
      <TimeField label="Time" value="08:00" disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "DateTimeField",
    render: (disabled) => (
      <DateTimeField
        label="Date and time"
        value={new Date(2026, 11, 24, 8)}
        disabled={disabled}
        onChange={noop}
      />
    ),
  },
  {
    name: "DateTimePicker",
    render: (disabled) => (
      <div className="sc-states__wide">
        <DateTimePicker
          label="Date and time, inline"
          value={new Date(2026, 11, 24, 8)}
          disabled={disabled}
          onChange={noop}
        />
      </div>
    ),
  },
  {
    name: "SegmentedControl",
    render: (disabled) => (
      <SegmentedControl
        label="Align"
        value="center"
        options={[
          { value: "start", label: "Start" },
          { value: "center", label: "Mid" },
          { value: "end", label: "End" },
        ]}
        disabled={disabled}
        onChange={noop}
      />
    ),
  },
  {
    name: "Switch off",
    render: (disabled) => (
      <Switch label="Snap to grid" checked={false} disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "Switch on",
    render: (disabled) => (
      <Switch label="Hide image boxes" checked disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "Checkbox off",
    render: (disabled) => (
      <Checkbox label="Star" checked={false} disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "Checkbox on",
    render: (disabled) => <Checkbox label="Read" checked disabled={disabled} onChange={noop} />,
  },
  {
    name: "Checkbox partly on",
    render: (disabled) => (
      <Checkbox label="All" checked={false} indeterminate disabled={disabled} onChange={noop} />
    ),
  },
  {
    name: "MenuItem current",
    render: (disabled) => (
      <Menu label="Zoom">
        <MenuItem current disabled={disabled} onSelect={noop}>
          Zoom to 100 %
        </MenuItem>
      </Menu>
    ),
  },
  {
    name: "ReadoutRow",
    render: () => <ReadoutRow label="Layers" value={80} />,
  },
  {
    name: "ScrubNumber",
    render: (disabled) => (
      <ScrubNumber
        label="Layer opacity"
        value={80}
        min={0}
        max={100}
        unit="%"
        disabled={disabled}
        onChange={noop}
      />
    ),
  },
];

/**
 * Every control in each state. Hover, active and focus are forced with
 * showcase-only classes (showcase.css) that mirror the kit's real rules.
 * ReadoutRow is the read-only contrast: it looks the same in every column.
 */
export function States() {
  return (
    <table className="sc-states">
      <thead>
        <tr>
          <th scope="col">Control</th>
          {STATES.map((state) => (
            <th key={state} scope="col">
              {state}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {CONTROLS.map((control) => (
          <tr key={control.name}>
            <th scope="row">
              <code>{control.name}</code>
            </th>
            {STATES.map((state) => (
              <td
                key={state}
                className={`sc-force-${state === "focus" && control.types ? "edit" : state}`}
              >
                {control.render(state === "disabled")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
