import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { StrictMode, type ReactElement } from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Cite, SourceList, Sources, type Source } from "./index";

afterEach(cleanup);

const items: Source[] = [
  { id: "a", title: "Rooms" },
  { id: "b", title: "Ferries", href: "https://www.calmac.co.uk/x", text: "Last sailing 21:40." },
  { id: "c", title: "Dogs" },
];
const Text = ({ cites, of = items }: { cites: string[]; of?: Source[] }): ReactElement => (
  <Sources items={of}>
    <p>
      {cites.map((id) => (
        <Cite key={id} id={id} />
      ))}
    </p>
    <SourceList />
  </Sources>
);
const flush = (): Promise<void> => act(() => Promise.resolve());

describe("Sources", () => {
  it("numbers right as the text grows, at its end or in its middle", async () => {
    const view = render(<Text cites={["b"]} />, { wrapper: StrictMode });
    const numbers = (): string[] => view.getAllByRole("button").map((el) => el.textContent);
    const rows = (): string[] => view.getAllByRole("listitem").map((el) => el.textContent);
    await flush();
    view.rerender(<Text cites={["b", "a"]} />);
    assert.deepEqual(numbers(), ["1", "2"]);
    await flush();
    assert.deepEqual(rows(), ["1Ferriescalmac.co.uk", "2Rooms"]);
    view.rerender(<Text cites={["c", "b", "a"]} />);
    await flush();
    assert.deepEqual(numbers(), ["1", "2", "3"]);
    assert.equal(rows()[0], "1Dogs");
    view.rerender(<Text cites={["a"]} />);
    await flush();
    assert.deepEqual(rows(), ["1Rooms"]);
  });

  it("gives a number to a source that comes later than its mark", async () => {
    const view = render(<Text cites={["a", "late"]} />);
    assert.equal(view.getAllByRole("button").length, 1);
    view.rerender(<Text cites={["a", "late"]} of={[...items, { id: "late", title: "Weather" }]} />);
    await flush();
    assert.ok(view.getByRole("button", { name: "Source 2: Weather" }));
  });

  it("takes over the server's picture without a word", async () => {
    const at = document.createElement("div");
    document.body.append(at);
    const el = <Text cites={["b", "a", "none"]} />;
    at.innerHTML = renderToString(el);
    const before = at.textContent;
    const wrong: unknown[] = [];
    const root = await act(() => hydrateRoot(at, el, { onRecoverableError: (error) => wrong.push(error) }));
    await flush();
    assert.equal(at.textContent, before);
    assert.deepEqual(wrong, []);
    act(() => root.unmount());
    at.remove();
  });

  it("lights the row of a number, and the numbers of a row", () => {
    const view = render(<Text cites={["b", "a"]} />);
    const [first] = view.getAllByRole("button");
    const [row] = view.getAllByRole("listitem");
    fireEvent.pointerEnter(first, { pointerType: "mouse" });
    assert.ok(row.hasAttribute("data-anwyn-lit"));
    fireEvent.pointerLeave(first, { pointerType: "mouse" });
    assert.ok(!row.hasAttribute("data-anwyn-lit"));
    act(() => view.getByRole("link").focus());
    assert.ok(first.hasAttribute("data-anwyn-lit"));
  });

  it("goes through several by arrows, and stops at the ends", async () => {
    const view = render(
      <Sources items={items}>
        <Cite ids={["b", "a"]} />
      </Sources>,
    );
    const chip = view.getByRole("button");
    const shown = (): string | null | undefined =>
      view.container.querySelector("[popover]")?.getAttribute("aria-label");
    fireEvent.click(chip, { detail: 1 });
    assert.equal(shown(), "Ferries");
    fireEvent.keyDown(chip, { key: "ArrowRight" });
    fireEvent.keyDown(chip, { key: "ArrowRight" });
    assert.equal(shown(), "Rooms");
    fireEvent.keyDown(chip, { key: "Escape" });
    assert.equal(chip.getAttribute("aria-expanded"), "false");
    await flush();
  });

  it("is a quiet mark outside Sources", () => {
    const view = render(<Cite id="a" />);
    assert.match(view.container.textContent, /Source not found/);
  });

  it("goes on showing the source being read when an earlier number streams in", async () => {
    const text = (early: boolean) => (
      <Sources items={items}>
        <p>
          {early && <Cite id="c" />}
          <Cite key="both" ids={["a", "c"]} />
        </p>
      </Sources>
    );
    const view = render(text(false));
    await flush();
    fireEvent.click(view.getByRole("button"), { detail: 1 });
    assert.equal(view.container.querySelector(".anwyn-sources-panel")?.getAttribute("aria-label"), "Rooms");
    view.rerender(text(true)); // "c" is now first
    await flush();
    assert.equal(view.container.querySelector(".anwyn-sources-panel")?.getAttribute("aria-label"), "Rooms");
  });

  it("keeps the focus where the number was when its source is taken away", async () => {
    const view = render(<Text cites={["a"]} />);
    await flush();
    act(() => view.getByRole("button").focus());
    view.rerender(<Text cites={["a"]} of={[]} />);
    await flush();
    assert.equal(document.activeElement, view.container.querySelector(".anwyn-sources-mark"));
    view.rerender(<Text cites={["a"]} />);
    await flush();
    assert.equal(document.activeElement, view.getByRole("button", { name: /Rooms/ }));
  });
});
