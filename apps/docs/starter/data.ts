// The only file that knows where the app's own things come from. The pages use these names and types and nothing else.
// Everything here is pretend and kept in the visitor's browser. Fill each function with a call to your server, keep
// what it takes and answers, and delete pretend.ts and who.ts.
//
// They answer as the account pages do: `ok: false` for what a person can put right, with `errors` by the name of the
// field, and `reason: "signed-out"` when the session has ended, which asks them to sign in and then calls again. Reject
// only when the call itself broke. Your server decides, on every call, who is asking and what they may see.
import type { DataTablePart, DataTableQuery } from "anwyn/data-table";
import type { Result } from "@/account/types";
import type { ApiKey } from "@/sections/api-keys";
import type { FeedbackNote } from "@/sections/feedback";
import type { HelpTurn } from "@/sections/help";
import { dayFrom } from "./amounts";
import { newId } from "./ids";
import {
  answerTo,
  examples,
  isLead,
  numberAfter,
  open,
  overviewOf,
  put,
  search,
  secretKey,
  seen,
  sentThisMonth,
  standing,
  type Kept,
} from "./pretend";
import { readable, refusal, sendRefusal, wrongWith } from "./rules";
import type { Invoice, InvoiceDraft, Overview } from "./types";
import { travel } from "./who";

export type * from "./types";

const signedOut = { ok: false, reason: "signed-out" } as const;
const notAllowed = { ok: false, reason: "not-allowed", message: "Only an owner or an admin can do that." } as const;
const ok = <T>(data: T): Result<T> => ({ ok: true, data });

export async function getOverview(): Promise<Result<Overview>> {
  const books = await open();
  if (!books) return signedOut;
  return ok(overviewOf(books));
}
/** They've put the first steps away. */
export async function hideStart(): Promise<Result> {
  if (!(await open())) return signedOut;
  put({ isStartHidden: true });
  return ok(undefined);
}

/** Your database would do this. What it's asked for comes from the browser, so allow only the columns you know. */
export async function getInvoices(
  query: DataTableQuery,
  signal?: AbortSignal,
): Promise<Result<DataTablePart<Invoice>>> {
  const books = await open(signal);
  if (!books) return signedOut;
  return ok(search(books, query));
}
/** Null for one that isn't there, or isn't theirs to see. */
export async function getInvoice(id: string): Promise<Result<Invoice | null>> {
  const books = await open();
  if (!books) return signedOut;
  const found = books.invoices.find((one) => one.id === id);
  return ok(found ? seen(found) : null);
}
/** Everyone who has had one, to fill in the next, each with the address that was used last. */
export async function getClients(): Promise<Result<{ name: string; email: string }[]>> {
  const books = await open();
  if (!books) return signedOut;
  // The newest comes first, so going backwards it has the last word.
  const known = books.invoices.filter(({ email }) => email).toReversed();
  return ok([...new Map(known.map(({ client, email }) => [client, { name: client, email }])).values()]);
}

/**
 * Keeps it as a draft, or sends it. The answer may get lost and the form try again, so look for `draft.id` first: one that
 * has gone already is answered as it was the first time.
 */
export async function saveInvoice(draft: InvoiceDraft, send: boolean): Promise<Result<Invoice>> {
  const books = await open();
  if (!books) return signedOut;
  const errors = wrongWith(draft, send);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const { id, client, email, due } = draft;
  const lines = readable(draft.lines);
  const old = books.invoices.find((one) => one.id === id);
  if (old?.sent) {
    const asked = JSON.stringify([client, email, due, lines]);
    if (send && asked === JSON.stringify([old.client, old.email, old.due, old.lines])) return ok(seen(old));
    return { ok: false, message: "This invoice has gone already, so it can’t be changed." };
  }
  const refused = send ? sendRefusal(standing(), sentThisMonth(books)) : refusal(standing());
  if (refused) return refused;
  const saved: Kept = {
    id,
    client,
    email,
    due,
    lines,
    number: old?.number ?? numberAfter(books.invoices),
    sent: send ? dayFrom() : null,
    reminded: null,
    paid: null,
  };
  put({ invoices: [saved, ...books.invoices.filter((one) => one !== old)] });
  return ok(seen(saved));
}
/** Only a draft can go. What has been sent stays in the books. */
export async function deleteDraft(id: string): Promise<Result> {
  const books = await open();
  if (!books) return signedOut;
  const refused = refusal(standing());
  if (refused) return refused;
  put({ invoices: books.invoices.filter((one) => one.id !== id || one.sent) });
  return ok(undefined);
}
export async function setPaid(id: string, isPaid: boolean): Promise<Result<Invoice>> {
  const books = await open();
  if (!books) return signedOut;
  const refused = refusal(standing());
  if (refused) return refused;
  const old = books.invoices.find((one) => one.id === id && one.sent);
  if (!old) return { ok: false, message: "That invoice isn’t there any more." };
  const now = { ...old, paid: isPaid ? dayFrom() : null };
  put({ invoices: books.invoices.map((one) => (one === old ? now : one)) });
  return ok(seen(now));
}

