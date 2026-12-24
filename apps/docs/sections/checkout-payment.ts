/** What your server says: it's paid, or it was refused, with why by field name. */
export type Answer = { paid: string } | { refused: Record<string, string> };

/**
 * Takes the payment. Throw if no answer came, never for a refusal. Pass `key` on to your payment provider as its
 * idempotency key: the same key twice is one payment.
 */
export type Charge = (order: FormData, key: string) => Promise<Answer>;

/** Random, and unlike `crypto.randomUUID` it also works on a phone looking at your laptop over plain http. */
const newKey = (): string => crypto.getRandomValues(new Uint32Array(4)).join("-");

/** Makes sure the payment with this key is never taken, or is given back if it was. Throw if that can't be said. */
export type Cancel = (key: string) => Promise<void>;

/**
 * Pays without ever paying twice. When no answer comes, nobody knows whether the card was charged. So the order is held
 * as it was, and paying again repeats that same order under the same key until there is an answer. To change the order
 * instead, `cancel` the payment first.
 *
 * The hold is gone if the page is reloaded. If your server makes an order before it's paid, use that order's id as the
 * key instead.
 */
export function createPayment(charge: Charge, cancel: Cancel, limit = 30_000) {
  let held: { order: FormData; key: string } | null = null;

  return {
    async pay(order: FormData): Promise<Answer> {
      held ??= { order, key: newKey() };
      const answer = await inTime(charge(held.order, held.key), limit);
      held = null;
      return answer;
    },
    async cancel(): Promise<void> {
      if (held) await inTime(cancel(held.key), limit);
      held = null;
    },
  };
}

async function inTime<T>(work: Promise<T>, limit: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("No answer in time")), limit);
  });
  try {
    return await Promise.race([work, silence]);
  } finally {
    clearTimeout(timer);
  }
}

/** What is wrong with a card typed in by hand, in words that say what to do. `now` is any day in this month. */
export function checkCard(order: FormData, now: Date): Record<string, string> {
  const digits = (name: string): string => String(order.get(name) ?? "").replace(/\D/g, "");
  const wrong: Record<string, string> = {};
  const number = digits("number").length;
  if (number < 12 || number > 19) wrong.number = "Type the long number on the front of the card";

  // As people write it: 08/29, 8/29, 0829 or 08/2029.
  const [, month, year] =
    /^\s*(0?[1-9]|1[0-2])\s*[/.-]?\s*(?:20)?(\d\d)\s*$/.exec(String(order.get("expires") ?? "")) ?? [];
  if (!month) wrong.expires = "Month and year, such as 08/29";
  // The first day after it ends. A card is good for the whole of its last month.
  else if (new Date(2000 + Number(year), Number(month), 1) <= now) wrong.expires = "This card has expired";

  if (!/^\d{3,4}$/.test(digits("code"))) wrong.code = "The 3 or 4 digits by the signature";
  return wrong;
}
