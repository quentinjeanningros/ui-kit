import { type ComponentProps, type ReactNode, type Ref } from "react";
import type { TypedText } from "../hooks/useTypedText";
export interface PickerRowProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "onBlur" | "children"> {
    icon: ReactNode;
    /** The value as text, "" when empty. */
    text: string;
    typed: TypedText;
    /** Digits in the mono font. */
    mono?: boolean;
    invalid: boolean;
    /** Whether its popover is open. Left out when it has none: it then shows no chevron. */
    open?: boolean;
    rowRef?: Ref<HTMLDivElement>;
    /** A click on the row, on its text or beside it. */
    onPress?: (onText: boolean) => void;
    /** After a change of the text by hand. */
    onType?: () => void;
    /** The popover. */
    children?: ReactNode;
}
/** The box of a date or time: an icon, the text to type in and, over a popover, a chevron. */
export declare function PickerRow({ icon, text, typed, mono, invalid, open, rowRef, onPress, onType, children, ref, disabled, ...input }: PickerRowProps): import("react").JSX.Element;
