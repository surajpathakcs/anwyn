// Compiles each component's stylesheet to dist/<component>.css with Tailwind.
// No preflight: Anwyn never resets the styles of the page it's used in. Every
// class and keyframe is prefixed anwyn-, so nothing clashes with the page's own.
import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { pieces } from "./pieces.mjs";

// The CLI's package doesn't export its entry, so find it by walking up to the
// node_modules it's installed in (in a workspace, that's the repo root's).
function tailwind() {
  for (let dir = process.cwd(); ; dir = dirname(dir)) {
    const pkg = join(dir, "node_modules", "@tailwindcss", "cli", "package.json");
    if (existsSync(pkg)) {
      const { bin } = JSON.parse(readFileSync(pkg, "utf8"));
      return join(dirname(pkg), typeof bin === "string" ? bin : Object.values(bin)[0]);
    }
    if (dirname(dir) === dir) throw new Error("Couldn't find @tailwindcss/cli. Run npm install first.");
  }
}

const cli = tailwind();

const run = promisify(execFile);
const waiting = pieces.filter(({ css }) => css);

/** Takes the next stylesheet until there are none. */
async function work() {
  for (let piece = waiting.shift(); piece; piece = waiting.shift()) {
    await run(process.execPath, [cli, "-i", piece.css, "-o", join("dist", `${piece.name}.css`), "--minify"]);
  }
}

// Half the processors, to leave room for whatever else is running.
await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, work));

// And all of them in one, for an app that uses many: import "anwyn/styles.css".
const sheets = pieces.filter(({ css }) => css).map(({ name }) => readFileSync(join("dist", `${name}.css`), "utf8"));
writeFileSync(join("dist", "styles.css"), sheets.join("\n"));
