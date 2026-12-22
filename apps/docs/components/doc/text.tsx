import type { ReactNode } from "react";

export const h2 = "mt-20 text-2xl font-medium tracking-tight";
export const h3 = "mt-10 text-lg font-medium tracking-tight";
export const p = "mt-4 leading-7 text-foreground/85";

export function Code({ children }: { children: string }) {
  return (
    <pre className="my-6 overflow-x-auto rounded-lg bg-code px-5 py-4 font-mono text-[13px] leading-6">
      <code>{children.trim()}</code>
    </pre>
  );
}

export function C({ children }: { children: ReactNode }) {
  return <code className="rounded bg-code px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}
