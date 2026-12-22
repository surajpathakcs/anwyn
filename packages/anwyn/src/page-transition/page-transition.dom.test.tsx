import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { visitFrom } from "./link";
import { PageTransition, type PageTransitionKind } from "./index";

// jsdom runs no CSS animations, so there are never any to wait for.
Element.prototype.getAnimations = () => [];

function Site({ kind, visits }: { kind: PageTransitionKind; visits: string[] }) {
  const [path, setPath] = useState("/");
  return (
    <PageTransition
      className="c"
      data-testid="root"
      path={path}
      kind={kind}
      logo="Logo"
      navigate={(href) => {
        visits.push(href);
        setPath(href);
      }}
    >
      <p>{path}</p>
      <a href="/work?x=1#top">
        <b>Work</b>
      </a>
    </PageTransition>
  );
}

describe("PageTransition", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("only takes over plain clicks on this site's other pages", () => {
    const check = (html: string, extra: Partial<MouseEvent> = {}): string | undefined => {
      document.body.innerHTML = html;
      const target = document.body.querySelector("[data-hit]") ?? document.body.querySelector("a");
      const click = { target, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
      return visitFrom({ ...click, defaultPrevented: false, ...extra }, window.location)?.href;
    };
    assert.equal(check(`<a href="/work?x=1#top"><b data-hit>Work</b></a>`), "/work?x=1#top");
    assert.equal(check(`<a href="/work">x</a>`, { ctrlKey: true }), undefined);
    assert.equal(check(`<a href="/work">x</a>`, { button: 1 }), undefined);
    assert.equal(check(`<a href="/work">x</a>`, { defaultPrevented: true }), undefined);
    assert.equal(check(`<a href="/work" target="_blank">x</a>`), undefined);
    assert.equal(check(`<a href="/work" download>x</a>`), undefined);
    assert.equal(check(`<a href="/work" data-anwyn-page="none">x</a>`), undefined);
    assert.equal(check(`<a href="https://example.com/work">x</a>`), undefined);
    assert.equal(check(`<a href="#part">x</a>`), undefined);
    assert.equal(check(`<a>x</a>`), undefined);
    document.body.innerHTML = "";
  });

  it("just goes there when the browser has no view transitions", () => {
    const visits: string[] = [];
    render(<Site kind="rise" visits={visits} />);
    assert.ok(screen.getByTestId("root").classList.contains("c"));
    const event = fireEvent.click(screen.getByText("Work"));
    assert.equal(event, false); // the browser itself doesn't follow the link
    assert.deepEqual(visits, ["/work?x=1#top"]);
  });

  it("covers the page, changes it underneath, then uncovers it", async () => {
    const visits: string[] = [];
    render(<Site kind="cover" visits={visits} />);
    const seen: string[] = [];
    const watch = new MutationObserver(() => {
      const cover = document.querySelector<HTMLElement>(".anwyn-page-cover");
      seen.push(`${cover?.dataset.phase ?? "none"} ${screen.getByText(/^\//).textContent}`);
    });
    watch.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    await act(async () => {
      fireEvent.click(screen.getByText("Work"));
      await new Promise((r) => setTimeout(r, 50));
    });
    watch.disconnect();
    assert.equal(seen[0], "in /");
    assert.ok(seen.includes("out /work?x=1#top"), seen.join());
    assert.equal(document.querySelector(".anwyn-page-cover"), null);
    assertClean();
  });

  it("simply changes the page with reduced motion", () => {
    setMedia("(prefers-reduced-motion: reduce)", true);
    const visits: string[] = [];
    render(<Site kind="scribble" visits={visits} />);
    fireEvent.click(screen.getByText("Work"));
    assert.equal(visits.length, 1);
    assert.equal(document.querySelector(".anwyn-page-cover"), null);
  });
});
