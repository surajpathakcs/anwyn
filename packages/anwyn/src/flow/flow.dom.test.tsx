import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetStubs } from "../../test/stubs";
import { Flow } from "./flow";
import type { FlowLine, FlowProps, FlowStep } from "./types";

afterEach(() => {
  cleanup();
  resetStubs();
});

const steps: FlowStep[] = [
  { id: "ask", title: "Ask", status: "done" },
  { id: "look", title: "Look up", status: "running" },
  { id: "say", title: "Answer" },
];
const lines: FlowLine[] = [
  { from: "ask", to: "look", label: "Yes" },
  { from: "look", to: "say" },
];
const show = (more: Partial<FlowProps> = {}) => render(<Flow label="A run" steps={steps} lines={lines} {...more} />);

describe("Flow", () => {
  it("says what each step is, how it goes, and where it leads", () => {
    show();
    const step = screen.getByRole("group", { name: "Ask, done" });
    assert.equal(step.getAttribute("aria-description"), "Goes to Look up");
    assert.ok(screen.getByText("Yes"));
    // Only to look at, it offers nothing to change.
    assert.deepEqual(
      screen.getAllByRole("button").map((el) => el.getAttribute("aria-label")),
      ["Zoom out", "Zoom in", "Show all of it"],
    );
  });

  it("moves a step with the arrows", () => {
    const places: [string, { x: number; y: number }][] = [];
    show({ onMove: (id, place) => places.push([id, place]) });
    const step = screen.getByRole("group", { name: "Answer" });
    const was = step.style.translate;
    fireEvent.keyDown(step, { key: "ArrowRight" });
    fireEvent.keyDown(step, { key: "ArrowDown", shiftKey: true });
    assert.equal(places.length, 2);
    assert.equal(places[1][1].x, places[0][1].x);
    assert.equal(places[1][1].y - places[0][1].y, 48);
    assert.notEqual(step.style.translate, was);
  });

  it("joins two steps with a press on each, and lets go on Escape", () => {
    const joined: string[] = [];
    show({ onJoin: (from, to) => joined.push(`${from}>${to}`) });
    const handle = screen.getByRole("button", { name: "Join Ask to another step" });
    fireEvent.click(handle);
    assert.match(screen.getByRole("status").textContent, /Choose the step/);
    // One it's joined to already can't be chosen, nor can itself.
    assert.ok(screen.getByRole("group", { name: "Look up, running" }));
    fireEvent.keyDown(screen.getByRole("group", { name: "Look up, running" }), { key: "Enter" });
    assert.deepEqual(joined, []);
    fireEvent.keyDown(screen.getByRole("button", { name: "Answer" }), { key: "Enter" });
    assert.deepEqual(joined, ["ask>say"]);
    assert.equal(screen.getByRole("status").textContent, "Joined Ask to Answer");
    fireEvent.click(handle);
    fireEvent.keyDown(handle, { key: "Escape" });
    fireEvent.click(screen.getByRole("group", { name: "Answer" }));
    assert.equal(joined.length, 1);
  });

  it("takes steps and lines away, and keeps the focus near", () => {
    const gone: string[] = [];
    show({ onRemoveStep: (id) => gone.push(id), onRemoveLine: (line) => gone.push(`${line.from}>${line.to}`) });
    const step = screen.getByRole("group", { name: "Look up, running" });
    step.focus();
    fireEvent.keyDown(step, { key: "Delete" });
    assert.equal(document.activeElement?.getAttribute("aria-label"), "Answer");
    fireEvent.click(screen.getByRole("button", { name: "Remove the line from Ask to Look up" }));
    assert.deepEqual(gone, ["look", "ask>look"]);
  });

  it("leaves out lines to steps that aren't there, and takes a new place from outside", () => {
    const view = show({ lines: [...lines, { from: "say", to: "nowhere" }] });
    assert.equal(view.container.querySelectorAll(".anwyn-flow-lines > path").length, 2);
    view.rerender(<Flow label="A run" steps={[{ ...steps[0], x: 40, y: 50 }, ...steps.slice(1)]} lines={lines} />);
    assert.equal(screen.getByRole("group", { name: "Ask, done" }).style.translate, "40px 50px");
  });
});
