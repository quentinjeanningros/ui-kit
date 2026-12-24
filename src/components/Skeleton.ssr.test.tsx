// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { SkeletonGate, SkeletonLine } from "./Skeleton";

test("the gate renders on a server: busy with a hidden skeleton, or its content", () => {
  const gate = (loading: boolean) =>
    renderToString(
      <SkeletonGate loading={loading} skeleton={<SkeletonLine />}>
        Content
      </SkeletonGate>,
    );
  expect(gate(true)).toContain('data-state="waiting"');
  expect(gate(true)).not.toContain("Content");
  expect(gate(false)).toContain("Content");
  expect(gate(false)).not.toContain("uk-skeleton__line");
});
