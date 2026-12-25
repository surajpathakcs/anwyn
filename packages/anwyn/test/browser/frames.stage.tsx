import { useState, type ReactElement } from "react";
import { Browser, Phone, Tablet, type PhoneProps } from "../../dist/frames.js";

/** A phone with a long page in it, one with a film, and a browser. Or only the phone, in a box that scrolls. */
export function Stage({ box = false, ...props }: Partial<PhoneProps> & { box?: boolean }): ReactElement {
  const [pressed, setPressed] = useState(0);
  const page = (
    <div style={{ height: 3000, background: "linear-gradient(#cde, #654)" }}>
      <button type="button" style={{ width: 200, height: 100 }} onClick={() => setPressed(pressed + 1)}>
        Pressed {pressed}
      </button>
      <a href="#far" style={{ display: "block", marginTop: 2500 }}>
        Far down
      </a>
    </div>
  );
  if (box)
    return (
      <div id="box" style={{ height: 500, overflow: "auto" }}>
        <div style={{ height: 600 }} />
        <Phone {...(props as object)}>{page}</Phone>
        <div style={{ height: 600 }} />
      </div>
    );
  return (
    <>
      <div style={{ height: 1000 }} />
      <Phone {...(props as object)}>{page}</Phone>
      <Browser address="x.example">{page}</Browser>
      <Tablet src="/film.mp4" label="A film" />
      <div style={{ height: 1000 }} />
    </>
  );
}
