// The one list of pieces. A piece is a folder in src/ with an index.tsx or index.ts, so adding a
// folder adds the piece: the build, the docs and the export check all read this.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../src/", import.meta.url));

/**
 * @typedef {object} Piece
 * @property {string} name The folder and import name, such as "holo-card".
 * @property {string} entry Its entry file, relative to the package root.
 * @property {string | null} css Its stylesheet, relative to the package root, or null if it has none.
 */

/**
 * The pieces that aren't in styles.css, so that a site that never uses them doesn't carry them: AI and code, photographs
 * and film, effects for a page, the text editor, and showpieces. Each is used with its own stylesheet beside it.
 */
export const extras = new Set(
  [
    "chat markdown trace sources code terminal",
    "gallery carousel glass-carousel lightbox compare video embed panels peek frames scene develop",
    "bento marquee stack approach sideways backdrop headline words lit-text edge links page-transition reading-line",
    "editor",
    "globe liquid sundial holo-card letter pond dust anatomy",
  ].flatMap((line) => line.split(" ")),
);

/** @type {Piece[]} */
export const pieces = readdirSync(src, { withFileTypes: true })
  .filter((dir) => dir.isDirectory())
  .flatMap(({ name }) => {
    const entry = ["index.ts", "index.tsx"].find((file) => existsSync(join(src, name, file)));
    if (!entry) return []; // src/internal: shared helpers, not a piece
    const css = existsSync(join(src, name, `${name}.css`)) ? `src/${name}/${name}.css` : null;
    return [{ name, entry: `src/${name}/${entry}`, css }];
  });
