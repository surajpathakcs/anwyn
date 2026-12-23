import type { ReactNode } from "react";
import { createStore } from "./store";
import type { ToastOptions, ToastSteps } from "./types";

/** One for the page: `toast` is called from anywhere, and the `Toaster` shows what it's told. */
export const store = createStore();

type Later = Omit<ToastOptions, "status">;

/** Says something, and returns its id. Needs one `Toaster` in the page. */
export const toast = Object.assign((title: ReactNode, options?: ToastOptions): string => store.show(title, options), {
  /** Says that something worked, with a tick. */
  done: (title: ReactNode, options?: Later): string => store.show(title, { ...options, status: "done" }),
  /** Says that something didn't work. */
  failed: (title: ReactNode, options?: Later): string => store.show(title, { ...options, status: "failed" }),
  /** Follows a promise with one message, from busy to done or failed. Returns the same promise. */
  follow<T>(work: Promise<T>, { busy, done, failed }: ToastSteps<T>, options?: Later): Promise<T> {
    const id = store.show(busy, { ...options, action: undefined, status: "busy" });
    work.then(
      (result) => store.show(typeof done === "function" ? done(result) : done, { ...options, id, status: "done" }),
      (error: unknown) =>
        store.show(typeof failed === "function" ? failed(error) : failed, { ...options, id, status: "failed" }),
    );
    return work;
  },
  /** Closes the message with that id, or all of them. */
  close: (id?: string): void => store.close(id),
});
