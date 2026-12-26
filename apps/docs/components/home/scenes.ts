import { colleagues, fresh, KEY, visa, type Store } from "@/account/demo";
import { priceOf } from "@/account/plans";

const DAY = 86_400_000;
const day = (from: number): string => new Date(Date.now() + from).toISOString().slice(0, 10);

/** Robin, signed in, with a company, two colleagues and a plan that's paid. */
function settled(): Store {
  const robin = {
    user: { id: "u-robin", name: "Robin Hale", email: "robin@farland.test" },
    company: { id: "c1", name: "Farland Studio" },
    role: "owner",
  } as const;
  const paid = (n: number) => ({
    id: `F-${String(1041 - n)}`,
    day: day((-9 - 30 * n) * DAY),
    amount: priceOf("team", "month"),
    status: "paid" as const,
    url: "#invoice",
  });
  return {
    ...fresh(),
    session: robin,
    known: { [robin.user.email]: robin },
    members: colleagues(),
    invites: [{ id: "i-1", email: "ana@farland.test", role: "member", sent: day(-2 * DAY), expires: day(5 * DAY) }],
    billing: {
      plan: "team",
      every: "month",
      status: "active",
      until: day(21 * DAY),
      card: visa,
      invoices: [paid(0), paid(1), paid(2)],
    },
  };
}

/** What the pretend backend holds when each part of the flow is opened on its own. */
export const scenes = {
  start: fresh,
  steps: (): Store => ({
    ...fresh(),
    session: { user: { id: "u-robin", name: "", email: "robin@farland.test" }, company: null, role: "owner" },
  }),
  settled,
  late: (): Store => {
    const store = settled();
    if (!store.billing) return store;
    const [last, ...rest] = store.billing.invoices;
    const invoices = [{ ...last, id: "F-1042", day: day(0), status: "failed" as const }, last, ...rest];
    return { ...store, billing: { ...store.billing, status: "past-due", until: day(7 * DAY), invoices } };
  },
  declined: (): Store => ({ ...settled(), on: ["decline"] }),
  ended: (): Store => ({ ...settled(), on: ["end"] }),
};
export type Scene = keyof typeof scenes;

export function setScene(scene: Scene): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(scenes[scene]()));
  } catch {
    // Refused in some private windows. The flow then starts from its beginning.
  }
}
