import type { Ref, RefCallback } from "react";
/** Joins two refs into one callback ref. */
export declare function mergeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T>;
/** Joins element ids for an aria-describedby, skipping empty ones. */
export declare function joinIds(...ids: Array<string | undefined>): string | undefined;
