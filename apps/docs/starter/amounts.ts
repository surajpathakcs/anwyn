// Money is kept in whole pence and days as "2026-12-30", so nothing is ever a rounding or a time zone out.
export const locale = "en-GB";
export const pounds = { style: "currency", currency: "GBP" } as const;

/** 124000 as "£1,240", and 124050 as "£1,240.50". */
export const money = (pence: number): string =>
  new Intl.NumberFormat(locale, { ...pounds, minimumFractionDigits: pence % 100 ? 2 : 0 }).format(pence / 100);

/**
 * What someone typed as pence: "1,240.50", "£ 860". Null if it isn't an amount, or if we'd have to guess: "12,50" is
 * 12.50 to some, and 1,250 to others.
 */
export function toPence(typed: string): number | null {
  const bare = typed.trim().replace(/^£\s*/, "");
  if (!/^(\d{1,7}|\d{1,3}(,\d{3}){1,2})(\.\d{1,2})?$/.test(bare)) return null;
  return Math.round(Number(bare.replaceAll(",", "")) * 100);
}

/** Today, where they are, some days on or back. */
export function dayFrom(days = 0): string {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + days)).toISOString().slice(0, 10);
}
export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** "3 Nov 2026" */
export const dayText = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/** "today", "in 4 days", "12 days ago" */
export const awayText = (day: string): string =>
  new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(daysBetween(dayFrom(), day), "day");
/** "12 days late" */
export function lateText(due: string): string {
  const days = daysBetween(due, dayFrom());
  return days === 1 ? "1 day late" : `${String(days)} days late`;
}
