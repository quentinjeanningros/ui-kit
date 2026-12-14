/**
 * Builds dist/: index.js (ESM), the .d.ts files, styles.css and the opt-in page.css.
 * With --check, builds into a temporary folder instead and fails if it differs
 * from the committed dist/, so a git dependency always gets current code.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { build } from "vite";

const check = process.argv.includes("--check");
const outDir = check ? mkdtempSync(join(tmpdir(), "ui-kit-dist-")) : "dist";

await build({ logLevel: "warn", build: { outDir, emptyOutDir: true } });

const tsc = spawnSync("node_modules/.bin/tsc", ["-p", "tsconfig.build.json", "--outDir", outDir], {
  stdio: "inherit",
});
if (tsc.status !== 0) process.exit(tsc.status ?? 1);

writeFileSync(join(outDir, "styles.css"), inlineImports("src/styles.css"));
writeFileSync(join(outDir, "page.css"), inlineImports("src/styles/page.css"));

if (check) {
  const stale = compare(outDir, "dist");
  rmSync(outDir, { recursive: true, force: true });
  if (stale.length > 0) {
    console.error(`dist/ is out of date (${stale.join(", ")}). Run \`bun run build\` and commit.`);
    process.exit(1);
  }
  console.log("dist/ is up to date.");
}

/**
 * Inlines the kit's own relative @imports (tokens, base, components) into one
 * file. Package imports (the Fontsource fonts) stay as @import for the app's
 * bundler to resolve, so the font files are served separately.
 */
function inlineImports(file: string): string {
  return readFileSync(file, "utf8").replace(/@import "(\.[^"]+)";\n/g, (_, path: string) =>
    inlineImports(join(dirname(file), path)),
  );
}

function files(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .sort();
}

function compare(fresh: string, committed: string): string[] {
  let committedFiles: string[];
  try {
    committedFiles = files(committed);
  } catch {
    return ["missing"];
  }
  const freshFiles = files(fresh);
  const all = [...new Set([...freshFiles, ...committedFiles])];
  return all.filter((file) => {
    if (!freshFiles.includes(file) || !committedFiles.includes(file)) return true;
    return !readFileSync(join(fresh, file)).equals(readFileSync(join(committed, file)));
  });
}
