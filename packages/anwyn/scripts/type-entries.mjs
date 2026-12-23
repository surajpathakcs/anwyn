// Entries for building the type declarations, one per piece and all in one folder (git-ignored).
//
// The declaration bundler loads TypeScript's libraries afresh for every folder its entries are in. With
// an entry in each piece's own folder that took over 2 GB and grew with every piece, until CI ran out.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { pieces } from "./pieces.mjs";

const folder = fileURLToPath(new URL("../.types/", import.meta.url));

/** Writes them, and returns them by name for `dts.entry`. */
export function writeTypeEntries() {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder);
  for (const { name, entry } of pieces) {
    const from = `from "../${entry.replace(/\.tsx?$/, "")}";\n`;
    // `export *` leaves a default export out.
    const hasDefault = /\bdefault\b/.test(readFileSync(new URL(`../${entry}`, import.meta.url), "utf8"));
    writeFileSync(`${folder}${name}.ts`, `export * ${from}${hasDefault ? `export { default } ${from}` : ""}`);
  }
  return Object.fromEntries(pieces.map(({ name }) => [name, `.types/${name}.ts`]));
}
