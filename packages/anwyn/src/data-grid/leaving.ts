// Leaving the page while something isn't saved: the browser asks first, and what's left is sent as it goes.

/** Gives a switch to keep the page while it's on. `last` is called as the page goes, if it does. */
export function guardLeaving(last: () => void): (on: boolean) => void {
  // A page that listens for this isn't kept for the Back button, so only while it's needed.
  const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
  return (on) => {
    const turn = on ? "addEventListener" : "removeEventListener";
    window[turn]("beforeunload", ask);
    window[turn]("pagehide", last);
  };
}
