"use client";

import { Button } from "anwyn/button";
import "anwyn/button.css";
import { choice, Playground, type PlaygroundSpec } from "@/components/playground";

const controls = {
  tone: choice(["solid", "soft", "plain"]),
  status: choice(["idle", "busy", "done", "failed"]),
};

const spec: PlaygroundSpec<typeof controls> = {
  component: "Button",
  entry: "button",
  controls,
  colours: {
    "--anwyn-button-colour": { label: "Colour", default: "#262421" },
    "--anwyn-button-ink": { label: "Words", default: "#fbfaf6" },
  },
  children: "Save changes",
  render: (values, style) => (
    <div className="flex min-h-32 items-center justify-center">
      <Button {...values} style={style}>
        Save changes
      </Button>
    </div>
  ),
};

export const ButtonPlayground = () => <Playground spec={spec} />;
