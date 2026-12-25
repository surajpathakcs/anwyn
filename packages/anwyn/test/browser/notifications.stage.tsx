import { useEffect, useState, type ReactNode } from "react";
import { Bell, Notifications, type Notice } from "../../dist/notifications.js";

declare global {
  interface Window {
    __notify: {
      add(notice: Partial<Notice> & { id: string }): void;
      drop(id: string): void;
      /** How the next removals end. */
      refuse: "" | "reject" | "hang";
      removed: string[];
    };
    /** Gives the row that grows by itself this many lines. */
    __grow: (lines: number) => void;
  }
}

function Growing(): ReactNode {
  const [lines, setLines] = useState(1);
  useEffect(() => {
    window.__grow = setLines;
  }, []);
  return Array.from({ length: lines }, (_, i) => <div key={i}>Line {i}</div>);
}

const start = (count: number): Notice[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `n${i}`,
    title: `Notice ${i}`,
    text: "Room 4 asked about breakfast.",
    at: new Date(Date.now() - i * 60000 - 60000),
    href: "#opened",
  }));

interface StageProps {
  count?: number;
  dir?: "rtl";
  /** Which row grows by itself. */
  growing?: string;
  /** How many older ones there are, given all at once. */
  older?: number;
}

export function Stage({ count = 30, dir, growing, older = 0 }: StageProps): ReactNode {
  const [items, setItems] = useState(() => start(count));
  const unread = items.filter((item) => item.read !== true).length;
  useEffect(() => {
    window.__notify = {
      add: (notice) =>
        setItems((all) => {
          const before = all.find((one) => one.id === notice.id);
          const next = { title: notice.id, at: new Date(), ...before, ...notice };
          return [next, ...all.filter((one) => one.id !== notice.id)];
        }),
      drop: (id) => setItems((all) => all.filter((one) => one.id !== id)),
      refuse: "",
      removed: [],
    };
  }, []);
  return (
    <div dir={dir} style={{ maxWidth: 420, height: 700 }}>
      <Bell count={unread} />
      <Notifications
        items={items.map((one) => (one.id === growing ? { ...one, text: <Growing /> } : one))}
        more={items.length < count + older}
        onMore={async () => {
          await new Promise((done) => setTimeout(done, 50));
          setItems(start(count + older));
        }}
        filter
        onRead={(ids) => setItems((all) => all.map((one) => (ids.includes(one.id) ? { ...one, read: true } : one)))}
        onRemove={(ids) => {
          if (window.__notify.refuse === "reject") return Promise.reject(new Error("no"));
          if (window.__notify.refuse === "hang") return new Promise(() => {});
          window.__notify.removed.push(...ids);
          setItems((all) => all.filter((one) => !ids.includes(one.id)));
          return undefined;
        }}
      />
    </div>
  );
}
