// Our own controls inside a Form: each must hear, show and forget an error like a native field.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { StrictMode, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { resetStubs, resize, setMedia } from "../../test/stubs";
import { Checkbox, RadioCards } from "../choice/index";
import { Combobox, MultiCombobox } from "../combobox/index";
import { DatePicker, DateRangePicker } from "../date-picker/index";
import { NumberField } from "../fields/index";
import { CodeInput } from "../input/index";
import { Select } from "../select/index";
import { Signature } from "../signature/index";
import { Slider } from "../slider/index";
import { Upload } from "../upload/index";
import { Form, FormButton } from "./index";
import type { FormProps } from "./types";

const options = ["Loft", "Garden"].map((label) => ({ value: label.toLowerCase(), label }));

const settled = (event: () => void): Promise<void> =>
  act(async () => {
    event();
    for (let i = 0; i < 5; i++) await Promise.resolve();
  });
const typed = async (el: HTMLElement, value: string): Promise<void> => {
  await settled(() => void fireEvent.change(el, { target: { value } }));
  await settled(() => void fireEvent.blur(el));
};

interface Case {
  field: (required: boolean) => ReactNode;
  visible: () => HTMLElement;
  /** Puts it right, as a visitor would. */
  fix: (el: HTMLElement) => Promise<void>;
  value?: string;
  /** Whether it can be asked to be required. */
  needs?: boolean;
}

const cases: Record<string, Case> = {
  Select: {
    field: (required) => <Select label="Pick" name="it" required={required} options={options} />,
    visible: () => screen.getByRole("combobox"),
    fix: (el) => settled(() => void fireEvent.keyDown(el, { key: "g" })),
    value: "garden",
    needs: true,
  },
  Combobox: {
    field: (required) => <Combobox label="Pick" name="it" required={required} options={options} />,
    visible: () => screen.getByRole("combobox"),
    fix: async (el) => {
      await settled(() => void fireEvent.change(el, { target: { value: "gar" } }));
      await settled(() => void fireEvent.keyDown(el, { key: "Enter" }));
    },
    value: "garden",
    needs: true,
  },
  MultiCombobox: {
    field: (required) => <MultiCombobox label="Pick" name="it" required={required} options={options} />,
    visible: () => screen.getByRole("combobox"),
    fix: async (el) => {
      await settled(() => void fireEvent.change(el, { target: { value: "gar" } }));
      await settled(() => void fireEvent.keyDown(el, { key: "Enter" }));
    },
    value: "garden",
    needs: true,
  },
  DatePicker: {
    field: (required) => <DatePicker label="Pick" name="it" required={required} />,
    visible: () => screen.getByRole("textbox", { name: "Pick" }),
    fix: (el) => typed(el, "3/1/27"),
    value: "2027-01-03",
    needs: true,
  },
  NumberField: {
    field: (required) => <NumberField label="Pick" name="it" required={required} />,
    visible: () => screen.getByRole("spinbutton"),
    fix: (el) => typed(el, "4"),
    value: "4",
    needs: true,
  },
  CodeInput: {
    field: (required) => <CodeInput label="Pick" name="it" length={4} required={required} />,
    visible: () => screen.getByRole("textbox", { name: "Pick" }),
    fix: (el) => settled(() => void fireEvent.paste(el, { clipboardData: { getData: () => "4829" } })),
    value: "4829",
    needs: true,
  },
  Slider: {
    field: () => <Slider label="Pick" name="it" />,
    visible: () => screen.getByRole("slider"),
    fix: (el) => settled(() => void fireEvent.change(el, { target: { value: "30" } })),
    value: "30",
  },
  Checkbox: {
    field: (required) => <Checkbox label="Pick" name="it" required={required} />,
    visible: () => screen.getByRole("checkbox"),
    fix: (el) => settled(() => void fireEvent.click(el)),
    value: "on",
    needs: true,
  },
  RadioCards: {
    field: (required) => <RadioCards label="Pick" name="it" required={required} options={options} />,
    visible: () => screen.getAllByRole("radio")[0],
    fix: () => settled(() => void fireEvent.click(screen.getAllByRole("radio")[1])),
    value: "garden",
    needs: true,
  },
  Signature: {
    field: (required) => <Signature label="Pick" name="it" required={required} />,
    visible: () => screen.getByRole("group", { name: "Pick" }),
    fix: () => {
      const pad = screen.getByRole("img");
      resize(pad, 500, 200);
      return settled(() => {
        fireEvent.pointerDown(pad, { pointerId: 1, button: 0, clientX: 40, clientY: 100 });
        fireEvent.pointerMove(pad, { pointerId: 1, clientX: 90, clientY: 80 });
        fireEvent.pointerUp(pad, { pointerId: 1, clientX: 160, clientY: 120 });
      });
    },
    needs: true,
  },
  Upload: {
    field: () => <Upload label="Pick" name="it" onUpload={() => Promise.resolve()} />,
    visible: () => screen.getByLabelText("Pick"),
    fix: (el) => settled(() => void fireEvent.change(el, { target: { files: [new File(["a"], "a.txt")] } })),
  },
};

const notes = (): (string | null)[] => [...document.querySelectorAll(".anwyn-form-note")].map((el) => el.textContent);
const send = (): Promise<void> => settled(() => void fireEvent.click(screen.getByRole("button", { name: "Send" })));

