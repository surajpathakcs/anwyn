import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { NumberField, TextArea } from "./index";

const spin = (): HTMLInputElement => screen.getByRole<HTMLInputElement>("spinbutton");
const hidden = (): string | undefined => document.querySelector<HTMLSelectElement>("[name]")?.value;

describe("NumberField", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("steps by key and button, inside its limits, and cleans up", () => {
    const seen: (number | null)[] = [];
    const ref = createRef<HTMLInputElement>();
    const { unmount } = render(
      <StrictMode>
        <NumberField
          ref={ref}
          label="Guests"
          name="guests"
          defaultValue={2}
          min={1}
          max={6}
          onValueChange={(v) => seen.push(v)}
        />
      </StrictMode>,
    );
    assert.ok(ref.current === spin());
    fireEvent.keyDown(spin(), { key: "ArrowUp" });
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    fireEvent.keyDown(spin(), { key: "End" });
    fireEvent.keyDown(spin(), { key: "PageDown" });
    assert.deepEqual(seen, [3, 4, 6, 1]);
    assert.equal(hidden(), "1");
    fireEvent.pointerDown(screen.getByRole("button", { name: "More" }), { button: 0 });
    assert.equal(spin().value, "2");
    unmount();
    assertClean();
  });

  it("tidies what was typed, and goes back from nonsense", () => {
    render(
      <NumberField label="Deposit" name="deposit" locale="de-DE" format={{ minimumFractionDigits: 2 }} max={5000} />,
    );
    fireEvent.change(spin(), { target: { value: "1234,5" } });
    fireEvent.keyDown(spin(), { key: "Enter" });
    assert.equal(spin().value, "1.234,50");
    assert.equal(hidden(), "1234.5");
    fireEvent.change(spin(), { target: { value: "plenty" } });
    fireEvent.blur(spin());
    assert.equal(spin().value, "1.234,50");
    fireEvent.change(spin(), { target: { value: "9000" } });
    fireEvent.blur(spin());
    assert.equal(hidden(), "5000");
  });

  it("drags one step for each 8 px, and a plain press focuses", () => {
    render(<NumberField label="Nights" defaultValue={3} />);
    const label = screen.getByText("Nights");
    fireEvent.pointerDown(label, { button: 0, clientX: 100 });
    fireEvent.pointerMove(document, { clientX: 117 });
    fireEvent.pointerMove(document, { clientX: 125, shiftKey: true });
    fireEvent.pointerUp(document);
    assert.equal(spin().value, "15");
    fireEvent.pointerDown(spin(), { button: 0 });
    fireEvent.pointerUp(document);
    assert.ok(document.activeElement === spin());
  });

  it("loses no step when several come before the page is drawn again", () => {
    const App = (): ReactElement => {
      const [value, setValue] = useState<number | null>(2);
      return <NumberField label="Guests" value={value} onValueChange={setValue} />;
    };
    render(<App />);
    fireEvent.pointerDown(screen.getByText("Guests"), { button: 0, clientX: 100 });
    act(() => {
      for (const clientX of [108, 116, 124])
        document.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX }));
    });
    assert.equal(spin().value, "5");
  });

  it("stays where value says, and ignores the wheel", () => {
    render(<NumberField label="Nights" value={3} />);
    fireEvent.keyDown(spin(), { key: "ArrowUp" });
    fireEvent.wheel(spin(), { deltaY: -100 });
    assert.equal(spin().value, "3");
  });

  it("goes back with the form, and is invalid when required and empty", () => {
    render(
      <form aria-label="Stay">
        <NumberField label="Guests" name="guests" defaultValue={2} />
        <NumberField label="Nights" required />
      </form>,
    );
    const [guests, nights] = screen.getAllByRole<HTMLInputElement>("spinbutton") as [
      HTMLInputElement,
      HTMLInputElement,
    ];
    assert.equal(nights.validity.customError, true);
    fireEvent.keyDown(guests, { key: "ArrowUp" });
    fireEvent.reset(screen.getByRole("form"));
    assert.equal(guests.value, "2");
  });

  it("tells its form of each new number once, and not of a reset", () => {
    render(
      <StrictMode>
        <form>
          <NumberField label="Guests" name="guests" defaultValue={2} />
        </form>
      </StrictMode>,
    );
    const heard = hear();
    fireEvent.keyDown(spin(), { key: "ArrowUp" });
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    fireEvent.change(spin(), { target: { value: "7" } });
    fireEvent.blur(spin());
    fireEvent.reset(spin().form ?? spin());
    assert.equal(hidden(), "2");
    assert.deepEqual(heard, ["guests=3", "guests=4", "guests=7"]);
  });
});

describe("TextArea", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("counts only near the end, says it at the marks, and cleans up", () => {
    const { unmount } = render(
      <StrictMode>
        <TextArea label="Note" count maxLength={100} />
      </StrictMode>,
    );
    const count = (): Element | null => document.querySelector(".anwyn-field-count");
    const said = (): string => document.querySelector('[aria-live="polite"][style]')?.textContent ?? "";
    const type = (n: number): void =>
      void fireEvent.input(screen.getByRole("textbox"), {
        target: { value: "a".repeat(n) },
      });
    type(80);
    assert.equal(count()?.hasAttribute("data-anwyn-near"), false);
    assert.equal(said(), "20 left");
    type(81);
    assert.equal(count()?.hasAttribute("data-anwyn-near"), true);
    assert.equal(said(), "20 left");
    type(100);
    assert.equal(count()?.hasAttribute("data-anwyn-full"), true);
    assert.equal(said(), "0 left");
    unmount();
    assertClean();
  });

  it("counts again after a form reset", async () => {
    render(
      <form>
        <TextArea label="Note" count maxLength={10} defaultValue="hello" />
      </form>,
    );
    const area = screen.getByRole<HTMLTextAreaElement>("textbox");
    fireEvent.input(area, { target: { value: "hello you!" } });
    document.querySelector("form")?.reset();
    await waitFor(() => {
      assert.equal(document.querySelector(".anwyn-field-count")?.textContent, "5 left");
    });
  });
});
