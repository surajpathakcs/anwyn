import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { labelsOf } from "./labels";
import { hasHeading, matchColumns } from "./match";
import { decode, delimiterOf, readText } from "./text";
import type { SheetColumn } from "./types";
import { checkRows, readCell, readDate, readNumber } from "./values";
import { readXlsx } from "./xlsx";

const bufferOf = (bytes: Uint8Array): ArrayBuffer => new Uint8Array(bytes).buffer;

describe("reading text", () => {
  it("knows which mark is between the cells", () => {
    assert.equal(delimiterOf("a,b,c\n1,2,3\n"), ",");
    assert.equal(delimiterOf("name;price\nAda;1,50\nBo;2,75\n"), ";");
    assert.equal(delimiterOf("a\tb\n1, 2\t3\n"), "\t");
    assert.equal(delimiterOf("only one column\nand another line"), ",");
  });
  it("keeps marks, lines and quotes that are inside a cell", () => {
    assert.deepEqual(readText('name,note\r\n"Rowe, Ada","said ""hi""\nand left"\r\nBo,\r\n'), [
      ["name", "note"],
      ["Rowe, Ada", 'said "hi"\nand left'],
      ["Bo", ""],
    ]);
    assert.deepEqual(readText('a,b\n6" pipe,2'), [
      ["a", "b"],
      ['6" pipe', "2"],
    ]);
    assert.deepEqual(readText("\uFEFFsep=|\na|b\n"), [["a", "b"]]);
    assert.deepEqual(readText(""), []);
  });
  it("reads old files from Excel without broken letters", () => {
    assert.equal(decode(bufferOf(Uint8Array.from([0x4a, 0x6f, 0x73, 0xe9]))), "José");
    assert.equal(decode(bufferOf(new TextEncoder().encode("José"))), "José");
    assert.equal(decode(bufferOf(Uint8Array.from([0xff, 0xfe, 0x41, 0]))), "\uFEFFA".replace("\uFEFF", ""));
  });
  it("is quick with a large file, and with one that never closes its quote", () => {
    const start = performance.now();
    assert.equal(readText("a,b,c,d,e\n" + '1,"two, or so",3,4,5\n'.repeat(100_000)).length, 100_001);
    readText('a,b\n"' + "x,\n".repeat(300_000));
    readText('"'.repeat(200_000));
    assert.ok(performance.now() - start < 3000);
  });
});

const columns: SheetColumn[] = [
  { id: "name", name: "Name", required: true },
  { id: "email", name: "Email", kind: "email", required: true, unique: true, also: ["Mail"] },
  { id: "arrives", name: "Arrival date", kind: "date" },
  { id: "nights", name: "Nights", kind: "number", check: (n) => (Number(n) > 30 ? "At most 30" : undefined) },
  { id: "room", name: "Room", kind: "choice", options: ["Loft", "Shore Room"] },
];

describe("matching", () => {
  it("finds columns by what they mean, each once", () => {
    assert.deepEqual(matchColumns(["Guest name", "E-MAIL", "arrival_date", "No. of nights", "Notes"], columns), [
      0,
      1,
      2,
      3,
      null,
    ]);
    assert.deepEqual(matchColumns(["Name", "Last name"], columns), [0, null, null, null, null]);
    assert.deepEqual(matchColumns(["ArrivalDate", "mail"], columns), [null, 1, 0, null, null]);
    assert.deepEqual(matchColumns(["", "?"], columns), [null, null, null, null, null]);
  });
  it("tells a heading from a first row of data", () => {
    assert.equal(
      hasHeading(
        [
          ["Name", "x"],
          ["Ada", "1"],
        ],
        columns,
      ),
      true,
    );
    assert.equal(
      hasHeading(
        [
          ["Ada", "3"],
          ["Bo", "4"],
        ],
        columns,
      ),
      false,
    );
    assert.equal(
      hasHeading(
        [
          ["Who", "How many"],
          ["Bo", "4"],
        ],
        columns,
      ),
      true,
    );
  });
});

