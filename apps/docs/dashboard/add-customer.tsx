"use client";

import { RadioCards } from "anwyn/choice";
import { Dialog } from "anwyn/dialog";
import { Form, FormButton } from "anwyn/form";
import { Input } from "anwyn/input";
import "anwyn/choice.css";
import "anwyn/dialog.css";
import "anwyn/form.css";
import "anwyn/input.css";
import { addCustomer, plans } from "./data";
import { money } from "./parts";

export function AddCustomer({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Add a customer" text="They get two weeks to try it.">
      {open ? (
        <Form
          onSubmit={async (data) => {
            const problems = await addCustomer(data);
            if (problems) return problems;
            onAdded();
          }}
        >
          {({ errors }) => (
            <>
              <Input label="Business" name="name" required autoComplete="off" error={errors.name} />
              <Input label="Who to write to" name="contact" required autoComplete="off" error={errors.contact} />
              <Input label="Their email" name="email" type="email" required autoComplete="off" error={errors.email} />
              <RadioCards
                label="Plan"
                name="plan"
                defaultValue="clinic"
                options={plans.map(({ id, name, price }) => ({ value: id, label: name, detail: money(price) }))}
              />
              <FormButton>Add customer</FormButton>
            </>
          )}
        </Form>
      ) : null}
    </Dialog>
  );
}
