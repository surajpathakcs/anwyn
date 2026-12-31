"use client";

import { useEffect, type ComponentProps } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";

/** Once this has gone, and the focus with it, the focus goes to the element with this id, and not to nowhere. */
export function useLanding(id: string): void {
  useEffect(
    () => () => {
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) document.getElementById(id)?.focus({ preventScroll: true });
      });
    },
    [id],
  );
}

/** A button that goes away once it has done its work. `landing` is the id of what gets the focus then. */
export function GoingButton({ landing, ...rest }: ComponentProps<typeof Button> & { landing: string }) {
  useLanding(landing);
  return <Button {...rest} />;
}
