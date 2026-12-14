import type { ButtonHTMLAttributes, ReactNode } from "react";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "primary" | "secondary" | "ghost";
    /** Stretch to the container width. */
    block?: boolean;
    icon?: ReactNode;
}
export declare function Button({ variant, block, icon, className, children, type, ...rest }: ButtonProps): import("react").JSX.Element;
export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
    /** Accessible name, also shown as a tooltip. */
    label: string;
    icon: ReactNode;
    variant?: "secondary" | "ghost";
}
/** Square button with only an icon. Pass `aria-pressed` for a toggle. */
export declare function IconButton({ label, icon, variant, className, type, ...rest }: IconButtonProps): import("react").JSX.Element;
