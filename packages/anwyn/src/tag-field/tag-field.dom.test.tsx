import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode, useState, type ReactElement } from "react";
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { TagField, type TagFieldProps } from "./index";

const line = (): HTMLInputElement => screen.getByLabelText("Plants", { selector: "input" });
const all = (): string[] => [...document.querySelectorAll("ul .anwyn-tag-words")].map((tag) => tag.textContent);
const tag = (name: string): HTMLElement => screen.getByRole("button", { name });
const marked = (): string | null | undefined => document.querySelector("[data-anwyn-marked]")?.textContent;
const said = (): string | null | undefined => document.querySelector(".anwyn-tag > [aria-live]")?.textContent;
const type = (text: string): boolean => fireEvent.change(line(), { target: { value: text } });
/** On whatever has the focus. */
const key = (name: string, more = {}): boolean =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...more });
const paste = (text: string): void => {
  const event = createEvent.paste(line(), { clipboardData: { getData: () => text } });
  fireEvent(line(), event);
  if (!event.defaultPrevented) type(line().value + text);
};
const start = (props: Partial<TagFieldProps> = {}): void => {
  render(<TagField label="Plants" defaultValue={["moss", "fern"]} {...props} />);
  act(() => line().focus());
};

describe("TagField", () => {
  beforeEach(() => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has none of these.
    HTMLElement.prototype.showPopover = () => undefined;
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  it("gives the root its class and the input the rest, and leaves nothing behind", () => {
    const ref = createRef<HTMLInputElement>();
    const { container, unmount } = render(
      <StrictMode>
        <TagField ref={ref} label="Plants" className="c" inputMode="email" hint="Any" suggestions={["ivy"]} />
      </StrictMode>,
    );
    assert.equal(container.firstElementChild?.className, "anwyn-tag c");
    assert.ok(ref.current === line());
    assert.equal(line().inputMode, "email");
    assert.match(line().getAttribute("aria-describedby") ?? "", /-hint$/);
    fireEvent.keyDown(line(), { key: "ArrowDown" });
    assert.equal(line().getAttribute("aria-expanded"), "true");
    unmount();
    assertClean();
  });

  it("makes tags of a comma, Enter and Tab, and lets Enter and Tab be when there's no text", () => {
    const seen: string[][] = [];
    start({ onValueChange: (value) => seen.push(value) });
    type("ivy,");
    type(" sea  pink ");
    assert.equal(key("Enter"), false);
    type("rush");
    assert.equal(key("Tab"), false);
    assert.deepEqual(all(), ["moss", "fern", "ivy", "sea pink", "rush"]);
    assert.equal(line().value, "");
    assert.equal(key("Tab"), true);
    assert.equal(key("Enter"), true);
    assert.deepEqual(seen.at(-1), all());
    assert.equal(seen.length, 3);
    assert.equal(said(), "rush added");
  });

  it("sorts out a pasted list, and what's wrong stays with its reason", () => {
    const check = (text: string) => (text.includes("!") ? { error: `${text}: no` } : text.toLowerCase());
    start({ check });
    paste("Ivy; b!d, MOSS\nrush");
    assert.deepEqual(all(), ["moss", "fern", "ivy", "rush"]);
    assert.equal(line().value, "b!d");
    assert.equal(line().getAttribute("aria-invalid"), "true");
    assert.equal(line().validationMessage, "b!d: no");
    // The second Tab gets out.
    assert.equal(key("Tab"), true);
    type("bed");
    assert.equal(line().validationMessage, "");
    paste(" rock");
    assert.equal(line().value, "bed rock");
  });

  it("Backspace marks the last tag, then takes it; held down it stops there", () => {
    start();
    key("Backspace", { repeat: true });
    assert.equal(marked(), undefined);
    key("Backspace");
    assert.equal(marked(), "fern");
    assert.equal(said(), "fern. Again to remove it.");
    key("Backspace", { repeat: true });
    assert.deepEqual(all(), ["moss", "fern"]);
    type("x");
    type("");
    assert.equal(marked(), undefined);
    key("Backspace");
    key("Backspace");
    assert.deepEqual(all(), ["moss"]);
    assert.ok(document.activeElement === line());
  });

  it("the arrows walk among the tags, and the focus is never lost", () => {
    start({ defaultValue: ["a", "b", "c"] });
    key("ArrowLeft");
    assert.ok(document.activeElement === tag("c"));
    key("ArrowLeft");
    key("Delete");
    assert.deepEqual(all(), ["a", "c"]);
    assert.ok(document.activeElement === tag("c"));
    key("Backspace");
    assert.ok(document.activeElement === tag("a"));
    key("Delete");
    assert.ok(document.activeElement === line());
    key("z", { ctrlKey: true });
    key("z", { ctrlKey: true });
    assert.deepEqual(all(), ["a", "c"]);
  });

  it("types after the tag you're on, or before the first", () => {
    start();
    key("ArrowLeft");
    key("ArrowLeft");
    key("i");
    assert.ok(document.activeElement === line());
    type("ivy,");
    assert.deepEqual(all(), ["moss", "ivy", "fern"]);
    key("ArrowLeft");
    key("Home");
    key("ArrowLeft");
    type("a,b,");
    assert.deepEqual(all(), ["a", "b", "moss", "ivy", "fern"]);
  });

  it("changes a tag in its place, by F2, a second press or a screen reader's", () => {
    start({ defaultValue: ["a", "b", "c"] });
    act(() => tag("b").focus());
    key("F2");
    assert.equal(line().value, "b");
    assert.deepEqual(all(), ["a", "c"]);
    type("B2");
    key("Enter");
    assert.deepEqual(all(), ["a", "B2", "c"]);
    assert.ok(document.activeElement === tag("B2"));
    fireEvent.click(tag("a"), { detail: 0 });
    type("nothing");
    key("Escape");
    assert.deepEqual(all(), ["a", "B2", "c"]);
    fireEvent.pointerDown(tag("c"));
    fireEvent.click(tag("c"), { detail: 1 });
    assert.equal(line().value, "");
    fireEvent.pointerDown(tag("c"));
    fireEvent.click(tag("c"), { detail: 2 });
    assert.equal(line().value, "c");
    act(() => line().blur());
    assert.deepEqual(all(), ["a", "B2", "c"]);
    act(() => tag("a").focus());
    key("z", { ctrlKey: true });
    assert.deepEqual(all(), ["a", "b", "c"]);
  });

  it("holds to max, and takes twins only when asked", () => {
    start({ max: 3 });
    type("MOSS,");
    assert.equal(said(), "moss is already here");
    type("ivy,rush,");
    assert.deepEqual(all(), ["moss", "fern", "ivy"]);
    assert.equal(line().value, "rush");
    assert.equal(line().validationMessage, "No more than 3.");
    cleanup();
    start({ duplicates: true });
    type("moss,");
    assert.deepEqual(all(), ["moss", "fern", "moss"]);
  });

  it("a word that's being composed is left alone", () => {
    start();
    fireEvent.compositionStart(line());
    fireEvent.input(line(), { target: { value: "か、" }, isComposing: true });
    fireEvent.keyDown(line(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(line(), { key: "Enter", keyCode: 229 });
    assert.deepEqual(all(), ["moss", "fern"]);
    fireEvent.compositionEnd(line());
    assert.deepEqual(all(), ["moss", "fern", "か"]);
  });

  it("nothing is lost when the app says no", () => {
    render(<TagField label="Plants" value={["moss"]} />);
    act(() => line().focus());
    type("ivy");
    key("Enter");
    assert.deepEqual(all(), ["moss"]);
    assert.equal(line().value, "ivy");
    assert.equal(said(), "");
  });

  it("undoes only its own steps, not what the app has changed", () => {
    let set: (value: string[]) => void = () => {};
    function App(): ReactElement {
      const [value, setValue] = useState(["a"]);
      set = setValue;
      return <TagField label="Plants" value={value} onValueChange={(next) => setValue(next.map((x) => x + "."))} />;
    }
    render(<App />);
    act(() => line().focus());
    type("b,");
    assert.deepEqual(all(), ["a.", "b."]);
    act(() => set(["other"]));
    key("z", { ctrlKey: true });
    assert.deepEqual(all(), ["other"]);
  });

  it("keeps its hands on the tag being changed while others go", () => {
    start({ defaultValue: ["ana", "bob", "cat", "dan"] });
    act(() => tag("bob").focus());
    key("F2");
    fireEvent.click(screen.getByRole("button", { name: "Remove ana" }));
    type("Bo");
    act(() => line().blur());
    assert.deepEqual(all(), ["Bo", "cat", "dan"]);
    // The edit is one step, and what went during it another.
    act(() => line().focus());
    key("z", { ctrlKey: true });
    assert.deepEqual(all(), ["bob", "cat", "dan"]);
    key("z", { ctrlKey: true });
    assert.deepEqual(all(), ["ana", "bob", "cat", "dan"]);
  });

  it("goes on with an edit when the app changes other tags, and ends it when that one has gone", () => {
    let set: (value: string[]) => void = () => {};
    function App(): ReactElement {
      const [value, setValue] = useState(["a", "b", "c"]);
      set = setValue;
      return <TagField label="Plants" value={value} onValueChange={setValue} />;
    }
    render(<App />);
    act(() => tag("b").focus());
    key("F2");
    type("bee");
    act(() => set(["new", "a", "b", "c"]));
    assert.equal(line().value, "bee");
    key("Enter");
    assert.deepEqual(all(), ["new", "a", "bee", "c"]);
    key("F2");
    act(() => set(["a", "c"]));
    assert.equal(line().value, "");
    assert.deepEqual(all(), ["a", "c"]);
  });

  it("takes only its own answer for one", () => {
    let set: (value: string[]) => void = () => {};
    function App(): ReactElement {
      const [value, setValue] = useState(["a"]);
      set = setValue;
      return <TagField label="Plants" value={value} />;
    }
    render(<App />);
    act(() => line().focus());
    type("foo");
    key("Enter");
    act(() => set(["a", "b"]));
    assert.equal(line().value, "foo");
    assert.equal(said(), "");
    // Late, but what was asked for.
    key("Enter");
    act(() => set(["a", "b", "foo"]));
    assert.equal(line().value, "");
    assert.equal(said(), "foo added");
  });

  it("cuts and pastes tags where the focus is", () => {
    start({ defaultValue: ["a", "b", "c"] });
    const board = new Map<string, string>();
    const clipboardData = {
      setData: (type: string, text: string) => board.set(type, text),
      getData: (type: string) => board.get(type) ?? "",
    };
    act(() => tag("b").focus());
    fireEvent.cut(tag("b"), { clipboardData });
    assert.deepEqual(all(), ["a", "c"]);
    assert.ok(document.activeElement === tag("a"));
    fireEvent.paste(tag("a"), { clipboardData });
    assert.deepEqual(all(), ["a", "b", "c"]);
    assert.ok(document.activeElement === tag("b"));
    board.set("text/plain", "x, y");
    fireEvent.paste(tag("b"), { clipboardData });
    assert.deepEqual(all(), ["a", "b", "x", "y", "c"]);
  });

  it("keeps pasted pieces apart that were turned away, when only a key ends a tag", () => {
    let isStrict = true;
    start({ separators: ["Enter"], check: (tag) => (isStrict && tag !== "ivy" ? { error: "no" } : tag) });
    paste("sea pink\nivy\nred campion");
    assert.equal(line().value, "sea pink, red campion");
    isStrict = false;
    key("Enter");
    assert.deepEqual(all(), ["moss", "fern", "ivy", "sea pink", "red campion"]);
    type("a, b");
    key("Enter");
    assert.equal(all().at(-1), "a, b");
  });

  it("undoes a composed word in one step", () => {
    start();
    type("a");
    fireEvent.compositionStart(line());
    fireEvent.input(line(), { target: { value: "aか" }, isComposing: true });
    fireEvent.input(line(), { target: { value: "aかき" }, isComposing: true });
    fireEvent.compositionEnd(line());
    key("z", { ctrlKey: true });
    assert.equal(line().value, "a");
  });

  it("tells a form, is reset with it, and makes a tag of what's left when it's left", () => {
    render(
      <form>
        <TagField label="Plants" name="plants" required defaultValue={["moss"]} />
        <button type="reset">Reset</button>
      </form>,
    );
    const heard = hear();
    act(() => line().focus());
    type("ivy");
    act(() => line().blur());
    key("Backspace");
    assert.deepEqual(heard, ["plants=moss,ivy"]);
    fireEvent.click(screen.getByRole("button", { name: "Remove moss" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove ivy" }));
    assert.equal(line().validationMessage, "Please add at least one.");
    assert.deepEqual(heard.slice(1), ["plants=ivy", "plants="]);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    assert.deepEqual(all(), ["moss"]);
    assert.equal(heard.length, 3);
  });

  it("offers suggestions, and Enter takes the typed words unless one is chosen", () => {
    start({ suggestions: ["Heather", "Moss", "Sea heath"] });
    type("hea");
    const rows = (): string[] => screen.getAllByRole("option", { hidden: true }).map((row) => row.textContent);
    assert.deepEqual(rows(), ["Heather", "Sea heath"]);
    key("Enter");
    type("hea");
    key("ArrowDown");
    key("ArrowDown");
    key("Enter");
    assert.deepEqual(all(), ["moss", "fern", "hea", "Sea heath"]);
  });

  it("can't be changed when it's read-only or disabled", () => {
    start({ readOnly: true });
    assert.equal(screen.queryByRole("button", { name: "Remove moss" }), null);
    key("Backspace");
    key("Backspace");
    act(() => tag("moss").focus());
    key("Delete");
    key("F2");
    assert.deepEqual(all(), ["moss", "fern"]);
    cleanup();
    render(<TagField label="Plants" disabled defaultValue={["moss"]} />);
    assert.ok((tag("Remove moss") as HTMLButtonElement).disabled);
  });
});
