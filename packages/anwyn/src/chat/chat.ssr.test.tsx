import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Chat } from "./chat";
import { Composer } from "./composer";

describe("chat on the server", () => {
  it("renders the messages and the field", () => {
    const html = renderToString(
      <>
        <Chat label="Front desk" messages={[{ id: "1", from: "them", content: "Hello there" }]} />
        <Composer label="Message" onSend={() => {}} />
      </>,
    );
    assert.match(html, /role="log"/);
    assert.match(html, /Hello there/);
    assert.match(html, /<textarea/);
  });
});
