import type { ReactElement } from "react";
import { Terminal, type TerminalProps } from "../../dist/terminal.js";

/** One below the fold, with a command longer than a phone is wide. */
export const Stage = (props: Partial<TerminalProps> & { above?: number; linked?: boolean }): ReactElement => {
  const { above = 0, linked = false, ...rest } = props;
  return (
    <>
      <div style={{ height: above }} />
      <Terminal
        title="~/house"
        steps={[
          { run: "npm create guest-house -- --rooms=4 --name=the-end-of-the-road" },
          { out: linked ? <a href="#house">The house</a> : "Making the beds" },
          { ask: "Open the door?", answer: "yes" },
        ]}
        {...rest}
      />
    </>
  );
};
