// Reads HTML where there's no browser to do it: on the server. It only has to be right about ordinary HTML, not safe:
// the sieve takes from it the same few things it takes from a browser. Pure, and never slower than the text is long.

/** What the sieve asks of an element. */
export interface Raw {
  tag: string;
  attr: (name: string) => string | null;
  kids: Iterable<Raw | string>;
}

const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
/** What's in these is never HTML. */
const OPAQUE = new Set("script style textarea title xmp iframe noembed noframes noscript".split(" "));
/** A paragraph ends where one of these begins. */
const ENDS_P = new Set("p div ul ol h1 h2 h3 h4 h5 h6 blockquote pre table hr section article".split(" "));
const DEEPEST = 256;
const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

const letters = (text: string): string =>
  text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));?/gi, (whole, ten?: string, hex?: string, name?: string) => {
    if (name) return Object.hasOwn(NAMED, name) ? NAMED[name] : whole;
    const code = ten ? Number(ten) : parseInt(hex ?? "", 16);
    return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? String.fromCodePoint(code) : "\ufffd";
  });

function attributes(text: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const part of text.matchAll(/([^\s"'>/=]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    const [, name, , double, single, bare] = part as (string | undefined)[];
    if (name === undefined) continue;
    const key = name.toLowerCase();
    if (!found.has(key)) found.set(key, letters(double ?? single ?? bare ?? ""));
  }
  return found;
}

export function readTokens(html: string): Raw {
  interface Open extends Raw {
    kids: (Raw | string)[];
  }
  const make = (tag: string, held?: Map<string, string>): Open => ({
    tag,
    attr: (name) => held?.get(name) ?? null,
    kids: [],
  });
  const root = make("body");
  const stack = [root];
  const top = (): Open => stack[stack.length - 1];
  const low = html.toLowerCase();
  let at = 0;
  /** Where the tag that starts at `from` ends: the first ">" that isn't in quotes. */
  const gone = new Set<string>();
  const endOfTag = (from: number): number => {
    for (let i = from; i < html.length; i++) {
      const letter = html[i];
      if (letter === ">") return i;
      if ((letter !== '"' && letter !== "'") || gone.has(letter)) continue;
      const close = html.indexOf(letter, i + 1);
      if (close === -1) gone.add(letter);
      else i = close;
    }
    return -1;
  };

  while (at < html.length) {
    const open = html.indexOf("<", at);
    if (open !== at) top().kids.push(letters(html.slice(at, open === -1 ? undefined : open)));
    if (open === -1) break;
    if (html.startsWith("<!--", open)) {
      const end = html.indexOf("-->", open + 4);
      at = end === -1 ? html.length : end + 3;
      continue;
    }
    const [, sign, name] = /^<([/!?]?)([a-z][^\s/>]*)?/i.exec(html.slice(open, open + 40)) ?? [];
    if (!sign && !name) {
      top().kids.push("<");
      at = open + 1;
      continue;
    }
    const end = endOfTag(open);
    if (end === -1) break;
    at = end + 1;
    if (!name || sign === "!" || sign === "?") continue;
    const tag = name.toLowerCase();
    if (sign === "/") {
      const found = stack.findLastIndex((one) => one.tag === tag);
      if (found > 0) stack.length = found;
      continue;
    }
    if (OPAQUE.has(tag)) {
      const close = low.indexOf(`</${tag}`, at);
      if (close === -1) break;
      at = close;
      stack.push(make(tag));
      continue;
    }
    if (ENDS_P.has(tag) && top().tag === "p") stack.pop();
    if (tag === "li" && top().tag === "li") stack.pop();
    const made = make(tag, attributes(html.slice(open + 1 + name.length, end)));
    top().kids.push(made);
    if (!VOID.has(tag) && stack.length < DEEPEST) stack.push(made);
  }
  return root;
}
