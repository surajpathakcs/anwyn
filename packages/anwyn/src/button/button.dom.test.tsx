import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, type ComponentPropsWithRef } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, pendingTimers, resetStubs } from "../../test/stubs";
import { Button } from "./index";
import { HOLD, MIN_BUSY, SHOW_AFTER } from "./timing";

const wait = (ms: number): Promise<void> => act(() => new Promise<void>((r) => void setTimeout(r, ms)));
const button = (): HTMLButtonElement => screen.getByRole("button");
const state = (): string | undefined => button().dataset.anwynState;

/** A promise the test settles by hand. */
function deferred(): { promise: Promise<void>; resolve: () => void; reject: (error: Error) => void } {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("Button", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("passes className, style, rest props and ref to the button", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} className="c" style={{ color: "red" }} data-x="1" variant="plain" theme="dark">
        Save
      </Button>,
    );
    assert.equal(ref.current, button());
    assert.equal(button().className, "anwyn-button c");
    assert.equal(button().style.color, "red");
    const { x, anwynTheme, anwynTone, anwynState } = button().dataset;
    assert.deepEqual([x, anwynTheme, anwynTone, anwynState], ["1", "dark", "plain", "idle"]);
  });

  it("stays idle when onClick returns nothing", () => {
    let presses = 0;
    render(
      <Button
        onClick={() => {
          presses++;
        }}
      >
        Save
      </Button>,
    );
    fireEvent.click(button());
    fireEvent.click(button());
    assert.equal(presses, 2);
    assert.equal(state(), "idle");
    assert.equal(pendingTimers(), 0);
  });

  it("shows a promise's work, ignores presses meanwhile, then comes back", async () => {
    const work = deferred();
    let presses = 0;
    render(
      <Button
        onClick={() => {
          presses++;
          return work.promise;
        }}
      >
        Save
      </Button>,
    );
    fireEvent.click(button());
    fireEvent.click(button());
    assert.equal(presses, 1);
    assert.equal(state(), "idle");
    await wait(SHOW_AFTER + 30);
    assert.equal(state(), "busy");
    assert.equal(button().getAttribute("aria-disabled"), "true");
    assert.equal(button().disabled, false);
    assert.equal(screen.getByRole("status").textContent, "Working");
    work.resolve();
    await wait(50);
    assert.equal(state(), "busy"); // the ring is given time to be seen
    await wait(MIN_BUSY);
    assert.equal(state(), "done");
    assert.equal(screen.getByRole("status").textContent, "Done");
    await wait(HOLD.done + 50);
    assert.equal(state(), "idle");
    assert.equal(screen.getByRole("status").textContent, "");
    assertClean();
  });

  it("goes straight to the tick when the work is quick", async () => {
    render(<Button onClick={() => Promise.resolve()}>Save</Button>);
    fireEvent.click(button());
    await wait(30);
    assert.equal(state(), "done");
  });

  it("shows a failure and lets the error through", async () => {
    const seen: unknown[] = [];
    const others = process.listeners("unhandledRejection");
    process.removeAllListeners("unhandledRejection");
    process.on("unhandledRejection", (error) => seen.push(error));
    const failure = new Error("offline");
    render(
      <Button labels={{ failed: "Not saved" }} onClick={() => Promise.reject(failure)}>
        Save
      </Button>,
    );
    fireEvent.click(button());
    await wait(30);
    process.removeAllListeners("unhandledRejection");
    for (const listener of others) process.on("unhandledRejection", listener);
    assert.equal(state(), "failed");
    assert.equal(screen.getByRole("status").textContent, "Not saved");
    assert.deepEqual(seen, [failure]);
  });

  it("follows status when it's given, and doesn't submit while busy", () => {
    let submits = 0;
    const form = (status: "busy" | "idle") => (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submits++;
        }}
      >
        <Button type="submit" status={status}>
          Send
        </Button>
      </form>
    );
    const { rerender } = render(form("busy"));
    assert.equal(state(), "busy");
    fireEvent.click(button());
    assert.equal(submits, 0);
    rerender(form("idle"));
    fireEvent.click(button());
    assert.equal(submits, 1);
  });

  it("a submit button shows its form action running", async () => {
    const work = deferred();
    render(
      <form action={() => work.promise}>
        <Button type="submit">Send</Button>
      </form>,
    );
    await act(async () => {
      fireEvent.click(button());
      await Promise.resolve();
    });
    assert.equal(state(), "busy");
    work.resolve();
    await wait(20);
    assert.equal(state(), "idle");
  });

  it("follows the mouse's light, but not a finger", () => {
    render(<Button>Save</Button>);
    button().getBoundingClientRect = () => ({ left: 100, top: 40 }) as DOMRect;
    fireEvent.pointerEnter(button(), { pointerType: "touch", clientX: 130, clientY: 50 });
    assert.equal(button().style.getPropertyValue("--anwyn-button-x"), "");
    fireEvent.pointerEnter(button(), { pointerType: "mouse", clientX: 130, clientY: 50 });
    fireEvent.pointerMove(button(), { pointerType: "mouse", clientX: 142, clientY: 55 });
    assert.equal(button().style.getPropertyValue("--anwyn-button-x"), "42px");
    assert.equal(button().style.getPropertyValue("--anwyn-button-y"), "15px");
  });

  it("renders a link with the component it's given", () => {
    const Router = ({ children, ...props }: ComponentPropsWithRef<"a">) => (
      <a data-router="" {...props}>
        {children}
      </a>
    );
    render(
      <Button href="/work" as={Router}>
        Work
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Work" });
    assert.ok("router" in link.dataset);
    assert.equal(link.getAttribute("href"), "/work");
  });

  it("leaves nothing running when it unmounts mid-work", async () => {
    const work = deferred();
    const { unmount } = render(<Button onClick={() => work.promise}>Save</Button>);
    fireEvent.click(button());
    unmount();
    work.resolve();
    await act(async () => work.promise);
    assertClean();
  });

  it("is the link it's given, with its own address and handlers", () => {
    const heard: string[] = [];
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Button
        ref={ref}
        className="mine"
        variant="soft"
        onClick={() => heard.push("button")}
        render={<a href="#pricing" onClick={() => heard.push("link")} />}
      >
        See pricing
      </Button>,
    );
    const link = screen.getByRole("link", { name: "See pricing" });
    assert.equal(link.getAttribute("href"), "#pricing");
    assert.equal(link.getAttribute("type"), null);
    assert.equal(link.className, "anwyn-button mine");
    assert.equal(link.dataset.anwynTone, "soft");
    assert.equal(ref.current, link);
    fireEvent.click(link);
    assert.deepEqual(heard, ["link", "button"]);
    assert.equal(screen.queryByRole("button"), null);
    assertClean();
  });
});
