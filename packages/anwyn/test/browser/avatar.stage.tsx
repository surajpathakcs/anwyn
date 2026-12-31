import { useState, type ReactNode } from "react";
import { Avatar, AvatarGroup } from "../../dist/avatar.js";

const names = ["Isla MacLeod", "Ruaridh Beaton", "Mhairi Nicolson", "Euan Gillies", "Finlay Ross", "Jean Martin"];

/** One whose photo can come or fail, and a row at the window's far edge. Or `many` in a row, on a page of any width. */
export function Stage(props: { src?: string; many?: number; grows?: boolean }): ReactNode {
  const [asked, setAsked] = useState(0);
  if (props.many)
    return (
      <AvatarGroup label="Guests" max={props.many} total={props.many + 116}>
        {Array.from({ length: props.many }, (_, i) => (
          <Avatar key={i} name={`Guest ${i}`} />
        ))}
      </AvatarGroup>
    );
  return (
    <div>
      <Avatar name="Isla MacLeod" src={props.src} status="online" style={{ width: 48 }} />
      <div style={{ position: "fixed", top: 100, right: 20 }}>
        <AvatarGroup
          label="Staff"
          max={props.grows && asked ? names.length : undefined}
          onMore={() => setAsked(asked + 1)}
        >
          {names.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
      </div>
      <output>{asked}</output>
    </div>
  );
}
