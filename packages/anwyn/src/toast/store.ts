// The messages there are, newest first. No React.
import type { ReactNode } from "react";
import type { ToastOptions, ToastStatus } from "./types";

/** More than this is a queue nobody reads: the oldest goes, unless it's busy. */
const MOST = 5;
const TIME = 5000;

export interface Message extends Pick<ToastOptions, "text" | "action"> {
  id: string;
  title: ReactNode;
  status: ToastStatus;
  time: number;
  /** Goes up each time it's changed, which starts its time again. */
  version: number;
  /** On its way out. */
  leaving: boolean;
}

export interface Store {
  get: () => readonly Message[];
  subscribe: (onChange: () => void) => () => void;
  /** Adds a message, or changes the one with that id. Returns its id. */
  show: (title: ReactNode, options?: ToastOptions) => string;
  /** Sends one out, or all of them. */
  close: (id?: string) => void;
  /** Forgets one that has left. */
  drop: (id: string) => void;
}

export function createStore(): Store {
  let messages: readonly Message[] = [];
  let count = 0;
  const listeners = new Set<() => void>();
  const set = (next: readonly Message[]): void => {
    messages = next;
    for (const listener of listeners) listener();
  };

  return {
    get: () => messages,
    subscribe(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    show(title, { id = `toast-${++count}`, status = "plain", time = TIME, text, action } = {}) {
      const before = messages.find((message) => message.id === id);
      const version = (before?.version ?? 0) + 1;
      const next: Message = { id, title, status, time, text, action, version, leaving: false };
      if (before) {
        set(messages.map((message) => (message === before ? next : message)));
        return id;
      }
      const staying = messages.filter(({ leaving }) => !leaving);
      const oldest = staying.length >= MOST ? staying.filter(({ status }) => status !== "busy").pop() : undefined;
      set([next, ...messages.map((message) => (message === oldest ? { ...message, leaving: true } : message))]);
      return id;
    },
    close(id) {
      set(messages.map((message) => (id === undefined || message.id === id ? { ...message, leaving: true } : message)));
    },
    drop(id) {
      set(messages.filter((message) => message.id !== id || !message.leaving));
    },
  };
}
