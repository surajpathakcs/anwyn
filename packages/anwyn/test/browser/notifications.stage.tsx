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
  }
}

const start = (count: number): Notice[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `n${i}`,
    title: `Notice ${i}`,
    text: "Room 4 asked about breakfast.",
    at: new Date(Date.now() - i * 60000 - 60000),
    href: "#opened",
  }));

export function Stage({ count = 30, dir }: { count?: number; dir?: "rtl" }): ReactNode {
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
        items={items}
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
