// The line that says which zone the times are in, with a real list laid over it.
import type { ReactElement } from "react";
import { useHydrated } from "../internal/hydrated";
import { Icon } from "./icon";
import { zoneName } from "./slots";
import type { BookingLabels } from "./types";
import type { BookingState } from "./use-booking";

function allZones(current: string): string[] {
  const own = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const all = "supportedValuesOf" in Intl ? Intl.supportedValuesOf("timeZone") : [own()];
  return [...new Set([current, "UTC", ...all])].sort();
}

export function ZoneLine({ state, labels }: { state: BookingState; labels: BookingLabels }): ReactElement {
  const { view, zone, at, times, free, inMonth, open, busy } = state;
  const hydrated = useHydrated();
  // The offset is the one in force at the times being looked at.
  const sample =
    (view === "summary" || view === "done" ? at : null) ?? times.at(0)?.at ?? free.get(inMonth[0])?.at(0)?.at;
  const zoneText = labels.zone(zoneName(zone, sample ?? open[0]));
  return (
    <div className="anwyn-book-zone">
      <Icon d="M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM1.75 8h12.5M8 1.75c-4 3.5-4 9 0 12.5 4-3.5 4-9 0-12.5" />
      <span aria-hidden="true">{zoneText}</span>
      <select
        aria-label={`${labels.zoneLabel}, ${zoneText}`}
        value={zone}
        disabled={busy}
        onChange={(event) => state.changeZone(event.target.value)}
      >
        {(hydrated ? allZones(zone) : [zone]).map((name) => (
          <option key={name} value={name}>
            {name.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </div>
  );
}
