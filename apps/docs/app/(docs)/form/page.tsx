import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { AskDemo, StepsDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "form") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Form">
        A mistake is taken to its field, and sending is something you can see. Press Send with the fields empty.
      </DocHeader>

      <AskDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The browser&apos;s own rules are asked, in its own words. A field is judged when you leave it after changing it,
        or when you send; once wrong, it&apos;s judged as you type, so the error goes the moment it&apos;s right.
      </p>
      <p className={p}>
        It works with our fields and anyone&apos;s. A field that shows its own error says so with <C>aria-invalid</C>.
        For any other, the words are written beneath it.
      </p>

      <Blueprint slug="form">Sent with two things wrong: the line lists them, the first has the focus.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="form" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Form, FormButton } from "anwyn/form";
import "anwyn/form.css";

<Form
  onSubmit={async (data) => {
    const res = await fetch("/ask", { method: "POST", body: data });
    if (res.status === 422) return res.json(); // { email: "Already asked" }
    if (!res.ok) throw new Error();
  }}
  sent={<p>Thank you.</p>}
>
  {({ errors }) => (
    <>
      <Input label="Email" name="email" type="email" required error={errors.email} />
      <textarea name="question" aria-label="Question" required />
      <FormButton>Send</FormButton>
    </>
  )}
</Form>`}</Code>

      <h3 className={h3}>In steps</h3>
      <p className={p}>
        Two or more <C>FormStep</C> children make the form go in steps. Next judges only its own step, nothing typed is
        lost going back, and an error in an earlier step takes you there. Put <C>FormButton</C> in the last one. Steps
        must be the form&apos;s own children (a fragment is fine), not wrapped in another element or component.
      </p>
      <StepsDemo />
      <Code>{`<Form onSubmit={book} check={datesInOrder} remember="booking">
  <FormStep title="When">…</FormStep>
  <FormStep title="Who">…<FormButton>Ask to book</FormButton></FormStep>
</Form>`}</Code>

      <h2 className={h2}>Props</h2>
      <h3 className={h3}>Form</h3>
      <PropsTable
        rows={[
          {
            name: "onSubmit",
            type: "(data: FormData) => Errors | void | Promise<Errors | void>",
            children: "Sends it. Return your server's errors by field name, or nothing when sent. Reject if it failed.",
          },
          {
            name: "check",
            type: "(data: FormData) => Errors",
            optional: true,
            children: "Your own rules, on top of the browser's.",
          },
          {
            name: "children",
            type: "ReactNode | ({ errors, status }) => ReactNode",
            children: 'The fields. status is "idle", "sending", "sent" or "failed".',
          },
          { name: "sent", type: "ReactNode", optional: true, children: "Takes the form's place once it's sent." },
          {
            name: "remember",
            type: "string",
            optional: true,
            children:
              'Keeps what\'s typed in sessionStorage under this name until sent. Never passwords, files, hidden fields or autocomplete="off" or "cc-*".',
          },
          {
            name: "labels",
            type: "Partial<FormLabels>",
            optional: true,
            children: "sending, sent, again, failed, look(count), back, next, step(step, total).",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the <C>form</C>. A form inside a form isn&apos;t supported.
      </p>
      <h3 className={h3}>FormButton and FormStep</h3>
      <PropsTable
        rows={[
          { name: "children", type: "ReactNode", children: "The button's words at rest, or the step's fields." },
          { name: "title", type: "string", children: "FormStep only: the step's name." },
        ]}
      />
      <p className={p}>
        <C>FormButton</C> takes all a button takes, <C>FormStep</C> all a fieldset takes.
      </p>
      <p className={p}>
        To send it with a button of your own, put <C>{"<FormSummary />"}</C> above that button. It&apos;s the line that
        says what is wrong, which FormButton otherwise brings.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-form-colour", light: "#262421", dark: "#eae7df", children: "Words and the button." },
          { name: "--anwyn-form-ink", light: "#fbfaf6", dark: "#1b1a17", children: "Words on the button." },
          { name: "--anwyn-form-quiet", light: "#6a665e", dark: "#a19d94", children: "The step count." },
          {
            name: "--anwyn-form-bed",
            light: "#262421 at 6.5%",
            dark: "#eae7df at 9%",
            children: "The Back button and the step line.",
          },
          { name: "--anwyn-form-error", light: "#a8452f", dark: "#e08a72", children: "Errors." },
          { name: "--anwyn-form-success", light: "#3f6b4f", dark: "#8fbf9c", children: "The button once sent." },
          { name: "--anwyn-form-gap", light: "1em", dark: "1em", children: "Between the fields." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Sending with mistakes moves the focus to the first wrong field. Its error is tied to it with{" "}
        <C>aria-describedby</C>, beside whatever it already had. The line above the button is announced, and each name
        in it is a button to its field. The send button is never disabled, so it keeps the focus while it sends;
        pressing it again does nothing. Steps that are away are hidden and inert. A new step takes the focus and its
        number is announced. Enter in a step means Next.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Widths, heights and steps change at once, the ring holds still, and the tick is simply there.</p>
    </DocPage>
  );
}
