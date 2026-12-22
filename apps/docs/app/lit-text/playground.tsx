"use client";

import { LitText } from "anwyn/lit-text";
import "anwyn/lit-text.css";
import { Playground, range, toggle, type PlaygroundSpec } from "@/components/playground";

const words = "The difference between something good and something great is attention to detail.";

const controls = {
  start: range(0.85, 0.5, 1, 0.05),
  end: range(0.45, 0, 0.5, 0.05),
  spread: range(3, 1, 12, 1),
  once: toggle(false),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "LitText",
  entry: "lit-text",
  controls,
  fixed: () => ({ as: "h2" }),
  children: words,
  render: (values, style) => (
    <LitText
      as="h2"
      {...values}
      style={style}
      className="text-[clamp(1.8rem,4.6vw,3rem)] font-medium leading-[1.12] tracking-tight"
    >
      {words}
    </LitText>
  ),
};

export const LitTextPlayground = () => <Playground spec={spec} />;
