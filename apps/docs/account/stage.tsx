import type { ReactNode } from "react";
import { product } from "./base";

/** Comes in softly: put it on what replaces something else, with a `key` for each. */
export const rise =
  "transition-[opacity,translate] duration-600 ease-[cubic-bezier(0.2,0.8,0.2,1)] starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none";

interface StageProps {
  /** Over the form, at the end of the top line. */
  aside?: ReactNode;
  /** Lies on the photograph, on wide screens. */
  picture?: ReactNode;
  children: ReactNode;
}

/** A form on one side and a photograph on the other. The photograph stays while the form changes. */
export function Stage({ aside, picture, children }: StageProps) {
  return (
    <div className="grid min-h-svh bg-background p-3 text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-w-0 flex-col px-3 py-4 sm:px-8">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <span className="text-lg font-medium tracking-[-0.03em]">{product.name}</span>
          {aside}
        </div>
        <main className="m-auto w-full max-w-sm py-12">{children}</main>
      </div>
      <div className="relative hidden overflow-hidden rounded-3xl lg:block">
        <img src={product.photo} alt={product.photoAlt} className="absolute inset-0 size-full object-cover" />
        {picture ? <div className="absolute inset-0 grid place-items-center p-10">{picture}</div> : null}
      </div>
    </div>
  );
}

/** A page's title and the line under it. */
export function Title({ children, text }: { children: ReactNode; text?: ReactNode }) {
  return (
    <header>
      <h1 className="text-3xl font-medium tracking-[-0.035em] text-balance sm:text-4xl">{children}</h1>
      {text ? <p className="mt-3 leading-7 text-pretty text-muted-foreground">{text}</p> : null}
    </header>
  );
}
