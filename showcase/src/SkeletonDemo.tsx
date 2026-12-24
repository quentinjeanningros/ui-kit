import { type ReactNode, useEffect, useState } from "react";
import {
  Button,
  Panel,
  Skeleton,
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonGate,
  SkeletonLine,
} from "../../src";

const LOADS = [
  { label: "Fast, 120 ms", ms: 120 },
  { label: "Just late, 220 ms", ms: 220 },
  { label: "Slow, 2.5 s", ms: 2500 },
  { label: "Failure, 1 s", ms: 1000, fails: true },
];
const SUBJECTS = ["Type specimen", "Poster, final version", "Sounds good, see you Friday"];
const WIDTHS = [84, 130, 172];

type Load = (typeof LOADS)[number];

function Row({ children }: { children: ReactNode }) {
  return <div className="sc-mail-row">{children}</div>;
}

function useLoad() {
  const [load, setLoad] = useState<Load>();
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loaded");
  useEffect(() => {
    if (!load) return;
    setState("loading");
    const timer = setTimeout(() => setState(load.fails ? "failed" : "loaded"), load.ms);
    return () => clearTimeout(timer);
  }, [load]);
  return { state, start: (next: Load) => setLoad({ ...next }) };
}

/** The parts of the Paper board, in rows and lines of text, then the gate with loads to try. */
export function SkeletonDemo() {
  const { state, start } = useLoad();
  return (
    <div className="sc-grid">
      <Panel className="sc-card sc-skeleton">
        <h3 className="sc-subtitle">Parts</h3>
        <Skeleton className="sc-skeleton">
          <div>
            <SkeletonLine width={160} />
            <SkeletonLine width={110} />
          </div>
          <SkeletonAvatar />
          <SkeletonBlock width={160} height={90} />
          <SkeletonBlock />
        </Skeleton>
      </Panel>
      <Panel className="sc-card sc-skeleton">
        <h3 className="sc-subtitle">SkeletonGate</h3>
        <div className="sc-row">
          {LOADS.map((load) => (
            <Button key={load.label} onClick={() => start(load)}>
              {load.label}
            </Button>
          ))}
        </div>
        <SkeletonGate
          loading={state === "loading"}
          error={
            state === "failed" && (
              <div className="sc-row" role="alert">
                The mail did not come.
                <Button onClick={() => start({ label: "Again", ms: 1500 })}>Try again</Button>
              </div>
            )
          }
          skeleton={WIDTHS.map((width) => (
            <Row key={width}>
              <SkeletonAvatar />
              <SkeletonLine width={width} />
              <SkeletonLine width={30} />
            </Row>
          ))}
        >
          {SUBJECTS.map((subject) => (
            <Row key={subject}>
              <span className="sc-mail-avatar" />
              <span>{subject}</span>
              <span className="sc-muted">09:14</span>
            </Row>
          ))}
        </SkeletonGate>
        <p className="sc-muted">The text below never moves while loading.</p>
      </Panel>
    </div>
  );
}
