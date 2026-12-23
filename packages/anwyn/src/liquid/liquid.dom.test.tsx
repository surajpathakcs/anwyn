import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { assertClean, resetStubs, setMedia } from "../../test/stubs";
import { Liquid } from "./index";

describe("Liquid", () => {
  beforeEach(resetStubs);
  afterEach(cleanup);

  for (const reduced of [false, true])
    it(`stays an ordinary heading ${reduced ? "with reduced motion" : "without WebGL"}, and leaves nothing behind`, () => {
      setMedia("(prefers-reduced-motion: reduce)", reduced);
      const ref = createRef<HTMLElement>();
      const { unmount } = render(<Liquid ref={ref} className="mine" text={"still\nwater"} />);
      assert.equal(ref.current?.className, "anwyn-liquid mine");
      assert.ok(!("liquid" in ref.current.dataset));
      assert.ok(screen.getByRole("heading", { level: 1, name: "still water" }));
      unmount();
      assertClean();
    });
});
