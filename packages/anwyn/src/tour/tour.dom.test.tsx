import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Tour, type TourStep } from "./index";

interface DeskProps {
  steps?: TourStep[];
  onEnd?: (how: string) => void;
}

const desk: TourStep[] = [
  { target: "#search", title: "Find a guest", children: "Type a name." },
  { target: "#nothing", title: "Not there" },
  { target: "#add", title: "Add one", press: true },
  { title: "That's all" },
];

function Desk({ steps = desk, onEnd }: DeskProps): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <>
      <input id="search" aria-label="Search" />
      <button type="button" id="add">
        Add
      </button>
      <button type="button" onClick={() => setOpen(true)}>
        Show me round
      </button>
      <Tour
        steps={steps}
        open={open}
        onOpenChange={(next, how) => {
          setOpen(next);
          onEnd?.(how);
        }}
      />
    </>
  );
}

const open = (): void => {
  const button = screen.getByRole("button", { name: "Show me round" });
  act(() => button.focus());
  fireEvent.click(button);
};
const heading = (name: string): Promise<void> =>
  waitFor(
    // Not assert.equal: comparing two jsdom elements to say why takes minutes.
    () => assert.ok(document.activeElement === screen.getByRole("heading", { name })),
    { timeout: 3000 },
  );
const press = (name: string): boolean => fireEvent.click(screen.getByRole("button", { name }));
const gone = (): Promise<void> => waitFor(() => assert.ok(!document.querySelector(".anwyn-tour")));
const search = (): HTMLElement => screen.getByRole("textbox", { name: "Search", hidden: true });

describe("Tour", () => {
  const warn = console.warn;
  let warned: string[] = [];
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    warned = [];
    console.warn = (text: string) => void warned.push(text);
    // jsdom has neither of these.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.show = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });
  afterEach(() => {
    cleanup();
    console.warn = warn;
  });

  it("walks the steps, skips what isn't there, goes on by a press, and ends done", async () => {
    const ended: string[] = [];
    render(
      <StrictMode>
        <Desk onEnd={(how) => ended.push(how)} />
      </StrictMode>,
    );
    open();
    await heading("Find a guest");
    assert.ok(screen.getByRole("dialog", { name: "Find a guest" }));
    assert.match(screen.getByRole("dialog").textContent, /1 of 4/);
    press("Next");
    await heading("Add one");
    assert.equal(warned.length, 1);
    assert.ok(!screen.queryByRole("button", { name: "Next" }));
    assert.ok(search().hasAttribute("inert"));
    assert.ok(!screen.getByRole("button", { name: "Add" }).hasAttribute("inert"));
    press("Add");
    await heading("That's all");
    assert.ok(!search().hasAttribute("inert"));
    press("Done");
    assert.deepEqual(ended, ["done"]);
    await gone();
  });

  it("goes with the arrows, turned round right to left, and Escape leaves", async () => {
    const ended: string[] = [];
    render(<Desk steps={[{ title: "One" }, { title: "Two" }]} onEnd={(how) => ended.push(how)} />);
    open();
    await heading("One");
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "ArrowRight" });
    await heading("Two");
    screen.getByRole("dialog").style.direction = "rtl";
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "ArrowRight" });
    await heading("One");
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    assert.deepEqual(ended, ["left"]);
    await gone();
    assert.ok(document.activeElement === screen.getByRole("button", { name: "Show me round" }));
  });

  it("waits for what onEnter brings, and calls it once", async () => {
    let calls = 0;
    const enter = (): void => {
      calls++;
      setTimeout(() => document.body.insertAdjacentHTML("beforeend", '<div id="late"></div>'), 100);
    };
    render(
      <StrictMode>
        <Desk steps={[{ target: "#late", title: "Late", onEnter: enter }]} />
      </StrictMode>,
    );
    open();
    await heading("Late");
    assert.equal(calls, 1);
    assert.equal(warned.length, 0);
    document.getElementById("late")?.remove();
  });

  it("leaves nothing behind when unmounted halfway, waiting or pressing", async () => {
    const waiting = render(<Desk steps={[{ target: "#never", title: "Never" }]} />);
    open();
    await act(async () => Promise.resolve());
    waiting.unmount();
    assertClean();
    const pressing = render(<Desk steps={[{ target: "#add", title: "Press", press: true }]} />);
    open();
    await heading("Press");
    pressing.unmount();
    assert.ok(!document.querySelector("[inert]"));
    assertClean();
  });
});
