import { useState, type ReactElement } from "react";
import { Browser, Phone, Tablet, type PhoneProps } from "../../dist/frames.js";

/** A phone with a long page in it, one with a film, and a browser. */
export function Stage(props: Partial<PhoneProps>): ReactElement {
  const [pressed, setPressed] = useState(0);
  const page = (
    <div style={{ height: 3000, background: "linear-gradient(#cde, #654)" }}>
      <button type="button" style={{ width: 200, height: 100 }} onClick={() => setPressed(pressed + 1)}>
        Pressed {pressed}
      </button>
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
