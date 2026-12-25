import assert from "node:assert/strict";
import { afterEach, it, mock } from "node:test";
import { cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { QR, toSVG } from "./index";

afterEach(cleanup);

const d = (el: Element) => el.querySelector("path")?.getAttribute("d");

it("gives its root the ref, the class and the label, and follows the value", () => {
  const ref = createRef<HTMLDivElement>();
  const view = render(<QR ref={ref} className="x" value="one" label="Wi-Fi" colour="#000" />);
  const root = screen.getByRole("img", { name: "Wi-Fi" });
  assert.equal(ref.current, root);
  assert.equal(root.className, "anwyn-qr x");
  assert.equal(root.style.getPropertyValue("--anwyn-qr-colour"), "#000");
  const first = d(root);
  view.rerender(<QR value="two" />);
  assert.notEqual(d(root), first);
});

it("clears the middle for a picture", () => {
  const view = render(<QR value="hello" picture="/me.jpg" />);
  const image = view.container.querySelector("image");
  assert.equal(image?.getAttribute("href"), "/me.jpg");
  assert.equal(Number(image.getAttribute("width")), 4);
});

it("says so when the value is too long, and doesn't throw", () => {
  const warn = mock.method(console, "warn", () => undefined);
  render(<QR value={"a".repeat(3000)} />);
  assert.ok(screen.getByRole("img", { name: "Too long for a QR code" }));
  assert.equal(warn.mock.callCount(), 1);
  warn.mock.restore();
});

it("warns when the colours can't be told apart", () => {
  const warn = mock.method(console, "warn", () => undefined);
  toSVG({ value: "x", colour: "#999999" });
  toSVG({ value: "x", colour: "#ffffff", ground: "#000000" });
  assert.deepEqual(
    warn.mock.calls.map((call) => /alike|lighter/.exec(String(call.arguments[0]))?.[0]),
    ["alike", "lighter"],
  );
  warn.mock.restore();
});
