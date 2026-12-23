import type { ReactElement } from "react";
import { Checkbox, RadioCards, Switch } from "../../dist/choice.js";

export function Stage(): ReactElement {
  return (
    <form style={{ width: 480, padding: 24 }}>
      <Switch label="Porch light" name="porch" />
      <Checkbox label="Head torch" name="torch" />
      <RadioCards
        label="Breakfast"
        name="breakfast"
        defaultValue="porridge"
        columns={2}
        options={[
          { value: "porridge", label: "Porridge" },
          { value: "kippers", label: "Kippers" },
        ]}
      />
    </form>
  );
}
