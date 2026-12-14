export interface TextFieldProps {
    label: string;
    value: string;
    placeholder?: string;
    maxLength?: number;
    disabled?: boolean;
    onChange: (value: string) => void;
}
/** Single-line text row: label on the left, the text typed on the right. */
export declare function TextField({ label, value, placeholder, maxLength, disabled, onChange, }: TextFieldProps): import("react").JSX.Element;
