import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { frames, resetStubs, setMedia } from "../../test/stubs";
import { Chat } from "./chat";
import { Composer } from "./composer";

afterEach(cleanup);

describe("Composer", () => {
  it("sends on Enter, but not with Shift or while composing", () => {
    const sent: string[] = [];
    const view = render(<Composer label="Message" onSend={(text) => sent.push(text)} />);
    const field = view.getByRole("textbox") as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: " Any ferries? " } });
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
    fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    assert.deepEqual(sent, []);
    fireEvent.keyDown(field, { key: "Enter" });
    assert.deepEqual(sent, ["Any ferries?"]);
    assert.equal(field.value, "");
  });

  it("stops while busy and does not send", () => {
    let stopped = 0;
    const view = render(
      <Composer label="Message" defaultValue="Hi" busy onSend={() => assert.fail()} onStop={() => stopped++} />,
    );
    fireEvent.keyDown(view.getByRole("textbox"), { key: "Enter" });
    fireEvent.click(view.getByRole("button", { name: "Stop" }));
    assert.equal(stopped, 1);
  });
});

describe("Chat", () => {
  it("announces an answer once, when it is finished", () => {
    const view = render(<Chat label="Desk" messages={[{ id: "1", from: "me", content: "Hi" }]} />);
    const region = (): string => view.container.querySelector('[aria-live="polite"]')?.textContent ?? "";
    assert.equal(region(), "");
    const show = (content: string, status?: "streaming"): void => {
      view.rerender(
        <Chat
          label="Desk"
          messages={[
            { id: "1", from: "me", content: "Hi" },
            { id: "2", from: "them", content, ...(status && { status }) },
          ]}
        />,
      );
    };
    show("Yes, ", "streaming");
    assert.equal(region(), "");
    show("Yes, dogs stay.");
    show("Yes, dogs stay.");
    assert.equal(region(), "Reply: Yes, dogs stay.");
  });

  it("says when a sent message fails later, but not old failures", () => {
    const old = { id: "0", from: "me", content: "Old", status: "failed" } as const;
    const sent = { id: "1", from: "me", content: "Hi" } as const;
    const view = render(<Chat label="Desk" messages={[old]} />);
    const region = (): string => view.container.querySelector('[aria-live="polite"]')?.textContent ?? "";
    assert.equal(region(), "");
    view.rerender(<Chat label="Desk" messages={[old, sent]} />);
    view.rerender(<Chat label="Desk" messages={[old, { ...sent, status: "failed" }]} />);
    assert.equal(region(), "You: HiYou: Hi Not sent.");
  });

  it("shows streamed words at once, with no frames, under reduced motion", () => {
    resetStubs();
    setMedia("(prefers-reduced-motion: reduce)", true);
    const view = render(
      <Chat label="Desk" messages={[{ id: "1", from: "them", content: "Yes they can ", status: "streaming" }]} />,
    );
    assert.equal(view.container.querySelector(".anwyn-chat-body")?.textContent, "Yes they can ");
    assert.equal(frames.pending(), 0);
  });

  it("keeps the dots until there is a word to show, and again after a retry", () => {
    resetStubs();
    const view = render(<Chat label="Desk" messages={[{ id: "1", from: "them", content: "", status: "waiting" }]} />);
    const show = (content: string, status?: "waiting" | "streaming"): void => {
      view.rerender(<Chat label="Desk" messages={[{ id: "1", from: "them", content, ...(status && { status }) }]} />);
    };
    const dots = (): Element | null => view.container.querySelector(".anwyn-chat-dots");
    const first = dots();
    assert.ok(first);
    show("Do", "streaming");
    assert.ok(dots() === first, "the same dots, so that they don't start over");
    setMedia("(prefers-reduced-motion: reduce)", true);
    show("Dogs are ", "streaming");
    assert.equal(dots(), null);
    show("Dogs are ", "waiting");
    assert.ok(dots());
    show("");
    assert.equal(dots(), null);
  });

  it("offers to try a failed message again", () => {
    const tried: string[] = [];
    const view = render(
      <Chat
        label="Desk"
        onRetry={(id) => tried.push(id)}
        messages={[{ id: "7", from: "me", content: "Hi", status: "failed" }]}
      />,
    );
    fireEvent.click(view.getByRole("button", { name: "Try again" }));
    assert.deepEqual(tried, ["7"]);
    assert.ok(document.activeElement === view.getByRole("log"));
  });
});
