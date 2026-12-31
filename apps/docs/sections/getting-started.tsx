"use client";

import { useId, useState } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";

export interface StartStep {
  id: string;
  title: string;
  /** Why it's worth doing, in a sentence. */
  text: string;
  isDone: boolean;
  /** A link to where it's done, or something to do right here. Return a promise and the button shows the wait. */
  action: { label: string; href: string } | { label: string; onPress: () => unknown };
}

export interface GettingStartedProps {
  steps: StartStep[];
  /** They've put it away. Save that with their account, and leave this out from then on. */
  onHide: () => unknown;
}

const folds =
  "grid transition-[grid-template-rows,opacity] duration-380 ease-[cubic-bezier(0.4,0,0.1,1)] motion-reduce:transition-none";

/** The first few things to do, one open at a time. It knows which is next, and goes when it's done. */
export function GettingStarted({ steps, onHide }: GettingStartedProps) {
  const id = useId();
  const done = steps.filter(({ isDone }) => isDone).length;
  const isFinished = done === steps.length;
  // What they opened themselves counts until another step is done. Then the next one opens.
  const [opened, setOpened] = useState<{ step: string | undefined; when: number }>();
  const open = opened?.when === done ? opened.step : steps.find(({ isDone }) => !isDone)?.id;
  const [isHidden, setIsHidden] = useState(false);

  async function hide(): Promise<void> {
    setIsHidden(true);
    try {
      await onHide();
    } catch {
      setIsHidden(false);
    }
  }

  return (
    <div inert={isHidden} className={`${folds} ${isHidden ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"}`}>
      <div className="min-h-0 overflow-hidden">
        <section
          aria-labelledby={`${id}-title`}
          className="rounded-3xl border border-border bg-background p-5 text-foreground sm:p-6"
        >
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 44 44" aria-hidden="true" className="size-11 shrink-0 -rotate-90">
              <circle cx="22" cy="22" r="19" fill="none" strokeWidth="4" className="stroke-foreground/10" />
              <circle
                cx="22"
                cy="22"
                r="19"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${steps.length > 0 ? (done / steps.length) * 100 : 0} 100`}
                className={`stroke-(--anwyn-brand,currentColor) transition-[stroke-dasharray] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${done === 0 ? "opacity-0" : ""}`}
              />
            </svg>
            <div className="min-w-0 flex-1">
              <h2 id={`${id}-title`} className="text-lg font-medium tracking-[-0.015em]">
                {isFinished ? "You’re all set" : "Getting started"}
              </h2>
              <p role="status" className="text-[0.9375rem] text-muted-foreground">
                {isFinished ? "That was everything." : `${done} of ${steps.length} done`}
              </p>
            </div>
            <Button variant={isFinished ? "solid" : "plain"} className={isFinished ? "" : "-mr-3"} onClick={hide}>
              {isFinished ? "Done" : "Hide"}
            </Button>
          </div>

          <ol className="mt-4 divide-y divide-border border-t border-border">
            {steps.map(({ id: step, title, text, isDone, action }) => {
              const isOpen = open === step;
              return (
                <li key={step} className="last:-mb-2">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${id}-${step}`}
                      onClick={() => setOpened({ step: isOpen ? undefined : step, when: done })}
                      className="group flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg text-left outline-offset-2"
                    >
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors duration-500 ${
                          isDone
                            ? "bg-(--anwyn-brand,var(--foreground)) text-(--anwyn-brand-ink,var(--background))"
                            : "border-[1.5px] border-foreground/25"
                        }`}
                      >
                        {isDone ? (
                          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                            <path
                              d="m3.500 8.300 3 3 6-6.300"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
                      </span>
                      <span className={`flex-1 font-medium ${isDone ? "text-muted-foreground" : ""}`}>
                        {title}
                        {isDone ? <span className="sr-only">, done</span> : null}
                      </span>
                      <svg
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                        className="size-4 text-muted-foreground transition-[rotate,color] duration-300 group-hover:text-foreground group-aria-expanded:rotate-180 motion-reduce:transition-none"
                      >
                        <path
                          d="m4 6 4 4 4-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.500"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </h3>
                  <div
                    id={`${id}-${step}`}
                    inert={!isOpen}
                    className={`${folds} ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <div className="overflow-hidden">
                      <div className="pr-6 pb-5 pl-9">
                        <p className="max-w-md leading-relaxed text-pretty text-muted-foreground">{text}</p>
                        {/* Folds with its step once that's done, rather than vanishing from it. */}
                        <div
                          inert={isDone}
                          className={`${folds} ${isDone ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"}`}
                        >
                          {/* The room around it is for the focus ring. */}
                          <div className="-m-1 overflow-hidden p-1">
                            {"href" in action ? (
                              <Button href={action.href} className="mt-4">
                                {action.label}
                              </Button>
                            ) : (
                              <Button onClick={action.onPress} className="mt-4">
                                {action.label}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
