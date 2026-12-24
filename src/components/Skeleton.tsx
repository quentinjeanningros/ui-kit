import {
  type AnimationEvent,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useRef,
} from "react";
import { useOnScreen } from "../hooks/useOnScreen";
import { type SkeletonPhase, useSkeletonPhase } from "../hooks/useSkeletonPhase";
import { cx } from "../lib/cx";

const SWEEP = "uk-skeleton-sweep";

type PartProps = Omit<ComponentProps<"span">, "children">;

export interface SkeletonLineProps extends PartProps {
  /** Close to the width of the text it stands for: px, or any CSS width. */
  width?: number | string;
}

/** A bar for one line of text, as tall as a line at the font size around it. */
export function SkeletonLine({ width = "100%", className, style, ...rest }: SkeletonLineProps) {
  return (
    <span
      aria-hidden="true"
      className={cx("uk-skeleton__line", className)}
      style={{ width, ...style }}
      {...rest}
    />
  );
}

export interface SkeletonAvatarProps extends PartProps {
  /** Side in px. */
  size?: number;
}

/** A small rounded square for an avatar or an icon. */
export function SkeletonAvatar({ size = 22, className, style, ...rest }: SkeletonAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cx("uk-skeleton__avatar", className)}
      style={{ width: size, height: size, ...bandHeight(size), ...style }}
      {...rest}
    />
  );
}

export interface SkeletonBlockProps extends PartProps {
  /** In px. Without it, the block is as wide as its parent. */
  width?: number;
  /** In px. Without it, the block is 16:9. */
  height?: number;
}

/**
 * A picture or a page, at the exact size of what comes. In a narrower parent it shrinks and keeps
 * its shape, as an image does.
 */
export function SkeletonBlock({ width, height, className, style, ...rest }: SkeletonBlockProps) {
  const size: CSSProperties =
    width === undefined && height !== undefined
      ? { width: "100%", height }
      : {
          width: width ?? "100%",
          aspectRatio: width && height ? `${width} / ${height}` : "16 / 9",
        };
  return (
    <span
      aria-hidden="true"
      className={cx("uk-skeleton__block", className)}
      style={{ ...size, ...bandHeight(height), ...style }}
      {...rest}
    />
  );
}

export interface SkeletonProps extends Omit<ComponentProps<"div">, "ref"> {
  /** Set by `SkeletonGate`. Alone, a skeleton is always shown. */
  phase?: Exclude<SkeletonPhase, "done">;
}

/**
 * The parts of one loading region, in any layout, with one dithered band sweeping across them.
 * The band rests off screen and in a hidden page. `SkeletonGate` brings its own.
 */
export function Skeleton({ phase = "shown", className, onAnimationStart, ...rest }: SkeletonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      inert
      className={cx("uk-skeleton", className)}
      data-state={phase}
      data-sweep={(onScreen && phase !== "waiting") || undefined}
      onAnimationStart={(event) => {
        joinSweep(event);
        onAnimationStart?.(event);
      }}
      {...rest}
    />
  );
}

export interface SkeletonGateProps extends Omit<ComponentProps<"div">, "children"> {
  loading: boolean;
  /** Skeleton parts, laid out like the content. */
  skeleton: ReactNode;
  /** What happened and how to try again: takes the place of the skeleton and the content. */
  error?: ReactNode;
  /** The content, rendered only once loaded. */
  children?: ReactNode;
}

/**
 * Shows a skeleton while content loads: only after 200 ms, then for at least 300 ms, with a 120 ms
 * fade to the content. From the start the skeleton holds its room, so nothing around it moves.
 */
export function SkeletonGate({
  loading,
  skeleton,
  error,
  className,
  children,
  ...rest
}: SkeletonGateProps) {
  const failed = Boolean(error);
  const phase = useSkeletonPhase(loading && !failed);
  const settled = phase === "leaving" || phase === "done";
  return (
    <div className={cx("uk-skeleton-gate", className)} aria-busy={!settled} {...rest}>
      {settled && (
        <div
          key="content"
          className="uk-skeleton-gate__content"
          data-entering={phase === "leaving" || undefined}
        >
          {failed ? error : children}
        </div>
      )}
      {phase !== "done" && (
        <Skeleton key="skeleton" phase={phase}>
          {skeleton}
        </Skeleton>
      )}
    </div>
  );
}

function bandHeight(height: number | undefined): CSSProperties {
  return height ? ({ "--uk-skeleton-height": `${height}px` } as CSSProperties) : {};
}

/**
 * Parts that mount later join the sweep under way: every band runs on the page's own clock. The
 * first band to start sets the whole region at once, as each change of a start time costs a style
 * pass at the next read.
 */
function joinSweep(event: AnimationEvent<HTMLElement>) {
  if (event.animationName !== SWEEP || !(event.target instanceof Element)) return;
  if (sweepsOf(event.target).every((sweep) => sweep.startTime === 0)) return;
  for (const sweep of sweepsOf(event.currentTarget)) sweep.startTime = 0;
}

function sweepsOf(element: Element): CSSAnimation[] {
  return element
    .getAnimations({ subtree: true })
    .filter((animation) => animation instanceof CSSAnimation)
    .filter((animation) => animation.animationName === SWEEP);
}
