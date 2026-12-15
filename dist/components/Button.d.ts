import { type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import type { TooltipPlacement } from "../lib/placement";
interface TooltipButtonProps {
    ref?: Ref<HTMLButtonElement>;
    /** Keys shown in the tooltip after its label, e.g. "Ctrl D". */
    shortcut?: string;
    /** The tooltip's preferred side. Default "top". */
    tooltipPlacement?: TooltipPlacement;
}
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, TooltipButtonProps {
    variant?: "primary" | "secondary" | "ghost";
    /** Stretch to the container width. */
    block?: boolean;
    icon?: ReactNode;
    /** Shown in the kit's tooltip, not the browser's. */
    title?: string;
}
export declare function Button({ variant, block, icon, title, ref, shortcut, tooltipPlacement, "aria-describedby": describedBy, className, children, type, ...rest }: ButtonProps): import("react").JSX.Element;
export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">, TooltipButtonProps {
    /** Accessible name, also shown as a tooltip. */
    label: string;
    /** Tooltip text when it should differ from the label. */
    title?: string;
    icon: ReactNode;
    variant?: "secondary" | "ghost";
}
/** Square button with only an icon. Pass `aria-pressed` for a toggle. */
export declare function IconButton({ label, icon, variant, title, ref, shortcut, tooltipPlacement, "aria-describedby": describedBy, className, type, ...rest }: IconButtonProps): import("react").JSX.Element;
export {};
