import { useState, type ReactNode } from "react";
import { Avatar, AvatarGroup } from "../../dist/avatar.js";

const names = ["Isla MacLeod", "Ruaridh Beaton", "Mhairi Nicolson", "Euan Gillies", "Finlay Ross", "Jean Martin"];

/** One whose photo can come or fail, and a row at the window's far edge. */
export function Stage(props: { src?: string }): ReactNode {
  const [asked, setAsked] = useState(0);
  return (
    <div>
      <Avatar name="Isla MacLeod" src={props.src} status="online" style={{ width: 48 }} />
      <div style={{ position: "fixed", top: 100, right: 20 }}>
        <AvatarGroup label="Staff" onMore={() => setAsked(asked + 1)}>
          {names.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
      </div>
      <output>{asked}</output>
    </div>
  );
}
