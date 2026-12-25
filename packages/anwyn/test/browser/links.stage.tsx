import { useState, type ReactElement } from "react";
import { Links, Node, type LinksProps } from "../../dist/links.js";

const box = { position: "absolute", width: 100, height: 60, background: "#8884" } as const;

/** Moved by a rule of the page that goes by an attribute, and by one that rests for its first half. */
const rules = `
  .by-rule [data-far] { padding-top: 60px }
  @keyframes rests { 0%, 50% { translate: 0 0 } 75% { translate: 0 80px } 100% { translate: 0 0 } }
  .rests { animation: rests 5000ms linear infinite }
  @keyframes pales { to { opacity: 0.3 } }
  .pales { animation: pales 1s infinite alternate; width: 10px; height: 10px; background: red }
`;

interface StageProps extends Partial<LinksProps> {
  failed?: boolean;
  scale?: number;
  rests?: boolean;
  /** Something that never moves a node runs inside one. */
  pales?: boolean;
}

/** Three things: one that can be pulled, one that is moved by a press, and one that comes and goes. */
export function Stage({ failed = false, scale = 1, rests, pales, links, ...props }: StageProps): ReactElement {
  const [far, setFar] = useState(false);
  const [there, setThere] = useState(true);
  return (
    <div
      className="by-rule"
      style={{ transform: scale === 1 ? undefined : `scale(${String(scale)})`, transformOrigin: "0 0" }}
    >
      <style>{rules}</style>
      <button type="button" onClick={() => setFar(!far)}>
        Move
      </button>
      <button type="button" onClick={() => setThere(!there)}>
        Take away
      </button>
      <Links
        {...props}
        style={{ height: 420 }}
        links={
          links ?? [
            { from: "a", to: "b", flow: !failed, state: failed ? "failed" : "idle", label: "asks" },
            { from: "a", to: "c" },
          ]
        }
      >
        <Node id="a" name="Alder" pull style={{ ...box, left: 10, top: 20 }} />
        <div style={{ transition: "translate 200ms linear", translate: far ? "0 80px" : "0 0" }}>
          <div className={rests ? "rests" : undefined}>
            <div id="ruled">
              <Node id="b" style={{ ...box, position: "relative", left: 340, top: 30 }}>
                {pales ? <div className="pales" /> : null}
              </Node>
            </div>
          </div>
        </div>
        {there ? <Node id="c" style={{ ...box, left: 30, top: 300 }} /> : null}
      </Links>
      <div style={{ height: 1500 }} />
    </div>
  );
}
