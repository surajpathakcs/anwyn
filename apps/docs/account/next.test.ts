import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { signInFor, whereNext } from "./next";

const go = (next: string | null) => whereNext(next, "/app");

describe("where to go after signing in", () => {
  it("is the page they were after, with its query", () => {
    for (const fine of [
      "/app",
      "/app?page=2",
      "/app/invoices",
      "/app/invoices?state=late&q=Moor%20%26%20Sons",
      "/app/clients/Caf%C3%A9",
      "/app/links?to=https%3A%2F%2Fanchor.test",
    ]) {
      assert.equal(go(fine), fine);
    }
    assert.equal(go("/app/a/../b"), "/app/b");
    assert.equal(go("/app/invoices#new"), "/app/invoices");
  });

  it("is the first page for anything that isn't theirs to visit", () => {
    for (const bad of [
      null,
      "",
      "app/invoices",
      "/",
      "/account",
      "/apple",
      "/application/x",
      "https://evil.test/app",
      "//evil.test/app",
      "///evil.test/app",
      "/\\evil.test/app",
      "\\\\evil.test/app",
      "/app\\..\\..\\evil",
      "/app//evil.test",
      "/app/..//evil.test",
      "/app/../account",
      "/app/%2e%2e/account",
      "/app/%2E%2E%2Faccount",
      "/app/%252e%252e/account",
      "/%2F/evil.test",
      "/app/%5cevil.test",
      "/app/%0d%0aLocation",
      "/app/\n/x",
      "/\t/evil.test",
      " /app",
      "javascript:alert(1)",
      "@evil.test/app",
      `/app/${"x".repeat(3000)}`,
    ]) {
      assert.equal(go(bad), "/app", String(bad));
    }
  });

  it("goes into the sign-in page's address and comes back whole", () => {
    const path = "/app/invoices?state=late&q=Moor%20%26%20Sons";
    const next = new URL(signInFor(path), "http://here").searchParams.get("next");
    assert.equal(go(next), path);
  });
});
