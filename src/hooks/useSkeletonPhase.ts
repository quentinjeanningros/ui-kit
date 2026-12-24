import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../lib/reducedMotion";

/** How long a load runs, in ms, before its skeleton shows. */
export const SKELETON_DELAY = 200;
/** How long, in ms, a skeleton stays once shown. */
export const SKELETON_MIN = 300;
/** The fade from the skeleton to the content, in ms (`--duration-fast`). */
export const SKELETON_FADE = 120;

/**
 * `waiting`: loading, nothing to see yet. `shown`: the skeleton. `leaving`: the skeleton fades out
 * over the content. `done`: the content alone.
 */
export type SkeletonPhase = "waiting" | "shown" | "leaving" | "done";

export function useSkeletonPhase(loading: boolean): SkeletonPhase {
  const [phase, setPhase] = useState<SkeletonPhase>(loading ? "waiting" : "done");
  const shownAt = useRef(0);

  if (loading && (phase === "leaving" || phase === "done")) setPhase("waiting");
  if (!loading && phase === "waiting") setPhase("done");

  useEffect(() => {
    if (phase === "shown") shownAt.current = performance.now();
  }, [phase]);

  useEffect(() => {
    const after = (ms: number, next: () => SkeletonPhase) => {
      const timer = setTimeout(() => setPhase(next()), ms);
      return () => clearTimeout(timer);
    };
    if (phase === "waiting") return after(SKELETON_DELAY, () => "shown");
    if (phase === "leaving") return after(SKELETON_FADE, () => "done");
    if (phase === "shown" && !loading) {
      const left = shownAt.current + SKELETON_MIN - performance.now();
      return after(Math.max(0, left), () => (reducedMotion() ? "done" : "leaving"));
    }
  }, [phase, loading]);

  return phase;
}
