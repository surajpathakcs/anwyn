// What the form knows: which fields are wrong, how the sending goes, and what to do about both.
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type SyntheticEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import { prefersReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useLatest } from "../internal/ref";
import type { Item } from "./context";
import { browserErrors, fieldsIn, isField, nameOf, targetOf, wordsOf } from "./fields";
import { inOrder, merge, pick } from "./judge";
import { glide } from "./motion";
import { clearNotes, syncNotes, type Notes } from "./notes";
import { forget, restore, save } from "./remember";
import type { Errors, FormProps, FormStatus } from "./types";
import type { Steps } from "./use-steps";

interface View {
  errors: Errors;
  items: readonly Item[];
}

/** How far from the window's edge a field has to be to need no scrolling (px). */
const ROOM = 80;

const clear: View = { errors: {}, items: [] };

interface Options extends Pick<FormProps, "onSubmit" | "check" | "remember"> {
  form: RefObject<HTMLFormElement | null>;
  steps: Steps;
  prefix: string;
}

export function useForm({ form, steps, prefix, onSubmit, check, remember }: Options) {
  const [view, setView] = useState<View>(clear);
  const [status, setStatus] = useState<FormStatus>("idle");
  /** Whether the line above the button has something to answer for. */
  const [tried, setTried] = useState(false);
  const [aim, setAim] = useState<{ name: string } | null>(null);
  /** The answer came while they were busy elsewhere on the page. It's told, but the focus stays with them. */
  const [isAway, setAway] = useState(false);
  const changed = useRef(new Set<string>());
  const wrong = useRef(new Set<string>());
  const server = useRef<Errors>({});
  const busy = useRef(false);
  const restoring = useRef(false);
  const height = useRef(0);
  /** A button is being pressed with the focus still in a field. */
  const pressing = useRef(false);
  const notes = useRef<Notes>(new Map());
  const checkNow = useLatest(check);

  const judge = (el: HTMLFormElement): Errors =>
    merge(browserErrors(el), checkNow.current?.(new FormData(el)), server.current);

  const show = (el: HTMLFormElement, errors: Errors): void => {
    const names = inOrder(errors, fieldsIn(el).map(nameOf));
    const items = names.map((name) => ({ name, message: errors[name] ?? "", label: wordsOf(el, name) }));
    setView({ errors, items });
  };

  /** Marks these as wrong, shows them and goes to the first that can be gone to. */
  const refuse = (el: HTMLFormElement, errors: Errors, stay = false): void => {
    for (const name of Object.keys(errors)) wrong.current.add(name);
    const all = merge(errors, pick(judge(el), wrong.current));
    setTried(true);
    show(el, all);
    const first = inOrder(all, fieldsIn(el).map(nameOf)).find((name) => targetOf(el, name));
    if (first && !stay) setAim({ name: first });
  };

  /** Goes on if nothing in this step is wrong. */
  const next = (): void => {
    const el = form.current;
    const step = el?.querySelectorAll<HTMLElement>("[data-anwyn-form-step]")[steps.at];
    if (!el || !step || busy.current) return;
    const here = new Set(fieldsIn(step).map(nameOf));
    const errors = pick(merge(browserErrors(step), check?.(new FormData(el))), here);
    if (Object.keys(errors).length) refuse(el, errors);
    else steps.go(steps.at + 1);
  };

  const send = async (el: HTMLFormElement, submitter: HTMLElement | null): Promise<void> => {
    server.current = {};
    setAway(false);
    const from = document.activeElement;
    const data = new FormData(el);
    if (submitter instanceof HTMLButtonElement && submitter.name) data.append(submitter.name, submitter.value);
    const found = merge(browserErrors(el), check?.(data));
    if (Object.keys(found).length) {
      setStatus("idle");
      refuse(el, found);
      return;
    }
    busy.current = true;
    setTried(false);
    setView(clear);
    setStatus("sending");
    let answer: Errors;
    try {
      answer = merge(await onSubmit(data));
    } catch {
      busy.current = false;
      setStatus("failed");
      return;
    }
    busy.current = false;
    const now = document.activeElement;
    const left = now !== null && now !== from && now !== document.body && !el.contains(now);
    setAway(left);
    if (Object.keys(answer).length) {
      server.current = answer;
      setStatus("idle");
      refuse(el, answer, left);
      return;
    }
    if (remember) forget(remember);
    wrong.current.clear();
    changed.current.clear();
    height.current = el.getBoundingClientRect().height;
    setTried(false);
    setView(clear);
    setStatus("sent");
  };

  useIsoLayoutEffect(() => {
    if (form.current) syncNotes(form.current, view.errors, notes.current, prefix);
  });
  useIsoLayoutEffect(() => {
    const written = notes.current;
    return () => clearNotes(written);
  }, []);

  useIsoLayoutEffect(() => {
    const el = form.current;
    if (status !== "sent" || !el) return;
    const thanks = el.querySelector<HTMLElement>(":scope > .anwyn-form-sent");
    if (!thanks) return;
    glide(el, "height", height.current, 420);
    if (!isAway) thanks.focus({ preventScroll: true });
  }, [form, status, isAway]);

  // Its step may have to be shown first, and it can't take the focus until it is.
  useIsoLayoutEffect(() => {
    const el = form.current;
    const field = el && aim ? targetOf(el, aim.name) : undefined;
    if (!field) return;
    const step = field.closest("[data-anwyn-form-step]");
    const index = step && el ? [...el.querySelectorAll("[data-anwyn-form-step]")].indexOf(step) : -1;
    if (index >= 0 && index !== steps.at) {
      steps.go(index, false);
      return;
    }
    // Left where it is if it can be seen, with room for its message: scrolling would close a list opened meanwhile.
    const { top, bottom } = field.getBoundingClientRect();
    const isSeen = top >= ROOM && bottom + ROOM <= window.innerHeight;
    if (!isSeen && "scrollIntoView" in field) {
      field.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
    field.focus({ preventScroll: true });
    setAim(null);
  }, [aim, steps.at]);

  // An ordinary effect: during a layout effect React can't take in what it is told.
  useEffect(() => {
    if (!remember || !form.current) return;
    restoring.current = true;
    restore(form.current, remember);
    restoring.current = false;
  }, [form, remember]);

  return {
    status,
    isAway,
    errors: view.errors,
    items: tried ? view.items : clear.items,
    next,
    go: (name: string) => setAim({ name }),
    onSubmit: (event: SyntheticEvent<HTMLFormElement>): void => {
      event.preventDefault();
      // A form in a portal inside this one sends events up through React too.
      if (event.target !== event.currentTarget || busy.current || status === "sent") return;
      if (!steps.last) next();
      else void send(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    },
    onChange: (event: ChangeEvent<HTMLFormElement>): void => {
      const field: unknown = event.target;
      if (!isField(field) || restoring.current) return;
      const el = event.currentTarget;
      const name = nameOf(field);
      changed.current.add(name);
      if (name in server.current) server.current = { ...server.current, [name]: undefined };
      if (status === "sent") setStatus("idle");
      if (wrong.current.size) show(el, pick(judge(el), wrong.current));
      if (remember) save(el, remember);
    },
    // A note written as the field is left would move the button from under the pointer, and lose the click.
    onMouseDown: (event: MouseEvent<HTMLFormElement>): void => {
      const on = event.target;
      pressing.current =
        on instanceof Element &&
        on.closest("button") !== null &&
        isField(event.currentTarget.ownerDocument.activeElement);
    },
    onBlur: (event: FocusEvent<HTMLFormElement>): void => {
      const field: unknown = event.target;
      const pressed = pressing.current;
      pressing.current = false;
      if (!isField(field) || pressed) return;
      const name = nameOf(field);
      const to: unknown = event.relatedTarget;
      // Moving between the radios of one question isn't leaving it.
      if (!changed.current.has(name) || (isField(to) && nameOf(to) === name)) return;
      const el = event.currentTarget;
      const all = judge(el);
      if (!all[name]) return;
      wrong.current.add(name);
      show(el, pick(all, wrong.current));
    },
    onReset: (): void => {
      changed.current.clear();
      wrong.current.clear();
      server.current = {};
      if (remember) forget(remember);
      setTried(false);
      setView(clear);
      if (!busy.current) setStatus("idle");
    },
  };
}
