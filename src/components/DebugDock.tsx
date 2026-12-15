import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cx } from "../lib/cx";
import { IconButton } from "./Button";

export interface DebugDockProps {
  /** Shown in the header and used as the landmark's name. */
  title?: string;
  side?: "left" | "right";
  /** Uncontrolled start state. Default: collapsed when the window is narrower than 600px. */
  defaultCollapsed?: boolean;
  /** Controlled state; pair with `onCollapsedChange`. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
  /** Kit fields, sections, readouts… */
  children: ReactNode;
}

const NARROW_WINDOW_PX = 600;

const isNarrowWindow = () => window.innerWidth < NARROW_WINDOW_PX;

/**
 * Debug panel docked to a side of the window. The page shrinks beside it
 * (never under it); collapsed, it leaves a thin rail with the expand button.
 * Render one per side.
 */
export function DebugDock({
  title = "Debug",
  side = "right",
  defaultCollapsed,
  collapsed: controlled,
  onCollapsedChange,
  className,
  children,
}: DebugDockProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultCollapsed ?? false);
  const collapsed = controlled ?? uncontrolled;
  const bodyId = useId();
  const startState = useRef(defaultCollapsed);

  useLayoutEffect(() => {
    if (startState.current === undefined && isNarrowWindow()) setUncontrolled(true);
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const attribute = `data-dock-${side}`;
    root.setAttribute(attribute, collapsed ? "collapsed" : "open");
    return () => root.removeAttribute(attribute);
  }, [side, collapsed]);

  /*
   * The page margin only animates once the first inset has been painted, two
   * frames after mount, so an app measuring its layout on load gets the final
   * width rather than a frame of the transition.
   */
  useEffect(() => {
    const root = document.documentElement;
    const attribute = `data-dock-${side}-motion`;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => root.setAttribute(attribute, ""));
    });
    return () => {
      cancelAnimationFrame(frame);
      root.removeAttribute(attribute);
    };
  }, [side]);

  const toggle = () => {
    setUncontrolled(!collapsed);
    onCollapsedChange?.(!collapsed);
  };
  const towardEdge = side === "right" ? PanelRightClose : PanelLeftClose;
  const awayFromEdge = side === "right" ? PanelRightOpen : PanelLeftOpen;
  const Icon = collapsed ? awayFromEdge : towardEdge;

  return (
    <aside
      className={cx("uk-dock", `uk-dock--${side}`, className)}
      aria-label={title}
      data-collapsed={collapsed || undefined}
    >
      <div className="uk-dock__header">
        <h2 className="uk-dock__title">{title}</h2>
        <IconButton
          label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
          icon={<Icon size={16} />}
          tooltipPlacement={side === "right" ? "left" : "right"}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          onClick={toggle}
        />
      </div>
      {collapsed && (
        <span className="uk-dock__rail-title" aria-hidden>
          {title}
        </span>
      )}
      <div id={bodyId} className="uk-dock__body" hidden={collapsed}>
        {children}
      </div>
    </aside>
  );
}
