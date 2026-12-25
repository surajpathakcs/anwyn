import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Browser, Phone, Tablet } from "./index";

describe("Frames on the server", () => {
  it("are whole, with the page in them", () => {
    assert.equal(typeof document, "undefined");
    const phone = renderToString(<Phone tilt>Hello</Phone>);
    assert.match(phone, /data-anwyn-colour="graphite" data-anwyn-tilt="left" data-anwyn-status="above"/);
    assert.match(phone, />Hello</);
    assert.match(renderToString(<Tablet src="/a.jpg" label="A view" />), /<img src="\/a.jpg" alt="A view"/);
    assert.match(renderToString(<Browser address="x.example" src="/" label="Home" />), /<iframe src="\/" title="Home"/);
  });
});
