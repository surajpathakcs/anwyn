// Checks the built package is what package.json promises: every piece is exported, every export exists, every component
// entry starts with the licence notice and "use client", every stylesheet is compiled (no Tailwind
// directives left), and no entry imports another entry (each piece stays standalone).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pieces } from "./pieces.mjs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const problems = [];
const entries = [];

for (const [subpath, target] of Object.entries(pkg.exports)) {
  if (subpath === "./package.json") continue;
  const files = typeof target === "string" ? [target] : [target.import, target.types];
  for (const file of files) if (!existsSync(file)) problems.push(`${subpath}: missing ${file}`);
  if (typeof target !== "string") entries.push(target.import);
}

for (const { name, css } of pieces) {
  const want = [`./${name}`, ...(css ? [`./${name}.css`] : [])];
  for (const subpath of want)
    if (!(subpath in pkg.exports)) problems.push(`package.json: "exports" is missing ${subpath}`);
}

const head = /^\/\*![^]*?\*\/\s*"use client";/;
for (const file of entries) {
  if (!existsSync(file)) continue;
  const js = readFileSync(file, "utf8");
  if (!head.test(js)) problems.push(`${file}: must start with the notice and then "use client"`);
  for (const other of entries) {
    const name = other.replace("./dist/", "");
    if (other !== file && js.includes(`"./${name}"`)) problems.push(`${file}: imports another entry (${name})`);
  }
}

for (const file of readdirSync("dist").filter((f) => f.endsWith(".css"))) {
  const css = readFileSync(join("dist", file), "utf8");
  if (/@variant|@custom-variant|@slot|@import/.test(css)) problems.push(`dist/${file}: uncompiled directive left`);
  if (!css.includes(".anwyn-")) problems.push(`dist/${file}: no .anwyn- rules`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`dist ok: ${entries.length} entries`);
