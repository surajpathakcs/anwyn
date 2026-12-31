"use client";

import { useRef, useState } from "react";
import { PieceNav } from "./piece-nav";

/** The menu of pieces where there is no room for it beside the page. */
export function Drawer({ className }: { className: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wanted, setWanted] = useState(false); // a hundred links, not made until someone asks
  const close = () => dialog.current?.close();
  const open = () => {
    setWanted(true);
    dialog.current?.showModal();
    dialog.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "center" });
  };
  return (
    <>
      <button type="button" className={className} onClick={open}>
        Menu
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        onClick={(event) => event.target === event.currentTarget && close()}
        className="site-drawer m-0 h-dvh max-h-none w-[min(20rem,85vw)] max-w-none bg-background text-foreground"
      >
        <div data-nav-scroll className="h-full overflow-y-auto overscroll-contain px-3 pt-3 pb-10">
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={close}
              className="cursor-pointer rounded-md px-3 py-2 text-sm text-muted transition-colors hover:text-foreground"
            >
              Close
            </button>
          </div>
          {wanted ? <PieceNav onGo={close} /> : null}
        </div>
      </dialog>
    </>
  );
}
