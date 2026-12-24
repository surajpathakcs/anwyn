import type { ReactNode } from "react";
import { Combobox, MultiCombobox } from "../../dist/combobox.js";

const options = ["Walking boots", "Packed lunch", "Cot", "Dog bed", "Map", "Binoculars"].map((label) => ({
  value: label,
  label,
}));

/** Several things to choose, or `one` with something chosen, in a form with room below for the list. */
export function Stage({ one }: { one?: boolean }): ReactNode {
  return (
    <form style={{ paddingBlock: "40px 500px" }} onSubmit={(event) => event.preventDefault()}>
      {one ? (
        <Combobox label="What do you need?" name="kit" options={options} defaultValue="Cot" />
      ) : (
        <MultiCombobox label="What do you need?" name="kit" options={options} />
      )}
    </form>
  );
}
