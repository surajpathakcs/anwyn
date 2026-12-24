import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef, StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { assertClean, resetStubs } from "../../test/stubs";
import { Form, FormButton, FormStep, FormSummary } from "./index";
import type { FormProps } from "./types";

const get = (selector: string): HTMLInputElement => {
  const el = document.querySelector<HTMLInputElement>(selector);
  assert.ok(el, selector);
  return el;
};
const type = (selector: string, value: string): void => {
  fireEvent.change(get(selector), { target: { value } });
};
const press = (name: string | RegExp): void => {
  fireEvent.click(screen.getByRole("button", { name }));
};
const notes = (): (string | null)[] => [...document.querySelectorAll(".anwyn-form-note")].map((el) => el.textContent);
const summary = (): string =>
  [...document.querySelectorAll(".anwyn-form-summary")].map((el) => el.textContent).join("");

function Ask(props: Partial<FormProps>) {
  return (
    <Form onSubmit={() => undefined} {...props}>
      <label>
        Name
        <input name="name" required aria-describedby="about" />
      </label>
      <span id="about">As on your card</span>
      <label htmlFor="mail">Email</label>
      <input id="mail" name="email" type="email" required />
      <FormButton>Send</FormButton>
    </Form>
  );
}
const fill = (): void => {
  type('[name="name"]', "Ann");
  type('[name="email"]', "ann@example.com");
};

