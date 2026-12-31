import { dayText, money } from "./amounts";
import type { InvoiceLine } from "./types";

interface PaperProps {
  from: string;
  client: string;
  email: string;
  number?: string;
  due: string;
  lines: readonly InvoiceLine[];
}

const faint = "text-muted-foreground";

/** An invoice as your client sees it. What isn't filled in yet stands there faintly. */
export function Paper({ from, client, email, number, due, lines }: PaperProps) {
  const filled = lines.filter(({ what, amount }) => what || amount > 0);
  const total = lines.reduce((sum, { amount }) => sum + amount, 0);
  return (
    <div className="rounded-2xl bg-background p-6 text-[0.9375rem] leading-relaxed shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_48px_-24px_rgb(0_0_0/0.18)] sm:p-8 dark:border dark:border-border">
      <div className="flex justify-between gap-6">
        <p className="min-w-0 font-medium break-words">{from}</p>
        <p className={`shrink-0 tabular-nums ${faint}`}>{number ? `Invoice ${number}` : "Invoice"}</p>
      </div>
      <p className="mt-10 text-5xl font-medium tracking-[-0.045em] break-words tabular-nums">{money(total)}</p>
      <p className={`mt-2 ${faint}`}>{due ? `To be paid by ${dayText(due)}` : "To be paid by a day you choose"}</p>
      <div className="mt-8 border-t border-border pt-4">
        <p className={`break-words ${client ? "" : faint}`}>{client || "Your client"}</p>
        <p className={`break-words ${faint}`}>{email || "Their email"}</p>
      </div>
      <ul className="mt-4 space-y-2 border-t border-border pt-4">
        {(filled.length > 0 ? filled : [{ what: "", amount: 0 }]).map(({ what, amount }, i) => (
          <li key={i} className="flex justify-between gap-6">
            <span className={`min-w-0 break-words ${what ? "" : faint}`}>{what || "What it’s for"}</span>
            <span className={`shrink-0 tabular-nums ${amount > 0 ? "" : faint}`}>{money(amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
