// Reads a YouTube or Vimeo address, and writes the ones we use. Pure: no DOM.
// The address is untrusted: only ids and a time that match a strict pattern come out of it.

export type Provider = "youtube" | "vimeo";

export interface Film {
  provider: Provider;
  id: string;
  /** The key of an unlisted Vimeo film. */
  hash?: string;
  /** Where to start, in whole seconds. */
  start: number;
  /** A YouTube Short. */
  tall: boolean;
}

export const ORIGINS: Record<Provider, string> = {
  youtube: "https://www.youtube-nocookie.com",
  vimeo: "https://player.vimeo.com",
};

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"]);
const NOCOOKIE_HOSTS = new Set(["youtube-nocookie.com", "www.youtube-nocookie.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com"]);
const YOUTUBE_ID = /^[\w-]{11}$/;
const VIMEO_ID = /^\d{1,12}$/;
const VIMEO_HASH = /^[\da-f]{6,32}$/i;

/** "90", "90s" and "1h2m3s" as seconds; anything else is 0. */
function seconds(time: string | null): number {
  const found = /^(?:(\d{1,3})h)?(?:(\d{1,5})m)?(?:(\d{1,6})s?)?$/.exec(time ?? "");
  if (!found) return 0;
  const [, h = 0, m = 0, s = 0] = found;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

function parse(address: string): URL | null {
  const text = address.trim();
  // "youtu.be/x" is how people paste it. A scheme of its own is left for the check below.
  const full = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text.replace(/^\/\//, "")}`;
  try {
    const url = new URL(full);
    const web = url.protocol === "https:" || url.protocol === "http:";
    return web && !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
}

/** The film at this address, or null if it isn't one we can play. */
export function readAddress(address: string): Film | null {
  const url = parse(address);
  if (!url) return null;
  const { hostname: host, searchParams: query } = url;
  const path = url.pathname.split("/").filter(Boolean);
  const hashTime = new URLSearchParams(url.hash.slice(1)).get("t");
  const start = seconds(query.get("t") ?? query.get("start") ?? hashTime);
  const youtube = (id: string | null | undefined, tall = false): Film | null =>
    id && YOUTUBE_ID.test(id) ? { provider: "youtube", id, start, tall } : null;
  const vimeo = (id: string | undefined, hash: string | null | undefined): Film | null =>
    id && VIMEO_ID.test(id)
      ? { provider: "vimeo", id, start, tall: false, ...(hash && VIMEO_HASH.test(hash) ? { hash } : {}) }
      : null;

  const [first, second] = path;
  if (host === "youtu.be") return path.length === 1 ? youtube(first) : null;
  if (YOUTUBE_HOSTS.has(host)) {
    if (path.length === 1 && first === "watch") return youtube(query.get("v"));
    if (path.length !== 2) return null;
    if (first === "shorts") return youtube(second, true);
    return first === "embed" || first === "live" ? youtube(second) : null;
  }
  if (NOCOOKIE_HOSTS.has(host)) return path.length === 2 && first === "embed" ? youtube(second) : null;
  if (VIMEO_HOSTS.has(host)) return path.length <= 2 ? vimeo(first, path.length === 2 ? second : query.get("h")) : null;
  if (host === "player.vimeo.com") return first === "video" && path.length === 2 ? vimeo(second, query.get("h")) : null;
  return null;
}

/** Their player's address. What we set wins over `params`. `origin` is the page's own. */
export function playerUrl(
  film: Film,
  at: number,
  params: Readonly<Record<string, string>> = {},
  origin?: string,
): string {
  const query = new URLSearchParams(params);
  query.set("autoplay", "1");
  query.set("playsinline", "1");
  const from = Math.max(0, Math.floor(at) || 0);
  const id = encodeURIComponent(film.id);
  if (film.provider === "youtube") {
    query.set("enablejsapi", "1"); // or it says nothing of where it is
    if (origin && origin !== "null") query.set("origin", origin);
    if (from > 0) query.set("start", String(from));
    return `${ORIGINS.youtube}/embed/${id}?${query.toString()}`;
  }
  query.set("dnt", "1");
  if (film.hash) query.set("h", film.hash);
  return `${ORIGINS.vimeo}/video/${id}?${query.toString()}${from > 0 ? `#t=${String(from)}s` : ""}`;
}

/** The film's page on its own site. */
export function watchUrl(film: Film): string {
  const t = film.start > 0 ? String(film.start) : "";
  if (film.provider === "youtube") return `https://www.youtube.com/watch?v=${film.id}${t && `&t=${t}s`}`;
  return `https://vimeo.com/${film.id}${film.hash ? `/${film.hash}` : ""}${t && `#t=${t}s`}`;
}

/** YouTube's own picture of a film. Vimeo has no address that can be guessed. */
export const theirPoster = (film: Film): string | undefined =>
  film.provider === "youtube" ? `https://i.ytimg.com/vi/${film.id}/hqdefault.jpg` : undefined;

/** An address that can't be played, if it is still safe to link to. */
export function safeLink(address: string): string | undefined {
  return /^\s*https?:\/\//i.test(address) ? parse(address)?.href : undefined;
}
