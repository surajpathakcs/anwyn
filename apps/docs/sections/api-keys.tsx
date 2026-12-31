"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "anwyn/button";
import { Copy } from "anwyn/copy";
import { Dialog } from "anwyn/dialog";
import { Empty } from "anwyn/empty";
import { Form, FormButton, type Errors } from "anwyn/form";
import { Input } from "anwyn/input";
import "anwyn/button.css";
import "anwyn/copy.css";
import "anwyn/dialog.css";
import "anwyn/empty.css";
import "anwyn/form.css";
import "anwyn/input.css";
import type { Answer } from "./answer";
import { useGiven } from "./given";

export interface ApiKey {
  id: string;
  name: string;
  /** How people recognise it, never the whole of it: "sk_live_…4f2a". */
  hint: string;
  /** Dates as your API gives them: "2026-11-03T09:12:00Z". */
  created: string;
  lastUsed?: string;
}

export interface ApiKeysProps {
  keys: ApiKey[];
  /** Makes a key. `secret` is shown this once, so keep only a hash of it. */
  onCreate: (name: string) => Promise<{ key: ApiKey; secret: string } | Answer>;
  /** Stops a key from working. Throw if it couldn't be. */
  onRevoke: (id: string) => Promise<unknown>;
  /** When it is the whole page, so that its title is the page's. */
  isPage?: boolean;
}

// One place and one time zone, so the server and the browser write the same date.
const dates = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
// What has just come fades in, while the dialog glides to its new size.
const arrives = "transition-opacity duration-400 ease-out motion-reduce:transition-none starting:opacity-0";
const folds =
  "transition-[grid-template-rows,opacity,display] transition-discrete duration-380 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:transition-none";
const day = (date: string): string => dates.format(new Date(date));

