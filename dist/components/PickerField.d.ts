import { type ReactNode } from "react";
export interface PickerFieldProps<T> {
    /** Accessible name; the field shows none, as its icon says what it holds. */
    label: string;
    icon: ReactNode;
    /** The value as text, "" when empty. */
    text: string;
    placeholder: string;
    /** Digits in the mono font. */
    mono?: boolean;
    disabled: boolean;
    /** Message below the field, which turns red. */
    error: string | undefined;
    /** Accessible name of the popover. */
    panelLabel: string;
    read: (typed: string) => T | undefined;
    /** Shown for typed text that `read` does not understand. */
    unreadable: string;
    /** Why a typed value cannot be taken, if so. */
    refuse: (value: T) => string | undefined;
    /** The value typed and confirmed, null when the text is emptied. */
    onCommit: (value: T | null) => void;
    /**
     * The popover. `typed` is what the text being typed means so far; `take` sets a picked value,
     * in place of any typed text.
     */
    children: (typed: T | undefined, take: (value: T) => void, close: () => void) => ReactNode;
}
/**
 * The field shared by the date and time fields: typed by hand, with a popover to pick from. The
 * focus stays in the text while the pointer uses the popover; Down moves it in, Escape closes.
 */
export declare function PickerField<T>({ label, icon, text, placeholder, mono, disabled, error, panelLabel, read, unreadable, refuse, onCommit, children, }: PickerFieldProps<T>): import("react").JSX.Element;
