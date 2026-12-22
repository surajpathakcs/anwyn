"use client";

import { Letter } from "anwyn/letter";
import "anwyn/letter.css";
import { Playground, choice, text, toggle, type PlaygroundSpec } from "@/components/playground";

// The open control decides, so the letter's own requests to open or fold go nowhere.
const ignore = (): void => {};

const controls = {
  open: toggle(true, { prop: false }),
  seal: text("S", 2, { prop: false }),
  theme: choice(["auto", "light", "dark"]),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Letter",
  entry: "letter",
  controls,
  colours: {
    "--anwyn-letter-paper": { label: "Paper", default: "#f7f3ea" },
    "--anwyn-letter-ink": { label: "Ink", default: "#2c2a26" },
    "--anwyn-letter-wax": { label: "Wax", default: "#8e2b22" },
  },
  fixed: ({ seal, open }) => ({ seal, open }),
  children: "<p>Dear reader,</p>\n<p>Write any time. I read every letter.</p>",
  render: (values, style) => (
    <Letter {...values} onOpenChange={ignore} style={style} className="mx-auto">
      <p>Dear reader,</p>
      <p className="mt-4">Write any time. I read every letter.</p>
    </Letter>
  ),
};

export const LetterPlayground = () => <Playground spec={spec} />;