describe("what a cell means", () => {
  it("reads numbers as people write them", () => {
    const cases: [string, number | null][] = [
      ["1,234.5", 1234.5],
      ["1.234,5", 1234.5],
      ["1,5", 1.5],
      ["1,500", 1500],
      ["£1 234", 1234],
      ["(12)", -12],
      ["-3", -3],
      ["12%", 12],
      ["USD 40", 40],
      ["40 EUR", 40],
      ["1.234.567", 1234567],
      [".5", 0.5],
      ["12 Main St", null],
      ["1-2", null],
      ["", null],
    ];
    for (const [text, value] of cases) assert.equal(readNumber(text), value, text);
  });
  it("reads days as people write them, and refuses ones that don't exist", () => {
    const cases: [string, string | null][] = [
      ["2026-12-26", "2026-12-26"],
      ["26/12/2026", "2026-12-26"],
      ["12/26/2026", "2026-12-26"],
      ["3.4.26", "2026-04-03"],
      ["26 Dec 2026", "2026-12-26"],
      ["December 26, 2026", "2026-12-26"],
      ["Sat, 26th December 2026", "2026-12-26"],
      ["2026-12-26T10:00:00Z", "2026-12-26"],
      ["26/12/2026 14:30", "2026-12-26"],
      ["31/02/2026", null],
      ["soon", null],
      ["2026", null],
    ];
    for (const [text, value] of cases) assert.equal(readDate(text, true), value, text);
    assert.equal(readDate("3/4/2026", false), "2026-03-04");
  });
  it("takes a choice in any case, and says yes in several ways", () => {
    const labels = labelsOf();
    assert.deepEqual(readCell(" shore-room ", columns[4], true, labels), { value: "Shore Room" });
    assert.ok("wrong" in readCell("Attic", columns[4], true, labels));
    assert.deepEqual(readCell("Y", { id: "a", name: "A", kind: "yes-no" }, true, labels), { value: true });
  });
  it("says what's wrong with each row", () => {
    const lines = [
      ["Ada", "ada@x.example", "1/2/2026", "3", "Loft"],
      ["", "ADA@x.example", "", "45", ""],
      ["Bo", "bo@", "never", "x", "Loft"],
    ];
    const checked = checkRows(lines, { columns, dayFirst: true, labels: labelsOf(), place: (i) => String(i + 1) });
    assert.deepEqual(checked[0], {
      row: { name: "Ada", email: "ada@x.example", arrives: "2026-02-01", nights: 3, room: "Loft" },
      wrong: {},
    });
    assert.deepEqual(checked[1].wrong, { name: "This is needed", email: "Also in row 1", nights: "At most 30" });
    assert.deepEqual(Object.keys(checked[2].wrong), ["email", "arrives", "nights"]);
  });
});

describe("reading Excel files", () => {
  const sample = join(import.meta.dirname, "..", "..", "test", "browser", "guests.xlsx");
  it("reads a real workbook: words, numbers, days, gaps and the first sheet people see", async () => {
    assert.deepEqual(await readXlsx(bufferOf(readFileSync(sample))), [
      ["Guest name", "E-mail", "Arrival date", "Nights", "Room", "Paid"],
      ["Ada & Bo <Rowe>", "ada@example.com", "2026-12-26", "3", "Loft", "yes"],
      ["José Núñez", "", "2027-01-02", "2.5", "Shore Room", "no"],
      ["", "no-name@example.com", "", "", "Attic"],
    ]);
  });
  it("refuses what isn't one", async () => {
    await assert.rejects(readXlsx(bufferOf(new TextEncoder().encode("a,b\n1,2"))));
    const cut = readFileSync(sample).subarray(0, 900);
    await assert.rejects(readXlsx(bufferOf(cut)));
  });
});
