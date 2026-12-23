import type { ReactElement } from "react";

export function Icon({ d, className }: { d: string; className?: string }): ReactElement {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
