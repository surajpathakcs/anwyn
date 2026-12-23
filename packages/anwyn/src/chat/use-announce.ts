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
  const [said] = useState(() => new Set(messages.filter((m) => m.status === undefined).map((m) => m.id)));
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
      if (said.has(message.id)) continue;
      said.add(message.id);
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
    // Only once the answer is on the page can it be read from there.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (added.length > 0) setList((old) => [...old, ...added].slice(-4));
  }, [messages, me, them, failed, said, content]);

  return list;
}
