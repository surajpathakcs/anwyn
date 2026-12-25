import { useState, type ReactNode } from "react";
import { Words, type WordsProps } from "../../dist/words.js";

/** A sentence with a changing word in the middle, a line after it, and a button that asks for another. */
export function Stage({
  before = "A room for ",
  after = ", by the sea.",
  size = 56,
  words = ["writers", "walkers", "two", "the dog"],
  next,
  font = "500 {}px/1.3 Georgia, serif",
  align,
  link,
  ...rest
}: Partial<WordsProps> & {
  before?: string;
  after?: string;
  size?: number;
  words?: string | string[];
  next?: string;
  font?: string;
  align?: "center";
  link?: boolean;
}): ReactNode {
  const [other, setOther] = useState(false);
  const word = <Words {...rest}>{other && next ? next : words}</Words>;
  return (
    <div style={{ font: font.replace("{}", String(size)), textAlign: align }}>
      <p id="line" style={{ margin: 0 }}>
        {before}
        {link ? <a href="#x">{word}</a> : word}
        {after}
      </p>
      <p id="after" style={{ font: "16px/1.5 system-ui" }}>
        After. <button onClick={() => setOther(true)}>Other</button>
      </p>
    </div>
  );
}
