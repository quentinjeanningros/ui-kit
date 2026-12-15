import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Copy, Info, Trash2 } from "lucide-react";
import { Button, IconButton, Tooltip } from "../../src";

/**
 * Every placement, shortcuts, a long label that wraps, and two buttons pinned to the window's
 * left corners to show the flip and the shift.
 */
export function TooltipDemo() {
  return (
    <div className="sc-tooltip-demo">
      <div className="sc-row">
        <IconButton label="Top" icon={<ArrowUp size={16} />} variant="secondary" />
        <IconButton
          label="Bottom"
          icon={<ArrowDown size={16} />}
          variant="secondary"
          tooltipPlacement="bottom"
        />
        <IconButton
          label="Left"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          tooltipPlacement="left"
        />
        <IconButton
          label="Right"
          icon={<ArrowRight size={16} />}
          variant="secondary"
          tooltipPlacement="right"
        />
      </div>
      <div className="sc-row">
        <IconButton label="Duplicate" shortcut="Ctrl D" icon={<Copy size={16} />} />
        <IconButton label="Delete" shortcut="Del" icon={<Trash2 size={16} />} />
        <Button title="Writes the board to a JSON file you can open later" shortcut="Ctrl S">
          Save board
        </Button>
        <Tooltip label="Any element that takes a ref can have one, through the Tooltip wrapper.">
          <button type="button" className="sc-plain">
            <Info size={14} /> Plain button
          </button>
        </Tooltip>
      </div>
      <IconButton
        className="sc-edge sc-edge--top"
        label="Edge case: asks for the top in the window's corner, so it flips below and shifts inside"
        icon={<ArrowUp size={16} />}
        variant="secondary"
      />
      <IconButton
        className="sc-edge sc-edge--bottom"
        label="Edge case: asks for the left, flips right"
        icon={<ArrowLeft size={16} />}
        variant="secondary"
        tooltipPlacement="left"
      />
    </div>
  );
}
