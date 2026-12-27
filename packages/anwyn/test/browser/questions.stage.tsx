import { useState, type ReactNode } from "react";
import { Questions, type Answers } from "../../dist/questions.js";

/** The first time it's sent, it's lost, or never heard of. It stands in a form, which hears nothing of it. */
export function Stage({ width = 420, dir, silent }: { width?: number; dir?: string; silent?: boolean }): ReactNode {
  const [heard, setHeard] = useState("");
  const [tries, setTries] = useState(0);
  const done = async (answers: Answers): Promise<void> => {
    setTries(tries + 1);
    await new Promise((resolve) => setTimeout(resolve, 50));
    if (silent && tries === 0) await new Promise(() => undefined);
    if (tries === 0) throw new Error("offline");
    setHeard(JSON.stringify(answers));
  };
  return (
    <form
      dir={dir}
      style={{ width, padding: 20 }}
      onSubmit={(event) => {
        event.preventDefault();
        setHeard("submitted");
      }}
    >
      <Questions
        aria-label="Your stay"
        onDone={done}
        items={[
          {
            id: "room",
            title: "Which room would you like?",
            options: ["The Byre", "The Loft", "The Boat Room"].map((label) => ({
              value: label,
              label,
              text: "Sleeps two",
            })),
          },
          {
            id: "note",
            title: "Anything else?",
            optional: true,
            other: true,
            multiple: true,
            options: [{ value: "soup", label: "Soup" }],
          },
        ]}
      />
      <output>{heard}</output>
    </form>
  );
}
