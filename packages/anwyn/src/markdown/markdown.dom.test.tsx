import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { resetStubs, setMedia } from "../../test/stubs";
import { Markdown } from "./markdown";

afterEach(() => {
  cleanup();
  resetStubs();
});

describe("Markdown", () => {
  it("shows a finished text at once, with nothing left that spins", () => {
    const { container } = render(<Markdown text={"# Hi\n\n- [x] a **b**"} />);
    assert.equal(container.querySelector("h3")?.textContent, "Hi");
    assert.equal(container.querySelector("li strong")?.textContent, "b");
    assert.ok(container.querySelector("input:checked"));
    assert.equal(container.querySelector("[aria-busy], .anwyn-markdown-word"), null);
  });

  it("puts headings where the page wants them", () => {
    const { container } = render(<Markdown text={"# a\n### b"} topHeading={5} />);
    assert.deepEqual(
      [...container.querySelectorAll("h5, h6")].map((h) => h.textContent),
      ["a", "b"],
    );
  });

  it("doesn't load a picture or run a script nobody allowed", () => {
    const text = "![map](https://a.b/m.png) <img src=x onerror=alert(1)> [x](javascript:alert(1)) <script>1</script>";
    const { container, rerender } = render(<Markdown text={text} />);
    assert.equal(container.querySelector("img, script"), null);
    assert.deepEqual(
      [...container.querySelectorAll("a")].map((a) => a.getAttribute("href")),
      ["https://a.b/m.png"],
    );
    rerender(<Markdown text={text} images={(src) => src.startsWith("https://a.b/")} />);
    assert.equal(container.querySelector("img")?.getAttribute("alt"), "map");
  });

  it("lets you draw links and code", () => {
    const { container } = render(
      <Markdown
        text={"[1](/a) [b](/b)\n\n```mermaid\nx\n```\n\n```js\ny\n```"}
        renderLink={({ href, children }) => (href === "/a" ? <mark>{children}</mark> : undefined)}
        renderCode={({ lang, code, done }) =>
          lang === "mermaid" ? <figure>{`${code} ${String(done)}`}</figure> : undefined
        }
      />,
    );
    assert.equal(container.querySelector("mark")?.textContent, "1");
    assert.equal(container.querySelectorAll("a").length, 1);
    assert.equal(container.querySelector("figure")?.textContent, "x true");
    assert.equal(container.querySelectorAll("pre").length, 1);
  });

  it("copies exactly the code", async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: (text: string) => Promise.resolve(void copied.push(text)) },
    });
    const view = render(<Markdown text={"```py\nx = 1\n\n  y\n```"} />);
    fireEvent.click(view.getByRole("button", { name: "Copy" }));
    await view.findByRole("button", { name: "Copied" });
    assert.deepEqual(copied, ["x = 1\n\n  y"]);
  });

  it("under reduced motion shows whole words as they come", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container, rerender } = render(<Markdown text="One **tw" streaming />);
    assert.equal(container.textContent, "One");
    rerender(<Markdown text="One **two** thr" streaming />);
    assert.equal(container.textContent, "One two");
    rerender(<Markdown text="One **two** three" />);
    assert.equal(container.textContent, "One two three");
    assert.equal(container.querySelector("[aria-busy]"), null);
  });
});
