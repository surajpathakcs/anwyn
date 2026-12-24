import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { Rating } from "./index";

const words = ["Poor", "Fair", "Good", "Lovely", "Wonderful"];
const radio = (name: string): HTMLInputElement => screen.getByRole("radio", { name });
const given = (): string | undefined =>
  screen.getAllByRole<HTMLInputElement>("radio").find((one) => one.checked)?.value;

describe("Rating", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("names everything, and passes props and ref to the root", () => {
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(
      <StrictMode>
        <Rating ref={ref} className="c" data-x="1" label="Your stay" words={words} required />
      </StrictMode>,
    );
    assert.equal(ref.current?.className, "anwyn-rating c");
    assert.equal(ref.current.dataset.x, "1");
    assert.equal(screen.getByRole("radiogroup", { name: "Your stay" }).getAttribute("aria-required"), "true");
    assert.ok(radio("1 star, Poor").required);
    assert.ok(radio("4 stars, Lovely"));
    unmount();
    assertClean();
  });

  it("gives, and takes back by press or by key", () => {
    const told: (number | null)[] = [];
    render(
      <form>
        <Rating label="Your stay" name="stay" onValueChange={(value) => told.push(value)} />
      </form>,
    );
    fireEvent.click(radio("4 stars"));
    assert.equal(given(), "4");
    fireEvent.click(radio("4 stars"));
    assert.equal(given(), undefined);
    fireEvent.click(radio("2 stars"));
    fireEvent.keyDown(radio("2 stars"), { key: "Delete" });
    fireEvent.keyDown(radio("2 stars"), { key: "Delete" }); // nothing left
    assert.deepEqual(told, [4, null, 2, null]);
  });

  it("tells a form of both, through React and without", () => {
    const heard: string[] = [];
    render(
      <form onChange={(event) => heard.push(new FormData(event.currentTarget).getAll("stay").map(String).join())}>
        <Rating label="Your stay" name="stay" />
      </form>,
    );
    const natively = hear();
    fireEvent.click(radio("3 stars"));
    fireEvent.click(radio("3 stars"));
    assert.deepEqual(heard, ["3", ""]);
    assert.deepEqual(natively, ["stay=3", "stay="]);
  });

  it("stays where value says, and goes where it's sent", () => {
    const { rerender } = render(<Rating label="Your stay" value={3} />);
    fireEvent.click(radio("5 stars"));
    assert.equal(given(), "3");
    fireEvent.click(radio("3 stars"));
    assert.equal(given(), "3");
    rerender(<Rating label="Your stay" value={null} />);
    assert.equal(given(), undefined);
    rerender(<Rating label="Your stay" value={4.4} half />);
    assert.equal(given(), "4.5");
  });

  it("goes back to the start on a reset, or stays where the app keeps it", () => {
    const Kept = (): ReactElement => {
      const [value, setValue] = useState<number | null>(1);
      return <Rating label="Kept" name="kept" value={value} onValueChange={setValue} />;
    };
    render(
      <form>
        <Rating label="Own" name="own" defaultValue={2} />
        <Kept />
      </form>,
    );
    const form = document.querySelector("form");
    const held = (): string => (form ? new URLSearchParams([...new FormData(form)] as string[][]).toString() : "");
    const [own, kept] = screen.getAllByRole("radio", { name: "5 stars" });
    fireEvent.click(own);
    fireEvent.click(kept);
    assert.equal(held(), "own=5&kept=5");
    act(() => form?.reset());
    assert.equal(held(), "own=2&kept=5");
  });

  it("only to look at, it is one picture that says any part of a star", () => {
    const { rerender } = render(<Rating readOnly label="Harbour House" value={4.3} words={words} />);
    assert.ok(screen.getByRole("img", { name: "Harbour House: 4.3 out of 5, Lovely" }));
    assert.equal(screen.queryByRole("radio"), null);
    rerender(<Rating readOnly label="Harbour House" value={null} labels={{ none: "Noch keine" }} />);
    assert.ok(screen.getByRole("img", { name: "Harbour House: Noch keine" }));
  });
});
