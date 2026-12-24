import type { ReactElement, ReactNode } from "react";
import type { CardHandlers } from "./use-board";

interface CardProps {
  id: string;
  name: string;
  roleDescription: string;
  helpId: string;
  lifted: boolean;
  opens: boolean;
  handlers: CardHandlers;
  children: ReactNode;
}

export function Card({
  id,
  name,
  roleDescription,
  helpId,
  lifted,
  opens,
  handlers,
  children,
}: CardProps): ReactElement {
  return (
    <li
      {...handlers}
      className="anwyn-board-card"
      data-key={id}
      data-anwyn-lifted={lifted || undefined}
      data-anwyn-opens={opens || undefined}
      tabIndex={0}
      aria-label={name}
      aria-roledescription={roleDescription}
      aria-describedby={helpId}
    >
      {children}
    </li>
  );
}
