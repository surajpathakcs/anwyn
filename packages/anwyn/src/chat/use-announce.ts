import { useEffect, useRef, useState, type RefObject } from "react";
import type { ChatLabels, ChatMessage } from "./types";

export interface Announcement {
  key: string;
  text: string;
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
      said.set(message.id, broke);
      // Heard already, unless it has only now failed.
      if (before !== undefined && (before || !broke)) continue;
      const el = [...(content.current?.querySelectorAll<HTMLElement>(".anwyn-chat-message") ?? [])].find(
        (item) => item.dataset.id === message.id,
      );
      const text =
        typeof message.content === "string"
          ? message.content
          : (el?.querySelector(".anwyn-chat-body")?.textContent ?? "");
      const who = message.from === "me" ? me : them;
      const note = message.status === "failed" ? ` ${failed}` : "";
      added.push({ key: String(++count.current), text: `${who}: ${text}${note}` });
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the words can only be read once they are on the page
    if (added.length > 0) setList((old) => [...old, ...added].slice(-4));
  }, [messages, me, them, failed, said, content]);

  return list;
}
