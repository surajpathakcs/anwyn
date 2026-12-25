"use client";

import type { ReactElement } from "react";
import { Terminal } from "anwyn/terminal";
import "anwyn/terminal.css";

export const HouseDemo = (): ReactElement => (
  <Terminal
    className="mt-12"
    title="~/guest-house"
    steps={[
      { run: "npm create guest-house" },
      { ask: "What is it called?", answer: "The house at the end of the road" },
      { ask: "How many rooms?", answer: "4" },
      { out: "Making the beds…", after: 500 },
      {
        out: (
          <>
            <mark>✓</mark> Four rooms, a calendar and a front page{"\n"}
            <mark>✓</mark> Open at <b>localhost:3000</b>
          </>
        ),
        after: 1300,
      },
      { run: "npm run publish" },
      {
        out: (
          <>
            <mark>✓</mark> The door is open: <b>theguesthouse.example</b>
          </>
        ),
        after: 1100,
      },
    ]}
  />
);

export const ShortDemo = (): ReactElement => <Terminal className="mt-6 max-w-sm" steps={[{ run: "npm i anwyn" }]} />;