/**
 * Reminds those who are late, once a day at most, and leaves out the rest. Have your server wait a minute before it sends
 * them, so that `takeBack` can stop them: an email can't be undone. `before` is what `takeBack` needs.
 */
export async function remind(ids: readonly string[]): Promise<Result<{ before: Invoice[] }>> {
  const books = await open();
  if (!books) return signedOut;
  const refused = refusal(standing());
  if (refused) return refused;
  const going = books.invoices.filter(
    (one) => ids.includes(one.id) && seen(one).status === "late" && one.reminded !== dayFrom(),
  );
  put({ invoices: books.invoices.map((one) => (going.includes(one) ? { ...one, reminded: dayFrom() } : one)) });
  return ok({ before: going.map(seen) });
}
/** Whatever the plan: it only stops something. */
export async function takeBack(before: readonly Invoice[]): Promise<Result> {
  const books = await open();
  if (!books) return signedOut;
  const days = new Map(before.map(({ id, reminded }) => [id, reminded]));
  put({
    invoices: books.invoices.map((one) => ({
      ...one,
      reminded: days.get(one.id) ?? (days.has(one.id) ? null : one.reminded),
    })),
  });
  return ok(undefined);
}

const firstWords =
  "Just a nudge about this invoice, which was due a few days ago.\n\nIf it’s already on its way, ignore me.";
/** What a reminder says between "Hi" and your name. */
export async function getReminder(): Promise<Result<string>> {
  const books = await open();
  return books ? ok(books.reminder ?? firstWords) : signedOut;
}
export async function saveReminder(words: string): Promise<Result> {
  if (!words.trim()) return { ok: false, errors: { words: "It has to say something" } };
  if (!(await open())) return signedOut;
  const refused = refusal(standing());
  if (refused) return refused;
  put({ reminder: words.trim() });
  return ok(undefined);
}

export async function getKeys(): Promise<Result<ApiKey[]>> {
  const books = await open();
  if (!books) return signedOut;
  return isLead() ? ok(books.keys) : notAllowed;
}
/** Make the secret on your server, and keep only a hash of it. It's shown this once. */
export async function makeKey(name: string): Promise<Result<{ key: ApiKey; secret: string }>> {
  const books = await open();
  if (!books) return signedOut;
  if (!isLead()) return notAllowed;
  const refused = refusal(standing());
  if (refused) return refused;
  const secret = secretKey();
  const key = {
    id: newId(),
    name,
    hint: `fl_live_…${secret.slice(-4)}`,
    created: new Date().toISOString(),
  };
  put({ keys: [key, ...books.keys] });
  return ok({ key, secret });
}
/** Whatever the plan: a key that got out has to be stoppable. */
export async function revokeKey(id: string): Promise<Result> {
  const books = await open();
  if (!books) return signedOut;
  if (!isLead()) return notAllowed;
  put({ keys: books.keys.filter((key) => key.id !== id) });
  return ok(undefined);
}

/** Fills an empty account with invoices to look around in, or takes them away. Drop it once you have your own. */
export async function setExamples(on: boolean): Promise<Result> {
  const books = await open();
  if (!books) return signedOut;
  const own = books.invoices.filter(({ isExample }) => !isExample);
  put({ invoices: on ? [...own, ...examples()] : own });
  return ok(undefined);
}

/** Where a note from the Feedback button goes. Our email connector is one place: connect-feedback-note. */
export async function sendFeedback(note: FeedbackNote): Promise<void> {
  await travel();
  console.info("Would send:", note);
}
/** Where an address goes that signs up for your letter. */
export async function joinLetter(form: FormData): Promise<void> {
  await travel();
  console.info("Would add:", form.get("email"));
}
/** The Help window's answers. For real ones, add connect-help-answers and leave `ask` out in shell.tsx and site.tsx. */
export async function* askHelp(turns: HelpTurn[], signal: AbortSignal): AsyncGenerator<string> {
  await travel();
  for (const word of answerTo(turns.at(-1)?.content ?? "").split(/(?<= )/)) {
    if (signal.aborted) return;
    yield word;
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
}
