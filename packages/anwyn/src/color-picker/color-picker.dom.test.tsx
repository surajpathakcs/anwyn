import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, createRef, useState, type ReactElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, intersect, resetStubs, resize } from "../../test/stubs";
import { ColorField, ColorPicker, type ColorPickerProps } from "./index";

const UNREAD = "That can't be read as a colour. Try one like #a8452f.";

const slider = (name: string): HTMLInputElement => screen.getByRole("slider", { name });
const typed = (name = "Door"): HTMLInputElement => screen.getByRole("textbox", { name });
const type = (field: HTMLInputElement, value: string): void => {
  fireEvent.change(field, { target: { value } });
  fireEvent.keyDown(field, { key: "Enter" });
};

/** A picker that keeps what it said. */
function heard(): { changes: string[]; commits: string[]; props: Partial<ColorPickerProps> } {
  const changes: string[] = [];
  const commits: string[] = [];
  return {
    changes,
    commits,
    props: { onValueChange: (v) => changes.push(v), onValueCommitted: (v) => commits.push(v) },
  };
}

describe("ColorPicker", () => {
  beforeEach(() => {
    resetStubs();
    // jsdom hides a popover and has no way to show it, and nothing hidden takes the focus.
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      this.removeAttribute("popover");
    };
    HTMLElement.prototype.hidePopover = () => undefined;
  });
  afterEach(async () => {
    cleanup();
    // jsdom answers a change of focus with a timer of its own.
    await new Promise((done) => setTimeout(done, 20));
    assertClean();
  });

  it("passes everything else to its root", () => {
    const ref = createRef<HTMLDivElement>();
    render(<ColorPicker label="Door" ref={ref} className="mine" style={{ width: 200 }} data-x="1" />);
    const root = screen.getByRole("group", { name: "Door" });
    assert.ok(ref.current === root);
    assert.equal(root.className, "anwyn-color mine");
    assert.equal(root.style.width, "200px");
    assert.equal(root.dataset.x, "1");
    assert.equal(typed().value, "#a8452f");
  });

  it("moves by keys, reads the slider that moved, and commits when the key is let go", () => {
    const { changes, commits, props } = heard();
    render(<ColorPicker label="Door" defaultValue="#ff0000" {...props} />);
    slider("Saturation").focus();
    fireEvent.keyDown(slider("Saturation"), { key: "ArrowLeft", shiftKey: true });
    assert.equal(slider("Saturation").getAttribute("aria-valuetext"), "Saturation 90%, brightness 100%, Bright red");
    assert.deepEqual([changes, commits], [["#ff1919"], []]);
    fireEvent.keyUp(slider("Saturation"), { key: "ArrowLeft" });
    assert.deepEqual(commits, ["#ff1919"]);
    fireEvent.keyDown(slider("Saturation"), { key: "ArrowDown" });
    assert.ok(document.activeElement === slider("Brightness"));
    assert.equal(slider("Brightness").value, "99");
    assert.equal(slider("Saturation").tabIndex, -1);
    fireEvent.keyDown(slider("Hue"), { key: "End" });
    assert.equal(slider("Hue").value, "360");
  });

  it("keeps its hue through black, also when the app holds the value", () => {
    function Held(): ReactElement {
      const [value, setValue] = useState("#3f6b4f");
      return <ColorPicker label="Door" value={value} onValueChange={setValue} />;
    }
    render(<Held />);
    const hue = slider("Hue").value;
    slider("Brightness").focus();
    fireEvent.keyDown(slider("Brightness"), { key: "Home" });
    assert.equal(typed().value, "#000000");
    assert.equal(slider("Hue").value, hue);
    fireEvent.keyDown(slider("Brightness"), { key: "End" });
    assert.equal(slider("Hue").value, hue);
    assert.notEqual(typed().value, "#ffffff");
  });

  it("stays as the app says, and follows it", () => {
    const { changes, props } = heard();
    const view = render(<ColorPicker label="Door" value="#ff0000" {...props} />);
    type(typed(), "#00ff00");
    assert.deepEqual(changes, ["#00ff00"]);
    assert.equal(typed().value, "#ff0000");
    view.rerender(<ColorPicker label="Door" value="rgb(0 0 255)" {...props} />);
    assert.equal(typed().value, "#0000ff");
    assert.equal(slider("Hue").value, "240");
  });

  it("follows a drag, commits once at the end, and goes back when it's called off", () => {
    const { changes, commits, props } = heard();
    const { container } = render(<ColorPicker label="Door" defaultValue="#ff0000" {...props} />);
    const square = container.querySelector<HTMLElement>(".anwyn-color-square");
    assert.ok(square);
    resize(square, 100, 100);
    const at = (x: number, y: number) => ({ pointerId: 1, buttons: 1, clientX: x, clientY: y });
    fireEvent.pointerDown(square, { ...at(50, 0), button: 0 });
    fireEvent.pointerMove(window, at(0, 50));
    fireEvent.pointerMove(window, at(-40, 200));
    assert.deepEqual([changes, commits], [["#ff8080", "#808080", "#000000"], []]);
    fireEvent.pointerUp(window, at(-40, 200));
    assert.deepEqual(commits, ["#000000"]);

    fireEvent.pointerDown(square, { ...at(100, 0), button: 0 });
    assert.equal(typed().value, "#ff0000");
    fireEvent.pointerCancel(window, at(100, 0));
    assert.equal(typed().value, "#000000");
    assert.equal(commits.length, 1);
    fireEvent.pointerMove(window, at(50, 0));
    assert.equal(typed().value, "#000000", "it no longer follows");
    resetStubs(); // they can't see listeners that an AbortSignal took away
  });

  it("reads what is typed in any spelling, and keeps what it can't read", () => {
    const { commits, props } = heard();
    render(<ColorPicker label="Door" {...props} />);
    type(typed(), "hsl(120, 100%, 50%)");
    assert.equal(typed().value, "#00ff00");
    fireEvent.change(typed(), { target: { value: "0000ff" } });
    fireEvent.blur(typed());
    assert.equal(typed().value, "#0000ff");
    assert.deepEqual(commits, ["#00ff00", "#0000ff"]);
    fireEvent.change(typed(), { target: { value: "blurple" } });
    assert.equal(typed().validationMessage, UNREAD);
    assert.equal(screen.getByRole("status").textContent, "", "nothing is said while they type");
    fireEvent.blur(typed());
    assert.equal(typed().value, "blurple");
    assert.equal(screen.getByRole("status").textContent, UNREAD);
    fireEvent.keyDown(typed(), { key: "Escape" });
    assert.equal(typed().value, "#0000ff");
    assert.equal(typed().validity.valid, true);
    type(typed(), "");
    assert.equal(typed().validity.valid, false);
    assert.equal(commits.length, 2);
  });

  it("forgets what was typed once the colour comes from elsewhere", () => {
    render(<ColorPicker label="Door" swatches={["#a8452f", "#ffffff"]} />);
    for (const at of [0, 1]) {
      type(typed(), "#12");
      fireEvent.click(screen.getAllByRole("radio")[at]);
      assert.equal(typed().value, ["#a8452f", "#ffffff"][at]);
      assert.equal(typed().validity.valid, true);
    }
  });

  it("takes the typing back on Escape", () => {
    const { changes, commits, props } = heard();
    render(<ColorPicker label="Door" defaultValue="#ff0000" {...props} />);
    fireEvent.change(typed(), { target: { value: "#fff" } });
    fireEvent.change(typed(), { target: { value: "#fff0" } });
    fireEvent.change(typed(), { target: { value: "#fff00" } });
    fireEvent.keyDown(typed(), { key: "Escape" });
    assert.equal(typed().value, "#ff0000");
    assert.deepEqual([changes, commits], [["#ffffff", "#ff0000"], []]);
  });

  it("writes in the format asked for, and leaves alpha out unless it's wanted", () => {
    render(<ColorPicker label="Door" format="rgb" defaultValue="#ff000080" />);
    assert.equal(typed().value, "rgb(255 0 0)");
    assert.ok(screen.queryByRole("slider", { name: "Opacity" }) === null);
    cleanup();
    render(<ColorPicker label="Door" alpha format="rgb" defaultValue="#ff000080" />);
    assert.equal(typed().value, "rgb(255 0 0 / 0.5)");
    assert.equal(slider("Opacity").getAttribute("aria-valuetext"), "50%");
  });

  it("ticks the swatch it's on, and says how words read on it", () => {
    const { container } = render(
      <ColorPicker
        label="Door"
        against="#ffffff"
        swatches={[{ color: "rgb(168 69 47)", label: "Rust" }, "#ffffff", "nonsense"]}
      />,
    );
    const [rust, white, ...others] = screen.getAllByRole("radio");
    assert.equal(others.length, 0);
    assert.equal(rust.getAttribute("aria-checked"), "true");
    assert.equal(container.querySelector(".anwyn-color-contrast")?.textContent, "5.9:1 AA");
    act(() => rust.focus());
    fireEvent.keyDown(rust, { key: "ArrowRight" });
    assert.ok(document.activeElement === white);
    assert.equal(white.getAttribute("aria-label"), "White");
    assert.equal(white.getAttribute("aria-checked"), "true");
    assert.equal(container.querySelector(".anwyn-color-contrast")?.textContent, "1.0:1 Hard to read");
  });

  it("holds its value in a form, and goes back on a reset", async () => {
    const told: string[] = [];
    const { container } = render(
      <form
        onChange={(event) => {
          const { name, value } = event.target as Element as HTMLInputElement;
          if (name) told.push(`${name}=${value}`);
        }}
      >
        <ColorPicker label="Door" name="door" />
      </form>,
    );
    const form = container.querySelector("form");
    assert.ok(form);
    const held = (): unknown => new FormData(form).get("door");
    assert.equal(held(), "#a8452f");
    type(typed(), "#112233");
    assert.equal(held(), "#112233");
    assert.deepEqual(told, ["door=#112233"]);
    // As it's typed: the press on Save that ends the typing would come too late.
    fireEvent.change(typed(), { target: { value: "#445566" } });
    assert.equal(held(), "#445566");
    assert.deepEqual(told, ["door=#112233", "door=#445566"]);
    fireEvent.change(typed(), { target: { value: "#4455" } });
    fireEvent.change(typed(), { target: { value: "#44556" } });
    assert.equal(form.checkValidity(), false);
    told.length = 0;
    act(() => form.reset());
    await waitFor(() => assert.equal(held(), "#a8452f"));
    assert.equal(typed().value, "#a8452f");
    assert.equal(form.checkValidity(), true);
    assert.deepEqual(told, []);
  });

  it("can't be changed while it's disabled", () => {
    render(<ColorPicker label="Door" name="door" disabled swatches={["#fff"]} />);
    for (const el of [...screen.getAllByRole("slider"), typed(), screen.getByRole("radio")])
      assert.equal(el.matches(":disabled"), true);
  });

  it("can't be dragged in a disabled fieldset, and lets go when it's disabled", () => {
    const { changes, commits, props } = heard();
    const both = (disabled: boolean): ReactElement => (
      <fieldset disabled={disabled}>
        <ColorPicker label="Door" defaultValue="#ff0000" {...props} />
      </fieldset>
    );
    const { container, rerender } = render(both(true));
    const square = container.querySelector<HTMLElement>(".anwyn-color-square");
    assert.ok(square);
    resize(square, 100, 100);
    const at = { pointerId: 1, buttons: 1, button: 0, clientX: 50, clientY: 50 };
    fireEvent.pointerDown(square, at);
    assert.deepEqual(changes, []);
    rerender(both(false));
    fireEvent.pointerDown(square, at);
    assert.equal(changes.length, 1);
    rerender(both(true));
    fireEvent.pointerMove(window, { ...at, clientX: 90 });
    fireEvent.pointerUp(window, at);
    assert.equal(typed().value, "#ff0000");
    assert.deepEqual(commits, []);
    resetStubs(); // as above
  });

  it("opens beside its field, and gives the focus back", async () => {
    render(
      <StrictMode>
        <ColorField label="Sign" />
      </StrictMode>,
    );
    const opener = screen.getByRole("button", { name: "Choose: Sign" });
    fireEvent.click(opener);
    assert.ok(screen.getByRole("dialog", { name: "Sign" }));
    assert.ok(document.activeElement === slider("Saturation"));
    fireEvent.keyDown(slider("Saturation"), { key: "Escape" });
    await waitFor(() => assert.ok(screen.queryByRole("dialog") === null));
    assert.ok(document.activeElement === opener);
  });

  it("closes only the picker on Escape, with the focus in the text or nowhere", async () => {
    const seen: boolean[] = [];
    render(
      <div onKeyDown={(event) => seen.push(event.defaultPrevented)}>
        <ColorField label="Sign" />
      </div>,
    );
    const isGone = (): Promise<void> => waitFor(() => assert.ok(screen.queryByRole("dialog") === null));
    const opener = screen.getByRole("button", { name: "Choose: Sign" });
    fireEvent.click(opener);
    const field = typed("Sign");
    act(() => field.focus());
    fireEvent.change(field, { target: { value: "#12" } });
    fireEvent.keyDown(field, { key: "Escape" });
    await isGone();
    assert.ok(document.activeElement === field);
    assert.equal(field.value, "#12");
    assert.deepEqual(seen, [], "nothing around it hears of that one");

    fireEvent.click(opener);
    assert.equal(fireEvent.keyDown(document.body, { key: "Escape" }), false);
    await isGone();
    fireEvent.keyDown(opener, { key: "Escape" });
    assert.deepEqual(seen, [false], "with nothing open it's for what is around it");
  });

  it("closes when its field leaves the view, or is disabled by a fieldset", async () => {
    const both = (disabled: boolean): ReactElement => (
      <fieldset disabled={disabled}>
        <ColorField label="Sign" />
      </fieldset>
    );
    const { container, rerender } = render(both(false));
    const isGone = (): Promise<void> => waitFor(() => assert.ok(screen.queryByRole("dialog") === null));
    const opener = screen.getByRole("button", { name: "Choose: Sign" });
    const box = container.querySelector(".anwyn-color-box");
    assert.ok(box);
    fireEvent.click(opener);
    act(() => intersect(box, true));
    assert.ok(screen.getByRole("dialog"));
    act(() => intersect(box, false));
    await isGone();
    fireEvent.click(opener);
    rerender(both(true));
    await isGone();
  });

  it("can be an empty field, unless it's required", () => {
    render(<ColorField label="Sign" name="sign" required error="We need one" hint="As on the tin." />);
    const field = typed("Sign");
    assert.equal(field.validity.valid, true);
    type(field, "");
    assert.equal(field.value, "");
    assert.equal(field.validationMessage, "Please choose a colour.");
    assert.equal(field.getAttribute("aria-invalid"), "true");
    type(field, "#123");
    assert.equal(field.value, "#112233");
    assert.equal(field.validity.valid, true);
  });
});