function Ask({ children, ...props }: Partial<Omit<FormProps, "children">> & { children: ReactNode }) {
  return (
    <StrictMode>
      <Form onSubmit={() => undefined} {...props}>
        {children}
        <input name="other" aria-label="Other" />
        <FormButton>Send</FormButton>
      </Form>
    </StrictMode>
  );
}

function assertWrong(el: HTMLElement, message: string): void {
  assert.ok(
    document.activeElement === el,
    `focus is on ${document.activeElement?.outerHTML.slice(0, 80) ?? "nothing"}`,
  );
  assert.equal(el.getAttribute("aria-invalid"), "true");
  const said = (el.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id));
  assert.ok(said.some((note) => note?.textContent === message));
}

describe("controls in a Form", () => {
  beforeEach(() => {
    resetStubs();
    sessionStorage.clear();
    setMedia("(prefers-reduced-motion: reduce)", true);
    // jsdom has none of these.
    HTMLElement.prototype.showPopover = () => undefined;
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.getAnimations = () => [];
  });
  afterEach(cleanup);

  for (const [name, { field, visible, fix, value, needs }] of Object.entries(cases)) {
    it(`${name}: goes to a server error, clears it once it's put right, and sends again`, async () => {
      const got: (string | undefined)[] = [];
      render(
        <Ask
          onSubmit={(data) => {
            got.push(data.getAll("it").map(String).join());
            return Promise.resolve(got.length === 1 ? { it: "Not that one" } : undefined);
          }}
        >
          {field(false)}
        </Ask>,
      );
      await send();
      await waitFor(() => assert.deepEqual(notes(), ["Not that one"]));
      assertWrong(visible(), "Not that one");
      await fix(visible());
      assert.deepEqual(notes(), []);
      assert.equal(visible().getAttribute("aria-invalid"), null);
      await send();
      assert.equal(got.length, 2);
      if (value !== undefined) assert.equal(got[1], value);
    });

    if (!needs) continue;
    it(`${name}: goes to it when it's required and empty`, async () => {
      let sends = 0;
      render(
        <Ask
          onSubmit={() => {
            sends += 1;
          }}
        >
          {field(true)}
        </Ask>,
      );
      // Judging another field must not take the focus.
      const other = screen.getByRole("textbox", { name: "Other" });
      other.focus();
      await settled(() => void fireEvent.change(other, { target: { value: "a" } }));
      await settled(() => void fireEvent.blur(other));
      assert.ok(document.activeElement === other);
      await send();
      assert.equal(notes().length, 1);
      assertWrong(visible(), notes()[0] ?? "");
      await fix(visible());
      assert.deepEqual(notes(), []);
      await send();
      assert.equal(sends, 1);
    });
  }

  it("asks for a range's first day above its last", async () => {
    render(
      <Ask onSubmit={() => Promise.resolve()}>
        <DateRangePicker label="Stay" name="stay" required />
      </Ask>,
    );
    await send();
    assert.deepEqual(notes(), ["Choose the first day", "Choose the last day"]);
  });

  it("calls a field in its summary what the visible control is called", async () => {
    render(
      <Ask onSubmit={() => Promise.resolve({ card: "Declined", sig: "Smudged" })}>
        <Select label="Card" aria-label="Pay with" name="card" options={options} />
        <Signature label="Guest" name="sig" />
      </Ask>,
    );
    await send();
    const links = [...document.querySelectorAll(".anwyn-form-summary button")].map((el) => el.textContent);
    assert.deepEqual(links, ["Pay with: Declined", "Guest: Smudged"]);
  });

  it("remembers what was chosen, and tells the app when it puts it back", async () => {
    const seen: string[] = [];
    const make = (watch: boolean) => (
      <Ask remember="t">
        <Select
          label="Room"
          name="room"
          options={options}
          defaultValue="loft"
          onValueChange={(v) => watch && seen.push(v)}
        />
        <MultiCombobox label="Kit" name="kit" options={options} />
        <DatePicker label="Sailing" name="ferry" />
        <DateRangePicker label="Stay" name="stay" />
        <NumberField label="Guests" name="guests" defaultValue={2} />
        <Slider label="Warmth" name="warmth" />
        <Signature label="Guest" name="sig" />
      </Ask>
    );
    const first = render(make(false));
    await settled(() => void fireEvent.keyDown(screen.getByRole("combobox", { name: "Room" }), { key: "g" }));
    await cases.MultiCombobox.fix(screen.getByRole("combobox", { name: "Kit" }));
    await typed(screen.getByRole("textbox", { name: "Sailing" }), "3/1/27");
    await typed(screen.getByRole("textbox", { name: "From" }), "4/1/27");
    await typed(screen.getByRole("textbox", { name: "To" }), "9/1/27");
    await typed(screen.getByRole("spinbutton"), "5");
    await settled(() => void fireEvent.change(screen.getByRole("slider"), { target: { value: "30" } }));
    await cases.Signature.fix(screen.getByRole("group", { name: "Guest" }));
    const form = (): HTMLFormElement => document.querySelector("form") ?? assert.fail();
    const held = [...new FormData(form())].filter(([name]) => name !== "sig");
    assert.ok(!sessionStorage.getItem("anwyn-form:t")?.includes("svg"));
    first.unmount();
    render(make(true));
    await settled(() => undefined);
    assert.deepEqual(
      [...new FormData(form())].filter(([name]) => name !== "sig"),
      held,
    );
    assert.equal(new FormData(form()).get("room"), "garden");
    assert.equal(screen.getByRole("combobox", { name: "Room" }).textContent, "Garden");
    assert.equal(seen.at(-1), "garden");
  });
});
