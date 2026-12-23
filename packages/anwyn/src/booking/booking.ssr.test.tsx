import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Booking } from "./index";

const props = {
  slots: ["2027-03-02T09:00:00Z", "2027-03-02T10:00:00Z"],
  duration: 30,
  title: "Introductory call",
  onBook: () => Promise.resolve(),
};

describe("Booking on the server", () => {
  it("shows the first free month in UTC, with no today", () => {
    const html = renderToString(
      <Booking {...props}>
        <input name="name" />
      </Booking>,
    );
    assert.match(html, /March 2027/);
    assert.match(html, /2 times free/);
    assert.match(html, /30 min/);
    assert.match(html, /Times in UTC/);
    assert.doesNotMatch(html, /aria-current|<form/);
  });

  it("uses the zone it is given, and takes no slots at all", () => {
    assert.match(renderToString(<Booking {...props} timeZone="Asia/Kathmandu" />), /Kathmandu \(GMT\+5:45\)/);
    assert.match(renderToString(<Booking {...props} slots={[]} />), /anwyn-book/);
  });
});
