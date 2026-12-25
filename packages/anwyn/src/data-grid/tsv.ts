// Cells as text on the clipboard, the way Excel, Sheets and Numbers write them. Pure.

const NEEDS_QUOTES = /["\t\n\r]/;

export function toTsv(rows: readonly (readonly string[])[]): string {
  const lines = rows.map((row) =>
    row.map((cell) => (NEEDS_QUOTES.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell)).join("\t"),
  );
  // A line break at the end only ends the last row, so a last row with nothing in it needs one of its own.
  return lines.join("\n") + (lines.at(-1) === "" ? "\n" : "");
}

/** Rows of cells. A quote counts only when it opens a cell and another closes it, so 5" stays five inches. */
export function fromTsv(text: string): string[][] {
  const rows: string[][] = [[]];
  const { length } = text;
  let i = 0;
  while (i <= length) {
    let cell: string | null = null;
    if (text[i] === '"') {
      let end = i + 1;
      while (end < length && (text[end] !== '"' || text[end + 1] === '"')) end += text[end] === '"' ? 2 : 1;
      if (end < length && (end + 1 === length || "\t\n\r".includes(text[end + 1]))) {
        cell = text.slice(i + 1, end).replaceAll('""', '"');
        i = end + 1;
      }
    }
    if (cell === null) {
      let end = i;
      while (end < length && text[end] !== "\t" && text[end] !== "\n" && text[end] !== "\r") end++;
      cell = text.slice(i, end);
      i = end;
    }
    rows[rows.length - 1].push(cell.replace(/\r\n?/g, "\n"));
    if (i >= length) break;
    if (text[i] === "\t") i++;
    else {
      i += text[i] === "\r" && text[i + 1] === "\n" ? 2 : 1;
      // Every spreadsheet ends the last row too.
      if (i >= length) break;
      rows.push([]);
    }
  }
  return rows;
}

const SIGNS: Partial<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (text: string): string =>
  text.replace(/[&<>"]/g, (sign) => SIGNS[sign] ?? sign).replaceAll("\n", '<br style="mso-data-placement:same-cell">');

/** `asText` keeps Excel from reading a phone number or a code in that column as a number. */
export const toHtml = (rows: readonly (readonly string[])[], asText: readonly boolean[]): string =>
  `<meta charset="utf-8"><table>${rows
    .map(
      (row) =>
        `<tr>${row
          .map((cell, i) => `<td${asText[i] ? " style='mso-number-format:\"\\@\"'" : ""}>${escape(cell)}</td>`)
          .join("")}</tr>`,
    )
    .join("")}</table>`;

export interface Block {
  top: number;
  left: number;
  rows: number;
  cols: number;
  /** How much of it falls past the last row and column. */
  lostRows: number;
  lostCols: number;
}

/** Where a copied block goes: over the whole selection, as often as it fits exactly, or else once from its corner. */
export function laid(
  block: { rows: number; cols: number },
  over: { top: number; bottom: number; left: number; right: number },
  grid: { rows: number; cols: number },
): Block {
  const [high, wide] = [over.bottom - over.top + 1, over.right - over.left + 1];
  const repeats = high % block.rows === 0 && wide % block.cols === 0;
  const [rows, cols] = repeats ? [high, wide] : [block.rows, block.cols];
  const { top, left } = over;
  const [fitRows, fitCols] = [Math.min(rows, grid.rows - top), Math.min(cols, grid.cols - left)];
  return { top, left, rows: fitRows, cols: fitCols, lostRows: rows - fitRows, lostCols: cols - fitCols };
}
