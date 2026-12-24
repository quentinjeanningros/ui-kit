/** How long a load runs, in ms, before its skeleton shows. */
export declare const SKELETON_DELAY = 200;
/** How long, in ms, a skeleton stays once shown. */
export declare const SKELETON_MIN = 300;
/** The fade from the skeleton to the content, in ms (`--duration-fast`). */
export declare const SKELETON_FADE = 120;
/**
 * `waiting`: loading, nothing to see yet. `shown`: the skeleton. `leaving`: the skeleton fades out
 * over the content. `done`: the content alone.
 */
export type SkeletonPhase = "waiting" | "shown" | "leaving" | "done";
export declare function useSkeletonPhase(loading: boolean): SkeletonPhase;
