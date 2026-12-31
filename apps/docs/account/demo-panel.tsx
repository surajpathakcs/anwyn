"use client";

// Only for trying it out: the emails it would send, and a switch for each thing that can go wrong. Delete it with demo.ts.
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Switch } from "anwyn/choice";
import { Popover } from "anwyn/popover";
import "anwyn/choice.css";
import "anwyn/popover.css";
import { base, ways } from "./base";
import { failRenewal, mishaps, read, readOnServer, reset, setMishap, subscribe, type Mail, type Mishap } from "./demo";

const words =
  "min-h-9 rounded-full px-3 text-sm transition-colors hover:bg-foreground/6 focus-visible:outline-2 focus-visible:outline-foreground";

/** Types the code into the field that waits for one, as a phone would. */
function typeCode(code: string): void {
  const field = [...document.querySelectorAll<HTMLInputElement>('input[autocomplete="one-time-code"]')].findLast(
    (one) => one.checkVisibility(),
  );
  if (!field) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, code);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.focus();
}

/** What can go wrong with the ways in that are switched on. */
const passwordOnly: readonly Mishap[] = ["password", "tries", "reset"];
const offered = (Object.keys(mishaps) as Mishap[]).filter((name) => ways.password || !passwordOnly.includes(name));

function MailNote({ mail, onClose, onOpen }: { mail: Mail; onClose: () => void; onOpen: (link: string) => void }) {
  const { code, link } = mail;
  return (
    <div
      role="status"
      className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-sm items-center gap-4 rounded-2xl border border-border bg-background p-4 text-left text-foreground shadow-xl shadow-black/10 transition-[opacity,translate] duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none sm:left-auto sm:right-5 sm:top-5 starting:-translate-y-6 starting:opacity-0"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-muted-foreground">Pretend email to {mail.to}</p>
        <p className="mt-0.5 text-sm font-medium text-pretty">{mail.subject}</p>
        {code ? <p className="mt-1 font-mono text-xl tracking-[0.18em] tabular-nums">{code}</p> : null}
      </div>
      {code || link ? (
        <button
          type="button"
          className="min-h-10 rounded-full bg-foreground px-4 text-sm text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          onClick={() => {
            if (code) typeCode(code);
            else if (link) onOpen(link);
          }}
        >
          {code ? "Use it" : "Open it"}
        </button>
      ) : (
        <button type="button" className={words} onClick={onClose}>
          Close
        </button>
      )}
    </div>
  );
}

export function DemoPanel() {
  const store = useSyncExternalStore(subscribe, read, readOnServer);
  const router = useRouter();
  const [closed, setClosed] = useState(0);
  const [home, setHome] = useState<Element | null>(null);
  const { mail } = store;
  const id = mail?.id ?? 0;

  // Over the dialog in front, if there is one, or it couldn't be pressed. When that closes, the note moves on.
  useEffect(() => {
    const find = () => setHome([...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body);
    const timer = setTimeout(find, 0);
    document.addEventListener("close", find, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("close", find, true);
    };
  }, [id]);
  // One with nothing to press has been read in a moment, and doesn't come back with the next page.
  const isKept = Boolean(mail?.code ?? mail?.link);
  useEffect(() => {
    if (isKept || id === 0) return;
    const timer = setTimeout(() => setClosed(id), Math.max(0, id + 7000 - Date.now()));
    return () => clearTimeout(timer);
  }, [id, isKept]);

  const isShown = mail !== null && mail.id !== closed && (!mail.code || store.code?.value === mail.code);
  const go = (to: string): void => router.push(`${base}${to}`);
  const openMail = (link: string): void => {
    setClosed(id);
    router.push(link);
  };

  return (
    <>
      {isShown && home
        ? createPortal(
            <MailNote key={mail.id} mail={mail} onClose={() => setClosed(mail.id)} onOpen={openMail} />,
            home,
          )
        : null}
      <div className="fixed right-4 bottom-4 z-40 sm:right-auto sm:left-4 print:hidden">
        <Popover
          side="top"
          label="Try what goes wrong"
          align="start"
          content={
            <div className="w-72 max-w-full space-y-4 text-sm">
              <p className="text-muted-foreground">Switch one on, then carry on as usual.</p>
              <div className="grid gap-2">
                {offered.map((name) => (
                  <Switch
                    key={name}
                    label={mishaps[name]}
                    checked={store.on.includes(name)}
                    onChange={(event) => setMishap(name, event.currentTarget.checked)}
                  />
                ))}
              </div>
              <div className="-mx-3 grid justify-items-start border-t border-border pt-3">
                <button type="button" className={words} onClick={() => go("/join?invite=welcome")}>
                  Open an invite
                </button>
                <button type="button" className={words} onClick={() => go("/join?invite=expired")}>
                  Open one that has run out
                </button>
                <button type="button" className={words} onClick={() => go("/join?invite=someone")}>
                  Open one meant for someone else
                </button>
                {ways.password ? (
                  <>
                    <button type="button" className={words} onClick={() => go("/reset?token=expired")}>
                      Open a reset link that has run out
                    </button>
                    <button type="button" className={words} onClick={() => go("/reset?token=used")}>
                      Open one that has been used
                    </button>
                  </>
                ) : null}
                {store.session?.company ? (
                  <button
                    type="button"
                    className={words}
                    onClick={() => {
                      failRenewal();
                      window.open(`${base}/settings/billing`, "_self");
                    }}
                  >
                    Miss a payment
                  </button>
                ) : null}
                <button
                  type="button"
                  className={words}
                  onClick={() => {
                    reset();
                    window.open(base, "_self");
                  }}
                >
                  Start over
                </button>
              </div>
            </div>
          }
        >
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-full border border-border bg-background px-4 text-sm text-foreground shadow-lg shadow-black/8 transition-colors hover:bg-foreground/4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            <span className="max-sm:sr-only">Try what goes wrong</span>
            <span aria-hidden="true" className="font-medium sm:hidden">
              ?
            </span>
            {store.on.length > 0 ? <span className="ml-2 tabular-nums">{store.on.length}</span> : null}
          </button>
        </Popover>
      </div>
    </>
  );
}
