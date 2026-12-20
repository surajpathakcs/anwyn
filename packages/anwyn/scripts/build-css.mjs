// Compiles each component's stylesheet to dist/<component>.css with Tailwind.
// No preflight: Anwyn never resets the styles of the page it's used in. Every
// class and keyframe is prefixed anwyn-, so nothing clashes with the page's own.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";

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

for (const name of readdirSync("src")) {
  const input = join("src", name, `${name}.css`);
  if (!existsSync(input)) continue;
  execFileSync(process.execPath, [cli, "-i", input, "-o", join("dist", `${name}.css`), "--minify"], {
    stdio: "inherit",
  });
}
