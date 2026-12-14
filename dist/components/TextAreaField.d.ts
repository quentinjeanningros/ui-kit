import type { Ref } from "react";
export interface TextAreaFieldProps {
    label: string;
    value: string;
    rows?: number;
    maxLength?: number;
    placeholder?: string;
    disabled?: boolean;
    ref?: Ref<HTMLTextAreaElement>;
    onChange: (value: string) => void;
}
/** Multi-line text with a small label above it. */
export declare function TextAreaField({ label, value, rows, maxLength, placeholder, disabled, ref, onChange, }: TextAreaFieldProps): import("react").JSX.Element;
