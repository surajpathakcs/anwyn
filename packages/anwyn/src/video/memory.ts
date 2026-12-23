// The volume and captions a visitor chose, for every film of their visit. No React.

export interface Choices {
  volume: number;
  muted: boolean;
  /** The language of the captions that are on. */
  captions: string | null;
}

const KEY = "anwyn-video";

export function recall(): Partial<Choices> {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    if (!kept || typeof kept !== "object") return {};
    const { volume, muted, captions }: Partial<Record<keyof Choices, unknown>> = kept;
    return {
      volume: typeof volume === "number" ? volume : undefined,
      muted: muted === true,
      captions: typeof captions === "string" ? captions : null,
    };
  } catch {
    return {}; // storage is off, or holds something else
  }
}

export function remember(choices: Partial<Choices>): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...recall(), ...choices }));
  } catch {
    // Storage is off: they hold for this film only.
  }
}
