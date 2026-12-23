import type { ReactNode } from "react";

export function Heading({ id, children, aside }: { id: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} className="text-base font-medium">
        {children}
      </h2>
      {aside && <p className="text-sm text-(--quiet)">{aside}</p>}
    </div>
  );
}
