import assert from "node:assert/strict";
import { it } from "node:test";
import { renderToString } from "react-dom/server";
import { Form, FormButton, FormStep } from "./index";

it("Form on the server keeps every step, shows the first and judges nothing", () => {
  const html = renderToString(
    <Form onSubmit={() => undefined} remember="x" sent={<p>Thank you</p>}>
      {({ status }) => (
        <>
          <FormStep title="You">
            <input name="a" required />
          </FormStep>
          <FormStep title="Stay">
            <input name="b" />
            <FormButton>Send {status}</FormButton>
          </FormStep>
        </>
      )}
    </Form>,
  );
  assert.match(html, /noValidate=""/i);
  assert.match(html, /data-anwyn-theme="auto"/);
  assert.match(html, /Step 1 of 2/);
  assert.equal(html.match(/<fieldset/g)?.length, 2);
  assert.equal(html.match(/<fieldset[^>]*hidden=""/g)?.length, 1);
  assert.match(html, />Next</);
  assert.ok(!html.includes("Thank you") && !html.includes("aria-invalid"));
});
