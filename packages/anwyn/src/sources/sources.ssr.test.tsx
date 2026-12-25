import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToString } from "react-dom/server";
import { Cite, SourceList, Sources } from "./index";

describe("sources on the server", () => {
  it("numbers them in the order of the text, in the list too", () => {
    const html = renderToString(
      <Sources
        items={[
          { id: "a", title: "Rooms" },
          { id: "b", title: "Ferries", href: "https://www.calmac.co.uk/x" },
          { id: "c", title: "Never cited" },
        ]}
      >
        <p>
          One
          <Cite id="b" />, two
          <Cite ids={["b", "a", "gone"]} />, three
          <Cite id="gone" />
        </p>
        <SourceList />
      </Sources>,
    );
    assert.match(html, /aria-label="Source 1: Ferries"/);
    assert.match(html, /aria-label="Sources 1, 2: Ferries; Rooms"/);
    assert.match(html, /Source not found/);
    assert.match(html, /<ol.*Ferries.*calmac\.co\.uk.*Rooms/);
    assert.doesNotMatch(html, /Never cited/);
  });
});
