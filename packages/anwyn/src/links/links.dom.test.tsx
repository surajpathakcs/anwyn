import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Links, Node } from "./index";

const said = (): string[] => screen.queryAllByRole("listitem").map((el) => el.textContent);
const two = (
  <>
    <Node id="a" name="Alder">
      1
    </Node>
    <Node id="b">2</Node>
  </>
);

describe("Links", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("names the nodes, turns round what flows back, and speaks another language", () => {
    const { rerender } = render(<Links links={[{ from: "a", to: "b", flow: "back", state: "busy" }]}>{two}</Links>, {
      wrapper: StrictMode,
    });
    assert.deepEqual(said(), ["b to Alder: working"]);
    rerender(
      <Links links={[{ from: "a", to: "b" }]} labels={{ link: (from, to) => `${from} → ${to}`, list: "Fäden" }}>
        {two}
      </Links>,
    );
    assert.deepEqual(said(), ["Alder → b"]);
    assert.ok(screen.getByRole("list", { name: "Fäden" }));
  });

  it("takes two links between the same two, one to nowhere, and none", () => {
    const { rerender, container } = render(
      <Links
        links={[
          { from: "a", to: "b" },
          { from: "a", to: "b" },
          { from: "a", to: "gone" },
        ]}
      >
        {two}
      </Links>,
    );
    assert.equal(container.querySelectorAll(".anwyn-links-lines > g").length, 3);
    rerender(<Links links={[]}>{two}</Links>);
    assert.equal(screen.queryByRole("list"), null);
  });

  it("says only what is linked, also when a node goes and comes back", () => {
    const links = [
      { from: "a", to: "b" },
      { from: "a", to: "never" },
      { from: "constructor", to: "b" },
    ];
    const { rerender } = render(<Links links={links}>{two}</Links>, { wrapper: StrictMode });
    assert.deepEqual(said(), ["Alder to b"]);
    rerender(
      <Links links={links}>
        <Node id="a" name="Alder" />
      </Links>,
    );
    assert.equal(screen.queryByRole("list"), null);
    rerender(<Links links={links}>{two}</Links>);
    assert.deepEqual(said(), ["Alder to b"]);
  });

  it("passes props and refs to the roots, and leaves nothing running", () => {
    let root: HTMLElement | null = null;
    let node: HTMLElement | null = null;
    const { unmount } = render(
      <Links links={[]} id="x" className="mine" ref={(el) => void (root = el)}>
        <Node id="a" pull data-x="1" ref={(el) => void (node = el)} />
      </Links>,
      { wrapper: StrictMode },
    );
    assert.equal(root, document.querySelector("#x.mine.anwyn-links"));
    assert.equal(node, document.querySelector('[data-x="1"].anwyn-links-node'));
    unmount();
    assertClean();
  });
});
