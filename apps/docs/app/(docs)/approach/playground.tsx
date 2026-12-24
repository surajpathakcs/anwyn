"use client";

import { useEffect, useRef } from "react";
import {
  FRAME,
  NUMBERS,
  PICTURES,
  PLAY,
  READY,
  readSettings,
  SETTINGS,
  toQuery,
  WORDS,
} from "@/app/frames/approach/settings";
import {
  Playground,
  picture,
  pictureInCode,
  range,
  source,
  text,
  words,
  type PlaygroundSpec,
} from "@/components/playground";

const number = (name: keyof typeof NUMBERS, label?: string, unit?: string, prop = true) => {
  const { initial, min, max, step } = NUMBERS[name];
  return range(initial, min, max, step, { label, unit, prop });
};
const line = (name: keyof typeof WORDS) => text(WORDS[name].initial, WORDS[name].max, { prop: false });

const controls = {
  title: line("title"),
  words: line("words"),
  link: line("link"),
  picture: picture(PICTURES, { prop: false }),
  width: number("width", "start", "%", false),
  corners: number("corners", undefined, "em", false),
  length: number("length"),
  shade: number("shade"),
};

const button =
  "inline-flex min-h-11 items-center rounded-full px-4 text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2";

/** The frame the piece runs in, kept told of the settings. */
function LiveFrame({ values }: { values: unknown }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(values);

  const post = (message: object): void => frame.current?.contentWindow?.postMessage(message, location.origin);

  useEffect(() => {
    latest.current = values;
    post({ type: SETTINGS, settings: values });
  }, [values]);

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>): void => {
      const from = frame.current?.contentWindow;
      if (event.origin !== location.origin || event.source !== from) return;
      if ((event.data as { type?: unknown } | null)?.type === READY) post({ type: SETTINGS, settings: latest.current });
    };
    addEventListener("message", onMessage);
    // Loaded only once we're listening, so that its "ready" isn't missed.
    if (frame.current) frame.current.src = FRAME;
    return () => removeEventListener("message", onMessage);
  }, []);

  const query = toQuery(readSettings(values, typeof location === "undefined" ? "" : location.origin));

  return (
    <>
      <iframe ref={frame} title="Approach, live" className="aspect-[16/10] min-h-[30rem] w-full rounded-3xl bg-code" />
      <div className="mt-2 flex justify-center gap-1">
        <button type="button" className={`${button} motion-reduce:hidden`} onClick={() => post({ type: PLAY })}>
          Play
        </button>
        <a href={query ? `${FRAME}?${query}` : FRAME} target="_blank" rel="noreferrer" className={button}>
          Full screen
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </>
  );
}

const spec: PlaygroundSpec<typeof controls> = {
  component: "Approach",
  entry: "approach",
  controls,
  fixed: ({ picture, title, width, corners }) => {
    const alt = PICTURES.find(({ src }) => src === picture)?.alt ?? "Your photo";
    const from = {
      ...(width === NUMBERS.width.initial ? {} : { width: `${width}%` }),
      ...(corners === NUMBERS.corners.initial ? {} : { radius: `${corners}em` }),
    };
    return {
      media: source(`<img src=${JSON.stringify(pictureInCode(picture))} alt=${JSON.stringify(alt)} />`),
      title: title || undefined,
      from: Object.keys(from).length > 0 ? from : undefined,
    };
  },
  children: (values) =>
    [values.words && `<p>${words(values.words)}</p>`, values.link && `<a href="#">${words(values.link)}</a>`]
      .filter(Boolean)
      .join("\n"),
  render: (values) => <LiveFrame values={values} />,
};

export const ApproachPlayground = () => <Playground spec={spec} />;
