// Reads CSV, and cells copied from a spreadsheet, which come with tabs. Pure.

/** Which of these is between the cells: the one that cuts the first lines into the most equal parts. */
export function delimiterOf(text: string): string {
  const lines = cells(text.slice(0, 20_000), "\n", 12);
  let best = ",";
  let most = 0;
  for (const mark of [",", ";", "\t", "|"]) {
    const counts = lines.map(([line]) => cells(line, mark, 1)[0]?.length ?? 0).filter((count) => count > 0);
    const usual = counts[0] ?? 0;
    const score = usual > 1 ? usual * (counts.filter((count) => count === usual).length / counts.length) ** 2 : 0;
    if (score > most) [best, most] = [mark, score];
  }
  return best;
}

/**
 * Every line's cells. A cell in quotes may hold the mark, new lines and doubled quotes. With "\n" as the mark, each line
 * is one cell, its quotes left as they are.
 */
function cells(text: string, mark: string, most = Infinity): string[][] {
  const whole = mark === "\n";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let i = 0;
  const end = (): void => {
    row.push(cell);
    rows.push(row);
    row = [];
    cell = "";
  };
  while (i < text.length && rows.length < most) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') {
        // Up to the next quote in one go: a long cell is not read letter by letter.
        const next = text.indexOf('"', i);
        const stop = next < 0 ? text.length : next;
        cell += text.slice(i, stop);
        i = stop;
        continue;
      }
      if (text[i + 1] === '"') {
        cell += whole ? '""' : '"';
        i += 2;
        continue;
      }
      quoted = false;
      if (whole) cell += char;
    } else if (char === '"' && (whole || cell.trim() === "")) {
      quoted = true;
      cell = whole ? cell + char : "";
    } else if (char === mark && !whole) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      end();
    } else cell += char;
    i++;
  }
  if (rows.length < most && (cell !== "" || row.length > 0)) end();
  return rows;
}

export function readText(text: string): string[][] {
  // Some files begin with an invisible mark, and Excel's with a line that names the delimiter.
  const clean = text.replace(/^\uFEFF/, "");
  const named = /^sep=(.)\r?\n/i.exec(clean);
  return named ? cells(clean.slice(named[0].length), named[1]) : cells(clean, delimiterOf(clean));
}

/** Most files are UTF-8. Older ones from Excel on Windows aren't, and show as broken letters unless read as what they are. */
export function decode(bytes: ArrayBuffer): string {
  const start = new Uint8Array(bytes.slice(0, 2));
  if (start[0] === 0xff && start[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (start[0] === 0xfe && start[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
