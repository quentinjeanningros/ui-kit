// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { Checkbox } from "./Checkbox";

test("a partly on box renders on a server as it will in the browser", () => {
  const html = renderToString(<Checkbox label="All" checked indeterminate onChange={() => {}} />);
  expect(html).toContain("data-mixed");
  expect(html).toContain('aria-checked="mixed"');
  expect(html).not.toContain('checked=""');
});