describe("Form", () => {
  beforeEach(() => {
    resetStubs();
    sessionStorage.clear();
  });
  afterEach(cleanup);

  it("judges a field when it's left after a change, then on every change", () => {
    render(<Ask />);
    const name = get('[name="name"]');
    fireEvent.blur(name);
    assert.deepEqual(notes(), []);
    type('[name="name"]', "A");
    type('[name="name"]', "");
    assert.deepEqual(notes(), []);
    fireEvent.blur(name);
    assert.equal(notes().length, 1);
    assert.equal(name.getAttribute("aria-invalid"), "true");
    assert.match(name.getAttribute("aria-describedby") ?? "", /^about \S+-note-name$/);
    assert.ok(name.closest("label")?.nextElementSibling?.matches(".anwyn-form-note"));
    assert.equal(summary(), "");
    type('[name="name"]', "Ann");
    assert.deepEqual(notes(), []);
    assert.equal(name.getAttribute("aria-describedby"), "about");
    assert.equal(name.hasAttribute("aria-invalid"), false);
  });

  it("takes you to the first mistake and lists them all", async () => {
    let sends = 0;
    render(
      <StrictMode>
        <Ask
          onSubmit={() => {
            sends++;
          }}
          check={() => ({ other: "Something else" })}
        />
      </StrictMode>,
    );
    press("Send");
    await waitFor(() => assert.ok(document.activeElement === get('[name="name"]')));
    assert.equal(notes().length, 2);
    assert.match(summary(), /3 things to look at.*Name.*Email.*Something else/);
    press(/^Email/);
    assert.ok(document.activeElement === get('[name="email"]'));
    assert.equal(sends, 0);
  });

  it("shows the server's errors until the field changes", async () => {
    render(<Ask onSubmit={() => Promise.resolve({ email: "Already here" })} />);
    fill();
    press("Send");
    await waitFor(() => assert.deepEqual(notes(), ["Already here"]));
    assert.ok(document.activeElement === get('[name="email"]'));
    type('[name="name"]', "Anne");
    assert.deepEqual(notes(), ["Already here"]);
    type('[name="email"]', "anne@example.com");
    assert.deepEqual(notes(), []);
  });

  it("says so when sending is rejected, and offers again", async () => {
    render(<Ask onSubmit={() => Promise.reject(new Error("no"))} />);
    fill();
    press("Send");
    await waitFor(() => assert.ok(screen.getByRole("button", { name: "Try again" })));
    assert.match(summary(), /didn't send/);
  });

  it("can't send twice, and gives way to what's sent", async () => {
    let sends = 0;
    let done = (): void => undefined;
    const ref = createRef<HTMLFormElement>();
    render(
      <StrictMode>
        <Ask
          ref={ref}
          sent={<p>Thank you</p>}
          onSubmit={() => {
            sends++;
            return new Promise<void>((resolve) => (done = resolve));
          }}
        />
      </StrictMode>,
    );
    fill();
    press("Send");
    const button = screen.getByRole("button", { name: "Sending" });
    assert.equal(button.getAttribute("aria-disabled"), "true");
    fireEvent.click(button);
    assert.ok(ref.current);
    fireEvent.submit(ref.current);
    assert.equal(sends, 1);
    done();
    await waitFor(() => assert.ok(screen.getByText("Thank you")));
    assert.ok(document.activeElement === get(".anwyn-form-sent"));
    assert.equal(document.querySelector("input"), null);
  });

  it("goes by steps, judging each, and back to an earlier mistake", async () => {
    let got: FormData | undefined;
    render(
      <StrictMode>
        <Form
          onSubmit={(data) => {
            got = data;
          }}
          check={(data) => (data.get("b") === "no" && data.get("a") === "x" ? { a: "Hm" } : {})}
        >
          <FormStep title="One">
            <input name="a" required />
          </FormStep>
          <FormStep title="Two">
            <input name="b" />
            <FormButton>Send</FormButton>
          </FormStep>
        </Form>
      </StrictMode>,
    );
    const steps = (): boolean[] => [...document.querySelectorAll("fieldset")].map((el) => el.hidden);
    press("Next");
    assert.deepEqual(steps(), [false, true]);
    assert.equal(notes().length, 1);
    type('[name="a"]', "x");
    fireEvent.keyDown(get('[name="a"]'), { key: "Enter" });
    assert.deepEqual(steps(), [true, false]);
    assert.ok(screen.getByText("Step 2 of 2"));
    press("Back");
    assert.deepEqual(steps(), [false, true]);
    press("Next");
    type('[name="b"]', "no");
    press("Send");
    await waitFor(() => assert.deepEqual(steps(), [false, true]));
    assert.ok(document.activeElement === get('[name="a"]'));
    assert.equal(got, undefined);
    type('[name="a"]', "y");
    press("Next");
    type('[name="b"]', "yes");
    press("Send");
    await waitFor(() => assert.equal(got?.get("a"), "y"));
  });

  it("remembers what may be remembered, until it's sent", async () => {
    const make = () => (
      <StrictMode>
        <Form onSubmit={() => undefined} remember="t">
          <input name="who" />
          <input name="key" type="password" />
          <input name="dog" type="checkbox" />
          <input name="size" type="radio" value="s" defaultChecked />
          <input name="size" type="radio" value="l" />
          <FormButton>Send</FormButton>
        </Form>
      </StrictMode>
    );
    const first = render(make());
    type('[name="who"]', "Ann");
    type('[name="key"]', "secret");
    fireEvent.click(get('[name="dog"]'));
    fireEvent.click(get('[value="l"]'));
    first.unmount();
    assert.ok(!sessionStorage.getItem("anwyn-form:t")?.includes("secret"));
    render(make());
    assert.equal(get('[name="who"]').value, "Ann");
    assert.equal(get('[name="key"]').value, "");
    assert.equal(get('[name="dog"]').checked, true);
    assert.equal(get('[value="l"]').checked, true);
    press("Send");
    await waitFor(() => assert.equal(sessionStorage.getItem("anwyn-form:t"), null));
  });

  it("moves the page to a mistake only when it can't be seen", () => {
    let scrolls = 0;
    render(<Ask />);
    const field = get('[name="name"]');
    field.scrollIntoView = () => {
      scrolls++;
    };
    field.getBoundingClientRect = () => new DOMRect(0, 300, 200, 40);
    press("Send");
    assert.equal(scrolls, 0);
    assert.ok(document.activeElement === field);
    field.getBoundingClientRect = () => new DOMRect(0, -300, 200, 40);
    press("Send");
    assert.equal(scrolls, 1);
  });

  it("leaves the focus with someone who has gone elsewhere, and still tells them", async () => {
    for (const answer of [{ name: "Taken" }, undefined]) {
      let reply: (answer: Record<string, string> | undefined) => void = () => undefined;
      render(
        <>
          <Ask onSubmit={() => new Promise((resolve) => (reply = resolve))} sent={<p>Thanks</p>} />
          <a href="#other">Other</a>
        </>,
      );
      fill();
      press("Send");
      const other = screen.getByRole("link");
      other.focus();
      reply(answer);
      const heard = answer ? /1/ : /sent/i;
      await waitFor(() => assert.match(document.querySelector("form > [role=status]")?.textContent ?? "", heard));
      assert.ok(document.activeElement === other);
      cleanup();
    }
  });

  it("shows its line once, above a button of your own", () => {
    render(
      <Form onSubmit={() => undefined}>
        <input name="name" required aria-label="Name" />
        <FormSummary />
        <button>Go</button>
      </Form>,
    );
    press("Go");
    assert.equal(document.querySelectorAll(".anwyn-form-summary").length, 1);
    assert.match(summary(), /1 thing to look at/);
    assert.equal(document.querySelector(".anwyn-form-summary")?.nextElementSibling?.textContent, "Go");
  });

  it("leaves a field with its own words alone, and leaves nothing behind", () => {
    const { unmount } = render(
      <Form onSubmit={() => undefined}>
        {({ errors }) => (
          <>
            <input name="own" required aria-invalid={errors.own ? true : undefined} />
            <input name="plain" required />
            <FormButton>Send</FormButton>
          </>
        )}
      </Form>,
    );
    press("Send");
    assert.equal(notes().length, 1);
    assert.equal(get('[name="own"]').hasAttribute("aria-describedby"), false);
    unmount();
    assertClean();
  });
});
