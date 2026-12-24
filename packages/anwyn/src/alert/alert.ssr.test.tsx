import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { renderToString } from "react-dom/server";
import { Alert, Banner } from "./index";

it("Alert on the server is there in full, and isn't a live region", () => {
  const html = renderToString(
    <Alert tone="bad" title="Refused">
      Try another.
    </Alert>,
  );
  assert.match(html, /data-anwyn-theme="auto" data-anwyn-tone="bad"/);
  assert.match(html, /Problem.*Refused.*Try another\./);
  assert.doesNotMatch(html, /role=|<button|<script|hidden=""/);
  assert.match(renderToString(<Alert title="No" defaultOpen={false} />), /hidden=""/);
});

it("Banner on the server hides itself before it's seen, and its name can't end the script", () => {
  const html = renderToString(<Banner title="Gale" remember={`"</script><b>`} />);
  const [, script] = /<script>(.*?)<\/script>/.exec(html) ?? [];
  assert.ok(script);
  assert.doesNotMatch(html, /<b>/);
  const asked: string[] = [];
  const parentNode = { hidden: false };
  runInNewContext(script, {
    localStorage: {
      getItem: (key: string) => {
        asked.push(key);
        return "closed";
      },
    },
    document: { currentScript: { parentNode } },
  });
  assert.deepEqual(asked, [`"</script><b>`]);
  assert.equal(parentNode.hidden, true);
});

it("Alert can be read in every tone, light and dark", () => {
  const css = readFileSync(join(import.meta.dirname, "alert.css"), "utf8");
  const tones = [...css.matchAll(/--anwyn-alert-mark: (#\w{6});\s+--anwyn-alert-ground: (#\w{6});/g)];
  assert.equal(tones.length, 8);
  tones.forEach(([, mark, ground], i) => {
    for (const ink of i % 2 ? ["#eae7df", "#b9b4a9", mark] : ["#262421", "#57534a", mark])
      assert.ok(contrast(ink, ground) >= 4.5, `${ink} on ${ground}`);
  });
});

function contrast(a: string, b: string): number {
  const light = (hex: string): number => {
    const [r, g, blue] = [1, 3, 5].map((at) => {
      const c = parseInt(hex.slice(at, at + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
