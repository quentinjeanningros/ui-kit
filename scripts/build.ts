/**
 * Builds dist/: index.js (ESM), the .d.ts files, styles.css (compiled with Tailwind), the opt-in
 * page.css and theme.css (the tokens and their @theme map, for apps that run Tailwind).
 * With --check, builds into a temporary folder instead and fails if it differs
 * from the committed dist/, so a git dependency always gets current code.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "vite";

const check = process.argv.includes("--check");
const outDir = check ? mkdtempSync(join(tmpdir(), "ui-kit-dist-")) : "dist";

await build({ logLevel: "warn", build: { outDir, emptyOutDir: true } });

const tsc = spawnSync("node_modules/.bin/tsc", ["-p", "tsconfig.build.json", "--outDir", outDir], {
  stdio: "inherit",
});
if (tsc.status !== 0) process.exit(tsc.status ?? 1);

writeFileSync(join(outDir, "styles.css"), await compileStyles("src/styles.css"));
writeFileSync(join(outDir, "page.css"), inlineImports("src/styles/page.css"));
writeFileSync(join(outDir, "theme.css"), readFileSync("src/styles/theme.css"));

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
 * Compiles the stylesheet with Tailwind: the kit's CSS plus the `uk:` utilities found in the
 * components. Package imports (the Fontsource fonts) are kept as @import at the top for the app's
 * bundler to resolve, so the font files are served separately. Fails if Tailwind would add
 * anything that reaches beyond the kit's elements: layers, @property, its --tw-* variables,
 * keyframes not named `uk-…`, or a class that is neither a `uk-` class nor a `uk:` utility (an
 * unprefixed `.hidden` would restyle the app's markup).
 */
async function compileStyles(file: string): Promise<string> {
  const source = readFileSync(file, "utf8");
  const packageImports = source.match(/@import "@fontsource[^"]*";\n/g) ?? [];
  const kit = packageImports.reduce((css, line) => css.replace(line, ""), source);
  const compiler = await compile(kit, { base: resolve(dirname(file)), onDependency: () => {} });
  const css = compiler.build(new Scanner({ sources: compiler.sources }).scan());
  const leak =
    css.match(/@layer|@property|--tw-|@keyframes\s+(?!uk-)[\w-]+/)?.[0] ?? foreignClass(css);
  if (leak) throw new Error(`styles.css must stay plain kit CSS, found ${leak}`);
  return packageImports.join("") + css;
}

function foreignClass(css: string): string | undefined {
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+(?=\{)/g) ?? [];
  const classes = selectors.flatMap(
    (selector) => selector.match(/\.-?[_a-zA-Z](?:[\w-]|\\.)*/g) ?? [],
  );
  return classes.find((name) => !/^\.uk(-|\\:)/.test(name));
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
