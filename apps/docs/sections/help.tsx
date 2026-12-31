"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "anwyn/button";
import { Chat, Composer, type ChatMessage } from "anwyn/chat";
import { Markdown } from "anwyn/markdown";
import "anwyn/button.css";
import "anwyn/chat.css";
import "anwyn/markdown.css";

const name = "Help";
const ourHello = "Ask about invoices, reminders or your plan.";
const ourSuggestions = ["How do I change a reminder?", "Can my accountant see everything?"];
const ourEmail = "help@example.com";

export interface HelpTurn {
  role: "user" | "assistant";
  content: string;
}
/** Yields the answer in pieces, as they come. `signal` says when the visitor has stopped it. */
export type HelpAsk = (turns: HelpTurn[], signal: AbortSignal) => AsyncIterable<string>;

/** Sends the conversation to /api/help, which answers with plain text, a little at a time. */
async function* askOurApi(turns: HelpTurn[], signal: AbortSignal): AsyncGenerator<string> {
  const answer = await fetch("/api/help", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ turns }),
    signal,
  });
  if (!answer.ok || !answer.body) throw new Error(`It answered ${answer.status}`);
  const reader = answer.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    yield decoder.decode(value, { stream: true });
  }
}

interface Line {
  id: string;
  role: HelpTurn["role"];
  text: string;
  status?: ChatMessage["status"];
}

/** What has been said so far, without the answers that never came. */
const turnsOf = (lines: readonly Line[]): HelpTurn[] =>
  lines.filter(({ text, status }) => text && !status).map(({ role, text }) => ({ role, content: text }));

function Answer({ text, status }: Pick<Line, "text" | "status">) {
  if (text) return <Markdown text={text} streaming={status === "streaming"} />;
  return status ? null : "Stopped.";
}

export interface HelpProps {
  ask?: HelpAsk;
  /** What it can be asked about. */
  hello?: string;
  /** Questions to start with. */
  suggestions?: string[];
  /** Where a person reads. */
  email?: string;
}

/**
 * A button in the corner that opens a conversation. Put it in your layout, and it stays open and remembers while
 * people move from page to page. `ask` is where the answers come from: /api/help unless you say otherwise.
 */
export function Help({ ask = askOurApi, hello = ourHello, suggestions = ourSuggestions, email = ourEmail }: HelpProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const count = useRef(0);
  const running = useRef<AbortController>(undefined);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => () => running.current?.abort(), []);

  // A finger isn't sent to the field: the keyboard would cover what there is to read.
  useEffect(() => {
    if (!isOpen) return;
    const field = matchMedia("(pointer: fine)").matches ? panel.current?.querySelector("textarea") : null;
    (field ?? panel.current)?.focus({ preventScroll: true });
  }, [isOpen]);

  const close = (): void => {
    button.current?.focus({ preventScroll: true });
    setIsOpen(false);
  };

  async function answer(before: readonly Line[], id: string): Promise<void> {
    const run = new AbortController();
    running.current = run;
    const change = (next: Partial<Line>): void => {
      if (running.current === run) setLines((now) => now.map((line) => (line.id === id ? { ...line, ...next } : line)));
    };
    setIsBusy(true);
    setLines([...before, { id, role: "assistant", text: "", status: "waiting" }]);
    let text = "";
    try {
      for await (const piece of ask(turnsOf(before), run.signal)) {
        if (run.signal.aborted) break;
        text += piece;
        if (text) change({ text, status: "streaming" });
      }
      if (!text && !run.signal.aborted) throw new Error("The answer was empty");
      change({ text, status: undefined });
    } catch {
      change({ text, status: run.signal.aborted ? undefined : "failed" });
    }
    if (running.current === run) setIsBusy(false);
  }

  const send = (text: string): void => {
    const n = ++count.current;
    void answer([...lines, { id: `ask-${n}`, role: "user", text }], `answer-${n}`);
  };
  const retry = (id: string): void => {
    const at = lines.findIndex((line) => line.id === id);
    if (!isBusy && at > 0) void answer(lines.slice(0, at), id);
  };
  const stop = (): void => {
    const run = running.current;
    run?.abort();
    // Not every source listens to the signal, so what's on the page doesn't wait for it.
    setLines((now) => now.map((line) => (line.status === "failed" ? line : { ...line, status: undefined })));
    running.current = undefined;
    setIsBusy(false);
  };
  const startAgain = (): void => {
    stop();
    setLines([]);
    panel.current?.querySelector("textarea")?.focus();
  };

  return (
    <>
      <div
        ref={panel}
        id="help-panel"
        role="dialog"
        aria-label={name}
        tabIndex={-1}
        data-open={isOpen || undefined}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.defaultPrevented) close();
        }}
        className="fixed inset-2 z-50 flex origin-bottom-right flex-col overflow-hidden rounded-3xl border border-border bg-background text-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.3)] outline-none transition-[opacity,scale,translate,display] transition-discrete duration-350 ease-[cubic-bezier(0.2,0.8,0.2,1)] not-data-open:hidden not-data-open:translate-y-3 not-data-open:scale-96 not-data-open:opacity-0 not-data-open:duration-150 motion-reduce:transition-none sm:inset-auto sm:right-5 sm:bottom-23 sm:h-[min(38rem,calc(100dvh-8rem))] sm:w-100 starting:translate-y-3 starting:scale-96 starting:opacity-0"
      >
        <header className="flex min-h-16 items-center gap-1 pr-2.5 pl-5">
          <h2 className="mr-auto text-lg font-medium tracking-[-0.015em]">{name}</h2>
          {lines.length > 0 ? (
            <button
              type="button"
              onClick={startAgain}
              className="min-h-11 cursor-pointer rounded-full px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Start again
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="grid size-11 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5">
              <path
                d="m5 5 10 10M15 5 5 15"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>
        <Chat
          label={name}
          className="h-auto min-h-0 flex-1 px-5 text-[0.9375rem]"
          messages={lines.map(({ id, role, text, status }) => ({
            id,
            from: role === "user" ? "me" : "them",
            status,
            content: role === "user" ? text : <Answer text={text} status={status} />,
          }))}
          onRetry={retry}
          labels={{ failed: "The answer didn’t come through." }}
          empty={
            <div>
              <p className="text-2xl leading-tight font-medium tracking-[-0.03em] text-foreground">
                What can we help with?
              </p>
              <p className="mt-2">{hello}</p>
            </div>
          }
        />
        <div className="px-4 pt-2 pb-3">
          <Composer
            label="Your question"
            placeholder="Ask a question"
            suggestions={lines.length === 0 ? suggestions : undefined}
            busy={isBusy}
            onSend={send}
            onStop={stop}
          />
          <p className="mt-2.5 text-center text-xs text-muted-foreground">
            Answered by AI, which can be wrong.{" "}
            <a href={`mailto:${email}`} className="underline underline-offset-2 hover:text-foreground">
              Write to a person
            </a>
          </p>
        </div>
      </div>
      <Button
        ref={button}
        aria-label={isOpen ? "Close help" : "Open help"}
        aria-expanded={isOpen}
        aria-controls="help-panel"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        className="fixed right-5 bottom-5 z-40 size-14 rounded-full p-0 shadow-lg shadow-black/20"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor">
          <path
            d={
              isOpen
                ? "m6 9.5 6 6 6-6"
                : "M20 11.500a7.500 7.500 0 0 1-11 6.600L4.500 19.500l1.300-4.200A7.500 7.500 0 1 1 20 11.500Z"
            }
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Button>
    </>
  );
}
