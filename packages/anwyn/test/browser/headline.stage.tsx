import { useState, type ReactNode } from "react";
import { Headline } from "../../dist/headline.js";

/** A headline with a tight line height, accents and descenders, a long way down the page. */
export function Stage({ when = "view" }: { when?: "view" | "mount" }): ReactNode {
  const [done, setDone] = useState(false);
  return (
    <div style={{ paddingBlock: "0 1200px" }}>
      <Headline
        when={when}
        onArrive={() => setDone(true)}
        data-done={done || undefined}
        style={{ font: "500 56px/0.9 Georgia, serif", margin: 0 }}
      >
        Quietly by the grey sea, <em>Ågnes</em> keeps a <a href="#rooms">guest house</a> for tired, happy people.
      </Headline>
      <p id="after">After.</p>
    </div>
  );
}
