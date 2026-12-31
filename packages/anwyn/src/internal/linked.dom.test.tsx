import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, Suspense, type ComponentPropsWithRef, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Linked } from "./linked";

const Router = (props: ComponentPropsWithRef<"a">): ReactElement => <a data-router="" {...props} />;
const link = (): HTMLElement => screen.getByText("Go").closest("a") ?? document.body;

describe("Linked", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("makes a plain link, or one from a component", () => {
    const { rerender } = render(
      <Linked with="a" href="/a">
        Go
      </Linked>,
    );
    assert.equal(link().getAttribute("href"), "/a");
    rerender(
      <Linked with={Router} href="/b">
        Go
      </Linked>,
    );
    assert.equal(link().dataset.router, "");
    assert.equal(link().getAttribute("href"), "/b");
    assertClean();
  });

  it("copies an element, keeping its own props and joining the rest", () => {
    const theirs = createRef<HTMLAnchorElement>();
    const ours = createRef<HTMLAnchorElement>();
    const element = (
      <Router ref={theirs} href="/own" className="own" style={{ color: "red", top: 1 }} target="_blank" />
    );
    render(
      <Linked with={element} ref={ours} className="ours" style={{ top: 2 }}>
        Go
      </Linked>,
    );
    assert.equal(link().getAttribute("href"), "/own");
    assert.equal(link().getAttribute("target"), "_blank");
    assert.equal(link().className, "own ours");
    assert.equal(link().style.color, "red");
    assert.equal(link().style.top, "2px");
    assert.equal(theirs.current, link());
    assert.equal(ours.current, link());
    assertClean();
  });

  it("gives a copied element the address it's asked for", () => {
    render(
      <Linked with={<Router href="/" />} href="/rooms">
        Go
      </Linked>,
    );
    assert.equal(link().getAttribute("href"), "/rooms");
  });

  it("runs both handlers, the element's first, and stops where it prevents", () => {
    const heard: string[] = [];
    const Page = ({ stop }: { stop: boolean }): ReactElement => (
      <Linked
        with={
          <Router
            href="#x"
            onClick={(event) => {
              heard.push("theirs");
              if (stop) event.preventDefault();
            }}
          />
        }
        onClick={() => heard.push("ours")}
      >
        Go
      </Linked>
    );
    const { rerender } = render(<Page stop={false} />);
    fireEvent.click(link());
    assert.deepEqual(heard, ["theirs", "ours"]);
    rerender(<Page stop />);
    fireEvent.click(link());
    assert.deepEqual(heard, ["theirs", "ours", "theirs"]);
  });

  it("adds to a class and style that are functions, as React Router's NavLink has them", () => {
    interface State {
      isActive: boolean;
    }
    interface NavLinkProps {
      to: string;
      className?: (state: State) => string;
      style?: (state: State) => object;
    }
    const NavLink = ({ to, className, style, ...rest }: NavLinkProps): ReactElement => (
      <a {...rest} href={to} className={className?.({ isActive: true })} style={style?.({ isActive: true })} />
    );
    const element = (
      <NavLink to="/nav" className={({ isActive }) => (isActive ? "on" : "off")} style={() => ({ color: "red" })} />
    );
    render(
      <Linked with={element} className="ours" style={{ top: 2 }}>
        Go
      </Linked>,
    );
    assert.equal(link().className, "on ours");
    assert.equal(link().style.color, "red");
    assert.equal(link().style.top, "2px");
    assertClean();
  });

  it("opens an element that arrived wrapped from the server", async () => {
    const payload = Promise.resolve(<Router href="/late" />);
    const wrapped = { $$typeof: Symbol.for("react.lazy"), _payload: payload } as unknown as ReactElement;
    await act(async () => {
      render(
        <Suspense>
          <Linked with={wrapped}>Go</Linked>
        </Suspense>,
      );
      await payload;
    });
    assert.equal(link().getAttribute("href"), "/late");
  });

  it("says what's wrong, and still gives a link, when it's handed something else", (t) => {
    const warn = t.mock.method(console, "warn", () => {});
    const wrong = (<>text</>) as ReactElement;
    render(
      <Linked with={wrong} href="/c">
        Go
      </Linked>,
    );
    assert.equal(link().getAttribute("href"), "/c");
    assert.match(String(warn.mock.calls[0]?.arguments[0]), /`render` takes one element/);
  });
});
