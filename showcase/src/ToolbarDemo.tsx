import {
  Circle,
  Download,
  FilePlus2,
  FolderOpen,
  Hand,
  Menu as MenuIcon,
  MousePointer2,
  Shapes,
  Square,
  Type,
} from "lucide-react";
import { useState } from "react";
import {
  IconButton,
  Menu,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  Popover,
  Toolbar,
  ToolbarDivider,
} from "../../src";

const TOOLS = [
  { id: "select", label: "Select", key: "V", icon: MousePointer2 },
  { id: "hand", label: "Hand", key: "H", icon: Hand },
  { id: "rect", label: "Rectangle", key: "R", icon: Square },
  { id: "ellipse", label: "Ellipse", key: "O", icon: Circle },
  { id: "text", label: "Text", key: "T", icon: Type },
] as const;

const ZOOMS = [0.25, 0.5, 1, 2, 4];

/** The editor primitives: a menu button, a toolbar with toggles and an upward popover. */
export function ToolbarDemo() {
  const [tool, setTool] = useState<string>("select");
  const [zoom, setZoom] = useState(1);
  const [log, setLog] = useState("Pick something.");

  return (
    <div className="sc-toolbar-demo">
      <Popover
        kind="menu"
        title="Board"
        trigger={(props) => <IconButton {...props} label="Menu" icon={<MenuIcon size={16} />} />}
      >
        <Menu label="Board">
          <MenuItem icon={<FilePlus2 size={14} />} onSelect={() => setLog("New board")}>
            New board
          </MenuItem>
          <MenuItem
            icon={<FolderOpen size={14} />}
            hint="or drop it"
            onSelect={() => setLog("Open")}
          >
            Open JSON…
          </MenuItem>
          <MenuItem icon={<Download size={14} />} hint="Ctrl S" onSelect={() => setLog("Save")}>
            Save JSON
          </MenuItem>
          <MenuSeparator />
          <MenuLabel>Recent boards</MenuLabel>
          <MenuItem current onSelect={() => setLog("Current board")}>
            Spring decals
          </MenuItem>
          <MenuItem disabled onSelect={() => {}}>
            Archived board
          </MenuItem>
        </Menu>
      </Popover>

      <p className="sc-muted sc-log" aria-live="polite">
        {log}
      </p>

      <Toolbar label="Tools" className="sc-toolbar">
        {TOOLS.map(({ id, label, key, icon: Icon }) => (
          <IconButton
            key={id}
            label={label}
            shortcut={key}
            icon={<Icon size={16} />}
            aria-pressed={tool === id}
            onClick={() => setTool(id)}
          />
        ))}
        <ToolbarDivider />
        <IconButton label="Insert icon (disabled: no frame)" icon={<Shapes size={16} />} disabled />
        <ToolbarDivider />
        <Popover
          kind="menu"
          title="Zoom"
          placement="top"
          width={200}
          trigger={(props) => (
            <IconButton
              {...props}
              label="Zoom"
              className="uk-toolbar__wide"
              icon={<span>{Math.round(zoom * 100)}%</span>}
            />
          )}
        >
          <Menu label="Zoom">
            {ZOOMS.map((level) => (
              <MenuItem
                key={level}
                current={level === zoom}
                hint={level === 1 ? "Ctrl 0" : undefined}
                onSelect={() => setZoom(level)}
              >
                Zoom to {level * 100} %
              </MenuItem>
            ))}
          </Menu>
        </Popover>
      </Toolbar>
    </div>
  );
}
