import { type HTMLAttributes, type ReactNode } from "react";
export interface SectionProps {
    title: string;
    defaultOpen?: boolean;
    children: ReactNode;
}
/** Collapsible group of rows with a small uppercase title. */
export declare function Section({ title, defaultOpen, children }: SectionProps): import("react").JSX.Element;
/** Lays fields out two per line, e.g. X / Y and W / H. */
export declare function FieldGrid({ className, ...rest }: HTMLAttributes<HTMLDivElement>): import("react").JSX.Element;