/** Unfolds, so what's below it moves along, and keeps its words until it has folded again. */
function Notice({ isShown, className, children }: { isShown: boolean; className: string; children: string }) {
  const [isSaid, setIsSaid] = useState(isShown);
  if (isShown && !isSaid) setIsSaid(true);
  return (
    <div role="alert" className={`grid ${folds} ${isShown ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}>
      <div className="overflow-hidden text-sm text-(--anwyn-error,#a8452f) dark:text-(--anwyn-error,#e08a72)">
        <p inert={!isShown} className={className}>
          {isSaid ? children : null}
        </p>
      </div>
    </div>
  );
}

/** Keys for your API: made, shown once, copied, and stopped. */
export function ApiKeys({ onCreate, onRevoke, isPage = false, ...given }: ApiKeysProps) {
  const [keys, setKeys] = useGiven<(ApiKey & { isGone?: boolean })[]>(given.keys);
  const left = keys.filter(({ isGone }) => !isGone);
  const [isMaking, setIsMaking] = useState(false);
  const [round, setRound] = useState(0); // each opening is a new form
  const [secret, setSecret] = useState<string>();
  const [isSafe, setIsSafe] = useState(false); // copied, or warned about
  const [isWarned, setIsWarned] = useState(false);
  const [why, setWhy] = useState<string>();
  const [stopping, setStopping] = useState<ApiKey>();
  const [isStopping, setIsStopping] = useState(false);
  const [stopFailed, setStopFailed] = useState(false);
  const shown = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const Title = isPage ? "h1" : "h2";

  // The form that had the focus has gone.
  useEffect(() => {
    if (secret) shown.current?.focus();
  }, [secret]);

  // A dialog gives the focus back to the button that opened it. If that went with its key, the title takes it.
  const whenLeft = useCallback(
    () => () =>
      queueMicrotask(() => {
        if (document.activeElement === document.body) title.current?.focus();
      }),
    [],
  );

  function start(): void {
    setRound((n) => n + 1);
    setSecret(undefined);
    setIsSafe(false);
    setIsWarned(false);
    setWhy(undefined);
    setIsMaking(true);
  }

  async function create(data: FormData): Promise<Errors | void> {
    setWhy(undefined);
    const answer = await onCreate(String(data.get("name") ?? "").trim());
    if ("secret" in answer) {
      setKeys((now) => [answer.key, ...now.filter(({ id }) => id !== answer.key.id)]);
      setSecret(answer.secret);
      return;
    }
    if (answer.errors) return answer.errors;
    setWhy(answer.message);
    throw new Error(answer.message);
  }

  /** A slip of the finger shouldn't lose a key that can't be seen again. */
  function finish(): void {
    if (secret && !isSafe && !isWarned) setIsWarned(true);
    else setIsMaking(false);
  }

  async function stop(key: ApiKey): Promise<void> {
    try {
      await onRevoke(key.id);
    } catch (error) {
      setStopFailed(true);
      throw error;
    }
    setIsStopping(false);
    // Its row folds up as the dialog leaves.
    setKeys((now) => now.map((one) => (one.id === key.id ? { ...one, isGone: true } : one)));
  }

  return (
    <section className="bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <Title
              ref={title}
              tabIndex={-1}
              className={`font-medium outline-none ${isPage ? "text-3xl tracking-[-0.035em]" : "text-2xl tracking-[-0.025em]"}`}
            >
              API keys
            </Title>
            <p className="mt-1.5 text-pretty text-muted-foreground">
              Each can do whatever you can, so give every service its own.
            </p>
          </div>
          {left.length > 0 ? <Button onClick={start}>New key</Button> : null}
        </div>

        {left.length > 0 ? (
          <ul className="mt-8 rounded-3xl border border-border px-5 sm:px-6">
            {keys.map((key) => (
              <li
                key={key.id}
                inert={key.isGone}
                className={`grid-cols-[minmax(0,1fr)] border-border ${folds} ${key === left.at(-1) ? "" : "border-b"} ${
                  key.isGone ? "hidden grid-rows-[0fr] opacity-0" : "grid grid-rows-[1fr]"
                }`}
              >
                <div className={key.isGone ? "overflow-hidden" : ""}>
                  <div className="flex items-center gap-4 py-4">
                    <div className="min-w-0 flex-1 gap-6 sm:grid sm:grid-cols-[1fr_auto] sm:items-center">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{key.name}</p>
                        <p className="mt-0.5 truncate font-mono text-[0.8125rem] text-muted-foreground">{key.hint}</p>
                      </div>
                      <p className="mt-1.5 text-sm text-muted-foreground sm:mt-0 sm:text-right">
                        <span className="block">{key.lastUsed ? `Used ${day(key.lastUsed)}` : "Never used"}</span>
                        <span className="block">Made {day(key.created)}</span>
                      </p>
                    </div>
                    <Button
                      variant="plain"
                      aria-label={`Revoke ${key.name}`}
                      className="-mr-3"
                      onClick={() => {
                        setStopFailed(false);
                        setStopping(key);
                        setIsStopping(true);
                      }}
                    >
                      Revoke
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            className="mt-8 rounded-3xl border border-border py-14"
            title="No keys yet"
            text="Make one to call the API from your own code."
            action={<Button onClick={start}>Make a key</Button>}
          />
        )}
      </div>

      <Dialog
        ref={whenLeft}
        open={isMaking}
        onClose={finish}
        title={
          <span key={secret ? "made" : "new"} className={secret && arrives}>
            {secret ? "Copy your key now" : "New key"}
          </span>
        }
        text={secret ? "This is the only time it’s shown. Keep it somewhere safe." : "Name it after what will use it."}
      >
        {secret ? (
          <div ref={shown} tabIndex={-1} className={`outline-none ${arrives}`}>
            <p className="rounded-2xl bg-foreground/6 p-4 font-mono text-[0.9375rem] leading-relaxed break-all select-all">
              {secret}
            </p>
            <Notice isShown={isWarned && !isSafe} className="pt-3">
              You haven’t copied it yet. Close again to leave it.
            </Notice>
            <div className="mt-5 flex items-center justify-between gap-3">
              <Copy
                className="-ml-3"
                value={() => {
                  setIsSafe(true);
                  return secret;
                }}
              >
                Copy the key
              </Copy>
              <Button onClick={finish}>Done</Button>
            </div>
          </div>
        ) : (
          <Form key={round} onSubmit={create} labels={{ failed: why ?? "No key was made. Please try again." }}>
            {({ errors }) => (
              <div className="space-y-4">
                <Input
                  label="Name"
                  name="name"
                  hint="Such as “Website” or “Nightly backup”"
                  autoComplete="off"
                  maxLength={60}
                  required
                  error={errors.name}
                />
                <FormButton className="w-full">Make the key</FormButton>
              </div>
            )}
          </Form>
        )}
      </Dialog>

      <Dialog
        ref={whenLeft}
        open={isStopping}
        onClose={() => setIsStopping(false)}
        title={`Revoke “${stopping?.name ?? ""}”?`}
        text="Whatever uses it stops working straight away. This can’t be undone."
      >
        <Notice isShown={stopFailed} className="pb-4">
          It still works: we couldn’t revoke it. Please try again.
        </Notice>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="soft" onClick={() => setIsStopping(false)}>
            Keep it
          </Button>
          <Button
            className="[--anwyn-button-color:var(--anwyn-error,#a8452f)] [--anwyn-button-ink:#fff]"
            onClick={() => stopping && stop(stopping)}
          >
            Revoke
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
