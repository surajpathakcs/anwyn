import assert from "node:assert/strict";
import { afterEach, beforeEach, it, mock } from "node:test";
import { act, cleanup, render, screen } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { Loader } from "./index";

beforeEach(() => mock.timers.enable({ apis: ["setTimeout"] }));
afterEach(() => {
  cleanup();
  mock.timers.reset();
});

const wait = (ms: number) => act(() => mock.timers.tick(ms));
const said = () => screen.getByRole("status").textContent;

it("says nothing for quick work, then its label, then each later word, in any order given", () => {
  const ref = createRef<HTMLSpanElement>();
  render(
    <StrictMode>
      <Loader
        ref={ref}
        className="x"
        label="Saving"
        late={[
          { after: 9000, text: "Nearly there" },
          { after: 4000, text: "Still working" },
        ]}
      />
    </StrictMode>,
  );
  assert.equal(ref.current?.className, "anwyn-loader x");
  wait(299);
  assert.equal(said(), "");
  wait(1);
  assert.equal(said(), "Saving");
  wait(3700);
  assert.equal(said(), "Still working");
  wait(5000);
  assert.equal(said(), "Nearly there");
});

it("isn't set back by a list written again, and ignores a wait no timer can hold", () => {
  const late = () => [
    { after: 1000, text: "Still" },
    { after: Infinity, text: "Never" },
  ];
  const view = render(<Loader late={late()} />);
  wait(1500);
  view.rerender(<Loader late={late()} />);
  assert.equal(said(), "Still");
});
