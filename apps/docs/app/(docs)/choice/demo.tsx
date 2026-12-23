"use client";

import { useState } from "react";
import { Checkbox, RadioCards, Switch } from "anwyn/choice";
import "anwyn/choice.css";

const things = ["Walking boots", "Rain jacket", "Head torch", "Flask"];

export function EveningDemo() {
  return (
    <div className="mt-12 grid max-w-md gap-5">
      <Switch label="Porch light" hint="Left on until the last guest is in." defaultChecked />
      <Switch label="Wake me for the northern lights" hint="One soft knock, any hour." />
      <Switch label="Hot water bottle" />
    </div>
  );
}

export function PackingDemo() {
  const [packed, setPacked] = useState<string[]>(["Walking boots"]);
  const all = packed.length === things.length;
  return (
    <div className="mt-8 grid gap-3">
      <Checkbox
        label="Everything for the Quiraing"
        checked={all}
        indeterminate={!all && packed.length > 0}
        onChange={() => setPacked(all ? [] : things)}
      />
      <div className="grid gap-3 ps-8">
        {things.map((thing) => (
          <Checkbox
            key={thing}
            label={thing}
            checked={packed.includes(thing)}
            onChange={(e) => setPacked(e.target.checked ? [...packed, thing] : packed.filter((t) => t !== thing))}
          />
        ))}
      </div>
    </div>
  );
}

export function BreakfastDemo() {
  return (
    <RadioCards
      className="mt-8"
      label="Breakfast tomorrow"
      defaultValue="porridge"
      columns={3}
      options={[
        { value: "porridge", label: "Porridge", hint: "Cream and heather honey.", detail: "From 7:00" },
        { value: "kippers", label: "Kippers", hint: "Smoked down the road.", detail: "From 8:00" },
        { value: "basket", label: "A basket", hint: "Left at your door.", detail: "Any time" },
      ]}
    />
  );
}
