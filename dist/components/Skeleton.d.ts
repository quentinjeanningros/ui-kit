import { type ComponentProps, type ReactNode } from "react";
import { type SkeletonPhase } from "../hooks/useSkeletonPhase";
type PartProps = Omit<ComponentProps<"span">, "children">;
export interface SkeletonLineProps extends PartProps {
    /** Close to the width of the text it stands for: px, or any CSS width. */
    width?: number | string;
}
/** A bar for one line of text, as tall as a line at the font size around it. */
export declare function SkeletonLine({ width, className, style, ...rest }: SkeletonLineProps): import("react").JSX.Element;
export interface SkeletonAvatarProps extends PartProps {
    /** Side in px. */
    size?: number;
}
/** A small rounded square for an avatar or an icon. */
export declare function SkeletonAvatar({ size, className, style, ...rest }: SkeletonAvatarProps): import("react").JSX.Element;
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
export declare function SkeletonBlock({ width, height, className, style, ...rest }: SkeletonBlockProps): import("react").JSX.Element;
export interface SkeletonProps extends Omit<ComponentProps<"div">, "ref"> {
    /** Set by `SkeletonGate`. Alone, a skeleton is always shown. */
    phase?: Exclude<SkeletonPhase, "done">;
}
/**
 * The parts of one loading region, in any layout, with one dithered band sweeping across them.
 * The band rests off screen and in a hidden page. `SkeletonGate` brings its own.
 */
export declare function Skeleton({ phase, className, onAnimationStart, ...rest }: SkeletonProps): import("react").JSX.Element;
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
export declare function SkeletonGate({ loading, skeleton, error, className, children, ...rest }: SkeletonGateProps): import("react").JSX.Element;
export {};
