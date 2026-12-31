import { Button } from "anwyn/button";
import "anwyn/button.css";
import { ways } from "./base";

const googleMark = (
  <svg viewBox="0 0 18 18" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
    />
    <path
      fill="#34A853"
      d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
    />
    <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
    <path
      fill="#EA4335"
      d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
    />
  </svg>
);
const keyMark = (
  <svg
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="6" cy="6.500" r="3.250" />
    <path d="M8.400 8.800 15 15.400M12.300 12.700l1.700-1.700" />
  </svg>
);

export type Way = "google" | "passkey";

const choices = [
  { way: "google", mark: googleMark, words: "Continue with Google" },
  { way: "passkey", mark: keyMark, words: "Use a passkey" },
] as const;

/** The ways in that need nothing typed. Those switched off in `base.ts` aren't here, and with none there's no "or". */
export function OtherWays({ busy, onWay }: { busy: string | null; onWay: (way: Way) => void }) {
  const open = choices.filter(({ way }) => ways[way]);
  if (open.length === 0) return <div className="h-9" />;
  return (
    <>
      <div className="mt-9 grid gap-3">
        {open.map(({ way, mark, words }) => (
          <Button
            key={way}
            variant="soft"
            className="w-full"
            disabled={busy !== null && busy !== way}
            status={busy === way ? "busy" : "idle"}
            onClick={() => onWay(way)}
          >
            {mark} {words}
          </Button>
        ))}
      </div>
      <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}
