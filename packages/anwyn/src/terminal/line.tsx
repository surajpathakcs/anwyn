import type { ReactElement } from "react";
import { lettersOf } from "./plan";
import type { TerminalStep } from "./types";

/** Before its turn, during it, and after. */
export type Turn = "yet" | "now" | "done";

const Cursor = (): ReactElement => <span className="anwyn-terminal-cursor" />;

interface TypedProps {
  /** Asked before it, on the same line. */
  question?: string;
  text: string;
  turn: Turn;
  typed: number;
}

/** Text that is there from the start for search and screen readers, and typed over that for the eye. */
function Typed({ question, text, turn, typed }: TypedProps): ReactElement {
  const letters = lettersOf(text);
  return (
    <div className="anwyn-terminal-typed" data-anwyn-turn={turn}>
      {question ? <span className="anwyn-terminal-question">{question} </span> : null}
      <code>{text}</code>
      {turn === "now" ? (
        // The rest of it is there too, unseen, so that each word is on its own line from its first letter.
        <span className="anwyn-terminal-hand" aria-hidden="true" data-anwyn-typing={typed > 0 || undefined}>
          {question ? <i>{question} </i> : null}
          <b>{letters.slice(0, typed).join("")}</b>
          <Cursor />
          {typed > 0 ? <i>{letters.slice(typed).join("")}</i> : null}
        </span>
      ) : null}
    </div>
  );
}

interface LineProps {
  step: TerminalStep;
  turn: Turn;
  /** It's its turn, and it's on the screen already. */
  shows: boolean;
  typed: number;
  prompt: string;
}

export function Line({ step, turn, shows, typed, prompt }: LineProps): ReactElement {
  if ("out" in step)
    return (
      <div className="anwyn-terminal-line" data-anwyn-kind="out" data-anwyn-turn={turn}>
        {turn === "now" ? (
          <span className="anwyn-terminal-hand" aria-hidden="true">
            <Cursor />
          </span>
        ) : null}
        <div className="anwyn-terminal-out">{step.out}</div>
      </div>
    );
  const isAsked = "ask" in step;
  return (
    <div
      className="anwyn-terminal-line"
      data-anwyn-kind={isAsked ? "ask" : "run"}
      data-anwyn-turn={turn === "now" && !shows ? "yet" : turn}
    >
      {isAsked ? null : (
        <span className="anwyn-terminal-prompt" aria-hidden="true">
          {prompt}
        </span>
      )}
      <Typed
        question={isAsked ? step.ask : undefined}
        text={isAsked ? step.answer : step.run}
        turn={turn === "now" && !shows ? "yet" : turn}
        typed={typed}
      />
    </div>
  );
}

/** Ready for the next one. */
export const Rest = ({ prompt, turn }: { prompt: string; turn: Turn }): ReactElement => (
  <div className="anwyn-terminal-line" data-anwyn-kind="rest" data-anwyn-turn={turn} aria-hidden="true">
    <span className="anwyn-terminal-prompt">{prompt}</span>
    <span className="anwyn-terminal-hand">{turn === "yet" ? null : <Cursor />}</span>
  </div>
);
