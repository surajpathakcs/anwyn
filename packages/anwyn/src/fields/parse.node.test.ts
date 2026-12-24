import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseNumber, tidy } from "./parse";

describe("reading a typed number", () => {
  it("takes each locale's own marks", () => {
    assert.equal(parseNumber("1,234.5", "en-GB"), 1234.5);
    assert.equal(parseNumber("1.234,5", "de-DE"), 1234.5);
    assert.equal(parseNumber("1 234,5", "fr-FR"), 1234.5);
    assert.equal(parseNumber("1'234.5", "de-CH"), 1234.5);
    assert.equal(parseNumber("12,34,567", "en-IN"), 1234567);
    assert.equal(parseNumber("\u0661\u0662\u066b\u0665", "ar-EG"), 12.5);
    assert.equal(parseNumber("\u22123", "sv-SE"), -3);
    assert.equal(parseNumber(" -.5 ", "en-GB"), -0.5);
  });

  it("drops currency signs and units", () => {
    const pounds = { style: "currency", currency: "GBP" } as const;
    assert.equal(parseNumber("£1,200.50", "en-GB", pounds), 1200.5);
    assert.equal(parseNumber("1.200,50 €", "de-DE", { style: "currency", currency: "EUR" }), 1200.5);
    assert.equal(parseNumber("$40", "en-GB", pounds), 40);
    assert.equal(parseNumber("45%", "en-GB", { style: "percent" }), 0.45);
  });

  it("tells nothing from nonsense", () => {
    assert.equal(parseNumber("  ", "en-GB"), null);
    for (const text of ["two", "1.2.3", "-", "1,5", "12a"]) assert.equal(parseNumber(text, "en-GB"), undefined, text);
    assert.equal(parseNumber("1.5", "de-DE"), undefined);
  });

  it("cuts to what the format shows", () => {
    assert.equal(tidy(1.239, "en-GB", { style: "currency", currency: "GBP" }), 1.24);
    assert.equal(tidy(0.4567, "en-GB", { style: "percent" }), 0.46);
  });
});
