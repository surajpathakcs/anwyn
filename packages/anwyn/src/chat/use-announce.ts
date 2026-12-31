import { useEffect, useRef, useState, type RefObject } from "react";
import type { ChatLabels, ChatMessage } from "./types";

export interface Announcement {
  key: string;
  text: string;
}

/** What a message says, without its buttons. Null while its own words are still coming in. */
function wordsOf(body: Element | null | undefined): string | null {
  if (!body) return "";
  if (body.querySelector('[aria-busy="true"]')) return null;
  const copy = body.cloneNode(true) as Element;
  for (const part of copy.querySelectorAll('button, [role="status"], [aria-hidden="true"]')) part.remove();
  // Words of two blocks would run into each other.
  for (const part of copy.querySelectorAll("p, li, tr, th, td, h1, h2, h3, h4, h5, h6, pre")) part.append(" ");
  return copy.textContent.replace(/\s+/g, " ").trim();
}

/** Each message once, whole, when it is finished. Those there from the start are not read out. */
export function useAnnounce(
  messages: readonly ChatMessage[],
  labels: Required<ChatLabels>,
  content: RefObject<HTMLElement | null>,
): Announcement[] {
  // Each finished message, and whether it was last heard as failed.
  const [said] = useState(
    () =>
      new Map(
        messages
          .filter((m) => m.status === undefined || m.status === "failed")
          .map((m) => [m.id, m.status === "failed"]),
      ),
  );
  const count = useRef(0);
  const [list, setList] = useState<Announcement[]>([]);
  const { me, them, failed } = labels;
  // Goes up when something that was still coming in has finished.
  const [finished, setFinished] = useState(0);

  useEffect(() => {
    if (!content.current || typeof MutationObserver === "undefined") return;
    const watch = new MutationObserver((changes) => {
      if (changes.some(({ target }) => (target as Element).getAttribute("aria-busy") !== "true"))
        setFinished((n) => n + 1);
    });
    watch.observe(content.current, { subtree: true, attributeFilter: ["aria-busy"] });
    return () => watch.disconnect();
  }, [content]);

  useEffect(() => {
    const added: Announcement[] = [];
    for (const message of messages) {
      if (message.status === "waiting" || message.status === "streaming") {
        // A retry is a new answer.
        said.delete(message.id);
        continue;
      }
      const broke = message.status === "failed";
      const before = said.get(message.id);
      // Heard already, unless it has only now failed.
      if (before !== undefined && (before || !broke)) {
        said.set(message.id, broke);
        continue;
      }
      const el = [...(content.current?.querySelectorAll<HTMLElement>(".anwyn-chat-message") ?? [])].find(
        (item) => item.dataset.id === message.id,
      );
      const text =
        typeof message.content === "string" ? message.content : wordsOf(el?.querySelector(".anwyn-chat-body"));
      if (text === null) continue;
      said.set(message.id, broke);
      const who = message.from === "me" ? me : them;
      const note = message.status === "failed" ? ` ${failed}` : "";
      added.push({ key: String(++count.current), text: `${who}: ${text}${note}` });
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the words can only be read once they are on the page
    if (added.length > 0) setList((old) => [...old, ...added].slice(-4));
  }, [messages, me, them, failed, said, content, finished]);

  return list;
}
