// Reads the first sheet of an Excel file as text. No formulas are run: Excel keeps each one's last answer beside it.
import { unzip } from "./zip";

const names: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const plain = (text: string): string =>
  text
    .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex?: string, ten?: string, name?: string) => {
      const code = hex ? parseInt(hex, 16) : ten ? Number(ten) : 0;
      if (code) return code <= 0x10ffff ? String.fromCodePoint(code) : all;
      return names[name ?? ""] ?? all;
    })
    .replace(/_x([\dA-F]{4})_/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));

const attribute = (tag: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

/** The words in a piece of XML, without the readings that Japanese text may carry. */
const words = (xml: string): string =>
  [...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)]
    .map(([, text]) => plain(text))
    .join("");

/** "BC12" is in column 54, counted from 0. */
const columnOf = (place: string): number => {
  let n = 0;
  for (const char of place) {
    const code = char.charCodeAt(0) - 64;
    if (code < 1 || code > 26) break;
    n = n * 26 + code;
  }
  return n - 1;
};

/** Which of the styles show a number as a day. */
function dayStyles(xml: string): Set<number> {
  const own = new Map(
    [...xml.matchAll(/<numFmt\s[^>]*>/g)].map(([tag]) => [
      attribute(tag, "numFmtId"),
      attribute(tag, "formatCode") ?? "",
    ]),
  );
  const found = new Set<number>();
  const list = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(xml)?.[1] ?? "";
  [...list.matchAll(/<xf\s[^>]*>/g)].forEach(([tag], i) => {
    const id = attribute(tag, "numFmtId") ?? "0";
    const n = Number(id);
    // What's in quotes or brackets is shown as it is, and isn't a part of the day.
    const code = own.get(id)?.replace(/"[^"]*"|\[[^\]]*\]|\\./g, "");
    if (code === undefined ? (n >= 14 && n <= 17) || n === 22 : /[dy]/i.test(code)) found.add(i);
  });
  return found;
}

/** Excel counts days from the end of 1899, or from 1904 in old files from a Mac. */
const dayOf = (serial: number, from1904: boolean): string => {
  const day = new Date(Date.UTC(1899, 11, 30) + Math.floor(serial + (from1904 ? 1462 : 0)) * 86_400_000);
  return Number.isNaN(day.getTime()) ? String(serial) : day.toISOString().slice(0, 10);
};

export async function readXlsx(bytes: ArrayBuffer): Promise<string[][]> {
  const open = unzip(bytes);
  const book = await open("xl/workbook.xml");
  if (book === null) throw new Error("Not a workbook");
  const links = (await open("xl/_rels/workbook.xml.rels")) ?? "";
  // The first sheet that isn't hidden.
  const sheets = [...book.matchAll(/<sheet\s[^>]*>/g)].map(([tag]) => tag);
  const first = sheets.find((tag) => !/\sstate="/.test(tag)) ?? sheets.at(0) ?? "";
  const id = attribute(first, "r:id");
  const link = [...links.matchAll(/<Relationship\s[^>]*>/g)].find(([tag]) => attribute(tag, "Id") === id)?.[0];
  const path = (link && attribute(link, "Target")) ?? "worksheets/sheet1.xml";
  const [sheet, shared, styles] = await Promise.all([
    open(path.startsWith("/") ? path.slice(1) : `xl/${path}`),
    open("xl/sharedStrings.xml"),
    open("xl/styles.xml"),
  ]);
  if (sheet === null) throw new Error("No sheet");
  const texts = [...(shared ?? "").matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((match) => words(match.at(1) ?? ""));
  const days = dayStyles(styles ?? "");
  const from1904 = /<workbookPr[^>]*date1904="(?:1|true)"/.test(book);

  const rows: string[][] = [];
  for (const [, inside] of sheet.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const match of inside.matchAll(/<c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const tag = match.at(1) ?? "";
      const body = match.at(2) ?? "";
      const place = attribute(tag, "r");
      const column = place ? columnOf(place) : row.length;
      if (column < 0 || column > 16_383) continue;
      const value = plain(/<v[^>]*>([^<]*)<\/v>/.exec(body)?.[1] ?? "");
      const kind = attribute(tag, "t");
      while (row.length < column) row.push("");
      row[column] =
        kind === "s"
          ? (texts.at(Number(value)) ?? "")
          : kind === "inlineStr"
            ? words(body)
            : kind === "b"
              ? value === "1"
                ? "yes"
                : "no"
              : kind === "e"
                ? ""
                : value !== "" && kind === undefined
                  ? days.has(Number(attribute(tag, "s") ?? "-1"))
                    ? dayOf(Number(value), from1904)
                    : String(Number(value))
                  : value;
    }
    rows.push(row);
  }
  return rows;
}
