import { useState } from "react";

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
export function useTypedText<T>({ read, unreadable, refuse, onCommit }: TypedTextOptions<T>) {
  const [draft, setDraft] = useState<string | null>(null);
  const [refused, setRefused] = useState<string>();
  const typed = draft === null ? undefined : read(draft);
  const usable = typed !== undefined && refuse(typed) === undefined ? typed : undefined;

  const forget = () => {
    setDraft(null);
    setRefused(undefined);
  };

  /** Takes the typed text; gives the reason when it cannot. */
  const commit = (): string | undefined => {
    if (draft === null) return undefined;
    if (draft.trim() === "") onCommit(null);
    else if (typed === undefined) return unreadable;
    else if (usable === undefined) return refuse(typed);
    else onCommit(usable);
    forget();
    return undefined;
  };

  return {
    /** The text being typed, null when none is. */
    draft,
    /** What it means so far, when it can be taken. */
    usable,
    /** Why the confirmed text was not taken. */
    refused,
    type: (text: string) => {
      setDraft(text);
      setRefused(undefined);
    },
    forget,
    /** For Enter: whether the text was taken. One that is not stays, with its reason. */
    confirm: (): boolean => {
      const reason = commit();
      setRefused(reason);
      return reason === undefined;
    },
    /** For leaving the field: text that cannot be taken is dropped. */
    leave: () => {
      commit();
      forget();
    },
  };
}

export type TypedText = Omit<ReturnType<typeof useTypedText>, "usable">;
