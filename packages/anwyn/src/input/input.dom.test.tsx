import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hear } from "../../test/hear";
import { assertClean, resetStubs } from "../../test/stubs";
import { CodeInput, Input } from "./index";

describe("Input", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  it("gives the root its class, and the input everything else", () => {
    const ref = createRef<HTMLInputElement>();
    const { container, unmount } = render(
      <StrictMode>
        <Input ref={ref} className="c" label="Name" name="guest" hint="As on the door" />
      </StrictMode>,
    );
    assert.equal((container.firstChild as HTMLElement).className, "anwyn-input c");
    assert.equal(ref.current, screen.getByRole("textbox", { name: "Name" }));
    assert.equal(ref.current.name, "guest");
    assert.equal(ref.current.getAttribute("aria-describedby"), document.querySelector(".anwyn-input-hint")?.id);
    unmount();
    assertClean();
  });

  it("keeps the words of an error while it folds away", () => {
    const { rerender } = render(<Input label="Email" error="No @ in it" />);
    const input = screen.getByRole("textbox");
    const described = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    assert.equal(described?.textContent, "No @ in it");
    assert.equal(input.getAttribute("aria-invalid"), "true");
    rerender(<Input label="Email" error={null} />);
    assert.equal(described.textContent, "No @ in it");
    assert.equal(input.getAttribute("aria-invalid"), null);
    assert.equal(input.getAttribute("aria-describedby"), null);
  });

  it("shows and hides a password, with the caret where it was", () => {
    render(<Input label="Password" type="password" defaultValue="heather" />);
    const input = screen.getByLabelText<HTMLInputElement>("Password");
    input.focus();
    input.setSelectionRange(3, 3);
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    assert.equal(input.type, "text");
    assert.equal(input.selectionStart, 3);
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    assert.equal(input.type, "password");
  });

  it("counts only near the end", () => {
    render(<Input label="Name" hint="Short" maxLength={10} />);
    const near = (): boolean => document.querySelector(".anwyn-input-count")?.hasAttribute("data-anwyn-near") ?? false;
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "1234567" } });
    assert.equal(near(), false);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "12345678" } });
    assert.equal(near(), true);
  });
});

describe("CodeInput", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);
  const pasteText = (text: string): void => {
    fireEvent.paste(screen.getByRole("textbox"), { clipboardData: { getData: () => text } });
  };

  it("takes a code with spaces in it, and says when it's whole", () => {
    const seen: string[] = [];
    const whole: string[] = [];
    render(
      <CodeInput label="Code" name="code" onValueChange={(v) => seen.push(v)} onComplete={(v) => whole.push(v)} />,
    );
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Code" });
    input.focus();
    fireEvent.change(input, { target: { value: "4a8" } });
    pasteText("482 913");
    assert.equal(input.value, "482913");
    assert.deepEqual(seen, ["48", "482913"]);
    assert.deepEqual(whole, ["482913"]);
    pasteText("482913");
    assert.equal(whole.length, 1);
  });

  it("holds one cell at a time", () => {
    render(<CodeInput label="Code" defaultValue="123" />);
    const input = screen.getByRole<HTMLInputElement>("textbox");
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Home" });
    assert.deepEqual([input.selectionStart, input.selectionEnd], [0, 1]);
    fireEvent.keyDown(input, { key: "ArrowRight" });
    assert.deepEqual([input.selectionStart, input.selectionEnd], [1, 2]);
  });

  it("stays where value says", () => {
    render(<CodeInput label="Code" value="12" length={4} />);
    pasteText("9999");
    assert.equal(screen.getByRole<HTMLInputElement>("textbox").value, "12");
  });

  it("tells its form of a pasted code", () => {
    const seen: string[] = [];
    const done: string[] = [];
    render(
      <form>
        <CodeInput
          label="Code"
          name="code"
          length={4}
          onValueChange={(code) => seen.push(code)}
          onComplete={(code) => done.push(code)}
        />
      </form>,
    );
    const heard = hear("input");
    fireEvent.focus(screen.getByRole("textbox"));
    fireEvent.paste(screen.getByRole("textbox"), { clipboardData: { getData: () => "48-29" } });
    assert.deepEqual([heard, seen, done], [["code=4829"], ["4829"], ["4829"]]);
  });
});
