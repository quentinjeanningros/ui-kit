export interface TypedTextOptions<T> {
    read: (typed: string) => T | undefined;
    /** Shown for typed text that `read` does not understand. */
    unreadable: string;
    /** Why a typed value cannot be taken, if so. */
    refuse: (value: T) => string | undefined;
    /** The value typed and confirmed, null when the text is emptied. */
    onCommit: (value: T | null) => void;
}
/** Text typed over a value: kept apart until Enter or leaving the field confirms it. */
export declare function useTypedText<T>({ read, unreadable, refuse, onCommit }: TypedTextOptions<T>): {
    /** The text being typed, null when none is. */
    draft: string | null;
    /** What it means so far, when it can be taken. */
    usable: (T & ({} | null)) | undefined;
    /** Why the confirmed text was not taken. */
    refused: string | undefined;
    type: (text: string) => void;
    forget: () => void;
    /** For Enter: whether the text was taken. One that is not stays, with its reason. */
    confirm: () => boolean;
    /** For leaving the field: text that cannot be taken is dropped. */
    leave: () => void;
};
export type TypedText = Omit<ReturnType<typeof useTypedText>, "usable">;
