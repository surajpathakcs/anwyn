import type { ReactElement, Ref } from "react";
import type { Side } from "./rest";
import type { SwipeRowAction } from "./types";

interface ActionsProps {
  ref: Ref<HTMLDivElement>;
  side: Side;
  id: string;
  actions: readonly SwipeRowAction[];
  /** Only an open side can be reached by Tab or read out. */
  open: boolean;
  onChoose: (action: SwipeRowAction) => void;
}

/** The actions that lie beneath one end of the row. */
export function Actions({ ref, side, id, actions, open, onChoose }: ActionsProps): ReactElement {
  const outer = side === "start" ? 0 : actions.length - 1;
  return (
    <div ref={ref} id={id} className="anwyn-swipe-side" data-side={side} inert={!open}>
      {actions.map((action, i) => (
        <button
          key={action.id}
          type="button"
          className="anwyn-swipe-action"
          data-colour={action.colour ?? "neutral"}
          data-outer={i === outer ? "" : undefined}
          onClick={() => onChoose(action)}
        >
          <span className="anwyn-swipe-word">
            {action.icon === undefined ? null : (
              <span className="anwyn-swipe-icon" aria-hidden="true">
                {action.icon}
              </span>
            )}
            {action.label}
          </span>
        </button>
      ))}
    </div>
  );
}
