/** What your server says: it's paid, or it was refused, with why by field name. */
export type Answer = { paid: string } | { refused: Record<string, string> };

/**
 * Takes the payment. Throw if no answer came, never for a refusal. Pass `key` on to your payment provider as its
 * idempotency key: the same key twice is one payment.
 */
export type Charge = (order: FormData, key: string) => Promise<Answer>;

/** Random, and unlike `crypto.randomUUID` it also works on a phone looking at your laptop over plain http. */
const newKey = (): string => crypto.getRandomValues(new Uint32Array(4)).join("-");

/**
 * Pays without ever paying twice. When no answer comes, nobody knows whether the card was charged. So the order is held
 * as it was, and paying again repeats that same order under the same key until there is an answer.
 *
 * The hold is gone if the page is reloaded. If your server makes an order before it's paid, use that order's id as the
 * key instead.
 */
export function createPayment(charge: Charge, limit = 30_000): (order: FormData) => Promise<Answer> {
  let held: { order: FormData; key: string } | null = null;

  return async (order) => {
    held ??= { order, key: newKey() };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const silence = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("No answer in time")), limit);
    });
    try {
      const answer = await Promise.race([charge(held.order, held.key), silence]);
      held = null;
      return answer;
    } finally {
      clearTimeout(timer);
    }
  };
}
