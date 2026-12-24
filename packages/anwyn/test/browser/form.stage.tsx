import { useState, type ReactNode } from "react";
import { Checkbox } from "../../dist/choice.js";
import { Form, FormButton, FormStep } from "../../dist/form.js";
import { Input } from "../../dist/input.js";

const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 600));

/** A question to the house, or with `steps` a booking in two. */
export function Stage({ steps }: { steps?: boolean }): ReactNode {
  const [sends, setSends] = useState(0);
  const send = async (): Promise<void> => {
    setSends((n) => n + 1);
    await wait();
  };
  return (
    <div style={{ paddingBlock: 40 }}>
      {steps ? (
        <Form onSubmit={send} sent={<p>Booked.</p>}>
          <FormStep title="When">
            <input name="from" aria-label="Arriving" required />
          </FormStep>
          <FormStep title="Who">
            <input name="who" aria-label="Your name" required />
            <FormButton>Book</FormButton>
          </FormStep>
        </Form>
      ) : (
        <Form onSubmit={send} sent={<p>Thank you.</p>}>
          {({ errors }) => (
            <>
              <Input label="Your name" name="name" required error={errors.name} />
              <textarea name="question" aria-label="Question" required />
              <Checkbox label="Keep my address" name="keep" />
              <FormButton>Send</FormButton>
            </>
          )}
        </Form>
      )}
      <output>{sends}</output>
    </div>
  );
}
