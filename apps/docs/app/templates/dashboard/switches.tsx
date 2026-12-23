import { Switch } from "anwyn/choice";
import "anwyn/choice.css";
import { switches, type SwitchId } from "./content";
import { Heading } from "./heading";

interface SwitchesProps {
  on: Record<SwitchId, boolean>;
  onChange: (id: SwitchId, value: boolean) => void;
}

export function Switches({ on, onChange }: SwitchesProps) {
  return (
    <section id="house" aria-labelledby="house-title" className="scroll-mt-6">
      <Heading id="house-title">The house</Heading>
      <div className="grid gap-4">
        {switches.map((item) => (
          <Switch
            key={item.id}
            label={item.label}
            hint={item.hint}
            checked={on[item.id]}
            onChange={(event) => onChange(item.id, event.target.checked)}
          />
        ))}
      </div>
    </section>
  );
}
