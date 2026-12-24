import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Alert, Banner } from "./index";

const root = (): HTMLElement => {
  const el = document.querySelector<HTMLElement>(".anwyn-alert");
  assert.ok(el);
  return el;
};
const settle = (): Promise<void> => act(async () => new Promise((resolve) => setTimeout(resolve)));

describe("Alert", () => {
  beforeEach(() => {
    resetStubs();
    localStorage.clear();
  });
  afterEach(cleanup);

  it("passes props and ref to the root, and shows only what it's given", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Alert ref={ref} className="c" data-x="1" icon={null} title="Gale" />);
    assert.equal(ref.current?.className, "anwyn-alert c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(ref.current.textContent, "Note: Gale");
    assert.ok(document.querySelector("svg, button, .anwyn-alert-action") === null);
  });

  it("is told as it appears: a bad one at once, others at a pause, or as asked", () => {
    render(<Alert tone="bad" title="Refused" />);
    assert.equal(screen.getByRole("alert").textContent, "Problem: Refused");
    render(<Alert title="Shut" />);
    assert.equal(screen.getByRole("status").textContent, "Note: Shut");
    cleanup();
    render(<Alert tone="bad" title="Refused" live="off" />);
    assert.ok(screen.queryByRole("alert") === null);
  });

  it("isn't told when it was in the server's page, until it opens again", async () => {
    const page = (open: boolean): ReactNode => (
      <StrictMode>
        <Alert tone="bad" title="Refused" open={open} />
      </StrictMode>
    );
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(page(true));
    const errors: unknown[] = [];
    const { rerender } = render(page(true), {
      container: box,
      hydrate: true,
      onRecoverableError: (error) => errors.push(error),
    });
    assert.deepEqual(errors, []);
    assert.ok(screen.queryByRole("alert") === null);
    rerender(page(false));
    await waitFor(() => assert.equal(root().hidden, true));
    rerender(page(true));
    assert.equal(root().hidden, false);
    assert.ok(screen.getByRole("alert"));
    box.remove();
  });

  it("isn't told when it's in the first thing the page shows, without a server too", () => {
    const getEntriesByName = performance.getEntriesByName.bind(performance);
    const types = Object.getOwnPropertyDescriptor(PerformanceObserver, "supportedEntryTypes");
    let shown = false;
    Object.defineProperty(PerformanceObserver, "supportedEntryTypes", { configurable: true, get: () => ["paint"] });
    performance.getEntriesByName = () => (shown ? [{} as PerformanceEntry] : []);
    try {
      const { rerender } = render(<Alert key="a" tone="bad" title="Refused" />);
      assert.ok(screen.queryByRole("alert") === null);
      shown = true;
      rerender(<Alert key="b" tone="bad" title="Refused" />);
      assert.ok(screen.getByRole("alert"));
    } finally {
      performance.getEntriesByName = getEntriesByName;
      if (types) Object.defineProperty(PerformanceObserver, "supportedEntryTypes", types);
    }
  });

  it("closes first and tells the app after, and hands the focus on", async () => {
    const seen: boolean[] = [];
    const App = (): ReactNode => {
      const [there, setThere] = useState(true);
      return (
        <>
          <a href="#before">Before</a>
          {there ? (
            <Alert
              title="Gale"
              labels={{ close: "Shut it" }}
              onOpenChange={(open) => {
                seen.push(open);
                setThere(open);
              }}
            />
          ) : null}
          <a href="#after">After</a>
        </>
      );
    };
    const { unmount } = render(<App />);
    const close = screen.getByRole("button", { name: "Shut it" });
    close.focus();
    fireEvent.click(close);
    assert.deepEqual(seen, []);
    assert.ok(document.activeElement === screen.getByRole("link", { name: "After" }));
    await waitFor(() => assert.ok(document.querySelector(".anwyn-alert") === null));
    assert.deepEqual(seen, [false]);
    unmount();
    // The tests' own short timers end by then. Alert's, which gives the app time to close it, would still be there.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 200)));
    assertClean();
  });

  it("closes by itself when nobody keeps track of it", async () => {
    render(<Alert title="Gale" onOpenChange={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => assert.equal(root().hidden, true));
  });

  it("isn't hidden if the app keeps it open", async () => {
    const { unmount } = render(<Alert title="Gale" open onOpenChange={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await settle();
    assert.equal(root().hidden, false);
    unmount();
    assertClean();
  });
});

describe("Banner", () => {
  beforeEach(() => {
    resetStubs();
    localStorage.clear();
  });
  afterEach(cleanup);

  it("stays closed once it was closed, until the message is another", async () => {
    const { unmount } = render(<Banner title="Gale" remember="gale" />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => assert.equal(root().hidden, true));
    assert.equal(localStorage.getItem("gale"), "closed");
    unmount();
    const { rerender } = render(<Banner title="Gale" remember="gale" />);
    assert.equal(root().hidden, true);
    rerender(<Banner title="Snow" remember="snow" />);
    assert.equal(root().hidden, false);
  });

  it("takes over from a server that didn't know, without a word", () => {
    localStorage.setItem("gale", "closed");
    const banner = <Banner title="Gale" remember="gale" />;
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(banner);
    root().hidden = true; // The script has run.
    const errors: unknown[] = [];
    render(banner, { container: box, hydrate: true, onRecoverableError: (error) => errors.push(error) });
    assert.deepEqual(errors, []);
    assert.equal(root().hidden, true);
    assert.ok(box.querySelector("script") === null);
    box.remove();
  });
});
