"use client";

import { Anatomy } from "anwyn/anatomy";
import "anwyn/anatomy.css";
import { Playground, choice, toggle, type PlaygroundSpec } from "@/components/playground";

const controls = {
  show: choice(["always", "hover"], { prop: false }),
  outlines: toggle(true, { label: "child outlines", prop: false }),
  unit: choice(["px", "rem"]),
  note: toggle(true),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Anatomy",
  entry: "anatomy",
  controls,
  colours: {
    "--anwyn-an-accent": { label: "Accent", default: "#6d8fb3" },
    "--anwyn-an-line": { label: "Lines", default: "#9a968d" },
  },
  fixed: ({ show, outlines }) => ({ show, ...(outlines ? {} : { depth: 0 }) }),
  children: '<article className="card">{/* your card */}</article>',
  render: ({ outlines, ...values }, style) => (
    <div className="px-4 pb-10">
      <Anatomy {...values} depth={outlines ? 1 : 0} name="card" style={style}>
        <article className="mx-auto mt-16 flex w-full max-w-[18rem] flex-col gap-4 rounded-xl border border-edge bg-background p-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed sample photo; the page measures the element, not the loader */}
          <img
            src="/samples/p1050.jpg"
            width={900}
            height={1100}
            alt="Pale sea stacks in a dark green cove under a cloudy sky"
            className="aspect-[4/3] w-full rounded-lg object-cover"
            data-anwyn-measure="photo"
          />
          <div className="flex flex-col gap-1">
            <h3 className="font-medium">The cove, early</h3>
            <p className="text-sm text-muted">Sea stacks under a low sky</p>
          </div>
        </article>
      </Anatomy>
    </div>
  ),
};

export const AnatomyPlayground = () => <Playground spec={spec} />;
