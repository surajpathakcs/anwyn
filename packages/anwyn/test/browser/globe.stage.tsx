import type { ReactElement } from "react";
import { Globe, type GlobeProps } from "../../dist/globe.js";

const places = [
  { id: "skye", at: [57.3, -6.2], label: "Isle of Skye", content: <a href="#rooms">Four rooms</a> },
  { id: "lisbon", at: [38.72, -9.14], label: "Lisbon", content: "31 guests" },
  { id: "oslo", at: [59.91, 10.75], label: "Oslo", content: "44 guests" },
  { id: "nairobi", at: [-1.29, 36.82], label: "Nairobi", content: "9 guests" },
  { id: "boston", at: [42.36, -71.06], label: "Boston", content: "52 guests" },
  { id: "kathmandu", at: [27.72, 85.32], label: "Kathmandu", content: "12 guests" },
  { id: "sydney", at: [-33.87, 151.21], label: "Sydney", content: "17 guests" },
] as const;
const routes = places.slice(1).map(({ id }) => ({ from: id, to: "skye" }));

/** The sun is a moment in ms here, as props come through JSON. `which` is another world when it changes. */
export function Stage({
  at,
  many = 1,
  which = 0,
  ...rest
}: Partial<Omit<GlobeProps, "sun">> & { at?: number | false; many?: number; which?: number }): ReactElement {
  const sun = at === undefined ? "now" : at === false ? false : new Date(at);
  return (
    <>
      {Array.from({ length: many }, (_, i) => (
        <Globe
          key={`${String(which)}-${String(i)}`}
          label="Where our guests come from"
          places={places}
          routes={routes}
          sun={sun}
          {...rest}
        />
      ))}
    </>
  );
}
