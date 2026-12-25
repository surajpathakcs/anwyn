import { useState, type ReactElement } from "react";
import { Links, Node, type LinksProps } from "../../dist/links.js";

const box = { position: "absolute", width: 100, height: 60, background: "#8884" } as const;

/** Three things: one that can be pulled, one that is moved by a press, and one that comes and goes. */
export function Stage({ failed = false, ...props }: Partial<LinksProps> & { failed?: boolean }): ReactElement {
  const [far, setFar] = useState(false);
  const [there, setThere] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setFar(!far)}>
        Move
      </button>
      <button type="button" onClick={() => setThere(!there)}>
        Take away
      </button>
      <Links
        {...props}
        style={{ height: 420 }}
        links={[
          { from: "a", to: "b", flow: !failed, state: failed ? "failed" : "idle", label: "asks" },
          { from: "a", to: "c" },
        ]}
      >
        <Node id="a" name="Alder" pull style={{ ...box, left: 10, top: 20 }} />
        <div style={{ transition: "translate 200ms linear", translate: far ? "0 80px" : "0 0" }}>
          <Node id="b" style={{ ...box, left: 340, top: 30 }} />
        </div>
        {there ? <Node id="c" style={{ ...box, left: 30, top: 300 }} /> : null}
      </Links>
      <div style={{ height: 1500 }} />
    </>
  );
}
