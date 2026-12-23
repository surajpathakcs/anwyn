import type { ReactNode } from "react";
import { MultiCombobox } from "../../dist/combobox.js";

const options = ["Walking boots", "Packed lunch", "Cot", "Dog bed", "Map", "Binoculars"].map((label) => ({
  value: label,
  label,
}));

/** Several things to choose, in a form, with room below for the list. */
export function Stage(): ReactNode {
  return (
    <form style={{ paddingBlock: "40px 500px" }} onSubmit={(event) => event.preventDefault()}>
      <MultiCombobox label="What do you need?" name="kit" options={options} />
    </form>
  );
}
