import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Tree, type TreeItem, type TreeMove } from "./index";

const start: TreeItem[] = [
  {
    id: "rooms",
    name: "rooms",
    items: [
      { id: "loft", name: "loft.md" },
      { id: "sea", name: "sea.md" },
    ],
  },
  { id: "photos", name: "photos", items: [] },
  { id: "home", name: "home.html", note: "new" },
];

function Files({ seen, refuse = false }: { seen?: TreeMove[]; refuse?: boolean }) {
  const [items, setItems] = useState(start);
  return (
    <Tree
      label="Files"
      items={items}
      onMove={(next, move) => {
        seen?.push(move);
        if (!refuse) setItems(next);
      }}
    />
  );
}

const item = (name: string): HTMLElement => screen.getByRole("treeitem", { name });
const key = (name: string, pressed: string, more = {}): boolean =>
  fireEvent.keyDown(item(name), { key: pressed, ...more });
const focused = (): string | null | undefined => document.activeElement?.getAttribute("aria-label");
const heard = (): string => screen.getByRole("status").textContent;

describe("Tree", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and leaves nothing behind", () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Tree ref={ref} className="c" data-x="1" label="Files" items={start} defaultSelected="home" />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-tree c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(item("home.html").getAttribute("aria-selected"), "true");
    assert.equal(item("home.html").tabIndex, 0);
    unmount();
    assertClean();
  });

  it("follows the tree keys", () => {
    render(<Files />);
    act(() => item("rooms").focus());
    key("rooms", "ArrowRight");
    assert.equal(item("rooms").getAttribute("aria-expanded"), "true");
    key("rooms", "ArrowRight");
    assert.equal(focused(), "loft.md");
    assert.equal(item("loft.md").getAttribute("aria-level"), "2");
    key("loft.md", "ArrowLeft");
    key("rooms", "ArrowLeft");
    assert.equal(item("rooms").getAttribute("aria-expanded"), "false");
    key("rooms", "End");
    assert.equal(focused(), "home.html");
    key("home.html", "p");
    assert.equal(focused(), "photos");
    key("photos", "Enter");
    assert.equal(item("photos").getAttribute("aria-selected"), "true");
    assert.ok(screen.getByText("Empty"));
    key("photos", "*");
    assert.equal(item("rooms").getAttribute("aria-expanded"), "true");
  });

  it("opens and chooses on a click", () => {
    const chosen: string[] = [];
    render(<Tree label="Files" items={start} onSelect={(one) => chosen.push(one.id)} />);
    fireEvent.click(screen.getByText("rooms"));
    fireEvent.click(screen.getByText("loft.md"));
    assert.deepEqual(chosen, ["rooms", "loft"]);
  });

  it("moves by keys, says so, and keeps the focus", () => {
    const seen: TreeMove[] = [];
    render(<Files seen={seen} />);
    act(() => item("home.html").focus());
    key("home.html", "ArrowRight", { ctrlKey: true });
    assert.deepEqual(seen, [{ item: "home", from: null, to: "photos", index: 0 }]);
    assert.equal(heard(), "home.html moved to photos, 1 of 1");
    assert.equal(focused(), "home.html");
    key("home.html", "ArrowLeft", { metaKey: true });
    assert.equal(heard(), "home.html moved to the top, 3 of 3");
  });

  it("says so when a move isn't taken", () => {
    render(<Files refuse />);
    key("home.html", "ArrowUp", { ctrlKey: true });
    assert.equal(heard(), "home.html can't go there");
  });

  it("drags into a folder, and cleans up", async () => {
    const seen: TreeMove[] = [];
    const { unmount } = render(<Files seen={seen} />);
    const row = (name: string): Element => item(name).firstElementChild ?? document.body;
    document.elementFromPoint = () => row("photos");
    fireEvent.pointerDown(row("home.html"), { button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(window, { clientX: 0, clientY: 20 });
    assert.ok(row("photos").hasAttribute("data-anwyn-into"));
    act(() => {
      fireEvent.pointerUp(window);
    });
    assert.equal(seen[0]?.to, "photos");
    await act(() => new Promise<void>((done) => setTimeout(done, 40)));
    unmount();
    assertClean();
  });

  it("loads an empty folder once, on first opening", async () => {
    let asked = 0;
    let done = (): void => undefined;
    render(
      <StrictMode>
        <Tree
          label="Files"
          items={start}
          onLoad={() => {
            asked++;
            return new Promise<void>((resolve) => (done = resolve));
          }}
        />
      </StrictMode>,
    );
    key("photos", "ArrowRight");
    assert.equal(item("photos").getAttribute("aria-busy"), "true");
    assert.equal(screen.queryByText("Empty"), null);
    done();
    await waitFor(() => assert.ok(screen.getByText("Empty")));
    key("photos", "ArrowLeft");
    key("photos", "ArrowRight");
    assert.equal(asked, 1);
  });

  it("renders with nothing in it", () => {
    render(<Tree label="Files" items={[]} />);
    assert.ok(screen.getByRole("tree", { name: "Files" }));
  });
});
