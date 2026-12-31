// app/api/help/route.ts
import Anthropic from "@anthropic-ai/sdk";

// Where people can reach you, for whatever it can't answer.
const email = "help@example.com";

// WRITE YOUR OWN HERE, as you would for someone's first day on your help desk: what you make, how each thing is done and
// where to find it, and what it costs. It's everything the window may tell people. Until then it says it doesn't know.
const about = `
Nothing has been written here yet.
`;

const rules = `You answer questions on our website, in a small chat window.
Use only what is written between the about tags. If the answer isn't there, say you don't know and that they can write to ${email}. Never guess at what the product does, prices, dates or promises.
For anything about one person's own account, they should write to ${email} too.
Answer in the language you were asked in, in one to three short sentences, or a short list of steps.
<about>${about}</about>`;

const MOST_TURNS = 30;
const MOST_LETTERS = 2000;
/** In the whole conversation. The oldest are left out first. */
const MOST_IN_ALL = 20_000;

// How many questions are answered in WINDOW ms: for one visitor, and for everyone together.
const WINDOW = 10 * 60_000;
const EACH = 20;
const ALL = 300;
let began = 0;
let total = 0;
const asked = new Map<string, number>();

/** Counts one more question. True if it's one too many. */
function isTooMany(request: Request): boolean {
  if (Date.now() - began >= WINDOW) {
    began = Date.now();
    total = 0;
    asked.clear();
  }
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  const visitor = request.headers.get("x-real-ip") ?? forwarded ?? "";
  const count = asked.get(visitor) ?? 0;
  // Where the host doesn't say who asks, only the limit for everyone holds.
  if (total >= ALL || (visitor && count >= EACH)) return true;
  total += 1;
  if (visitor) asked.set(visitor, count + 1);
  return false;
}

interface Turn {
  role: "user" | "assistant";
  content: string;
}

/** The conversation as it came, or null if it's not one. Anyone can send anything here. */
function read(body: unknown): Turn[] | null {
  const turns = (body as { turns?: unknown } | null)?.turns;
  if (!Array.isArray(turns) || turns.length === 0) return null;
  const messages: Turn[] = [];
  for (const turn of turns.slice(-MOST_TURNS) as { role?: unknown; content?: unknown }[]) {
    if (typeof turn?.content !== "string" || !turn.content.trim()) return null;
    if (turn.role === "assistant") messages.push({ role: "assistant", content: turn.content.slice(0, 8000) });
    else if (turn.role === "user" && turn.content.length <= MOST_LETTERS)
      messages.push({ role: "user", content: turn.content });
    else return null;
  }
  let letters = messages.reduce((sum, { content }) => sum + content.length, 0);
  while (messages[0]?.role === "assistant" || letters > MOST_IN_ALL) letters -= messages.shift()?.content.length ?? 0;
  return messages.at(-1)?.role === "user" ? messages : null;
}

/**
 * Answers the Help window with Claude, as plain text that arrives a little at a time. It needs ANTHROPIC_API_KEY.
 *
 * Every answer costs you a little, and this address is public, so there are limits above. Each server counts for
 * itself, and a host that runs many at once lets more through. Before you launch, set a monthly limit in the Claude
 * Console too, and on a busy site a rule in your host's firewall.
 */
export async function POST(request: Request): Promise<Response> {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response("Not from here", { status: 403 });
  const messages = read(await request.json().catch(() => null));
  if (!messages) return new Response("That isn't a question", { status: 400 });
  if (isTooMany(request))
    return new Response("Too many questions", { status: 429, headers: { "Retry-After": String(WINDOW / 1000) } });

  try {
    const stream = new Anthropic().beta.messages.stream(
      {
        model: "claude-opus-5-6",
        max_tokens: 4000,
        output_config: { effort: "low" },
        // If the model declines a harmless question by mistake, another one answers it.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: rules,
        messages,
      },
      { signal: request.signal },
    );
    const pieces = words(stream);
    // Waits for the first words, so that what goes wrong before them is an error and not half an answer.
    const first = await pieces.next();
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(first.done ? "I can’t help with that one, sorry." : first.value));
      },
      async pull(controller) {
        const next = await pieces.next();
        if (next.done) controller.close();
        else controller.enqueue(encoder.encode(next.value));
      },
      cancel: () => stream.abort(),
    });
    return new Response(body, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) console.error("Help: check ANTHROPIC_API_KEY.");
    else if (error instanceof Anthropic.RateLimitError) console.error("Help: over the rate limit.");
    else console.error("Help:", error);
    return new Response("No answer just now", { status: 502 });
  }
}

/** Only the words of the answer, as they come. */
async function* words(events: AsyncIterable<Anthropic.Beta.BetaRawMessageStreamEvent>): AsyncGenerator<string> {
  for await (const event of events)
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
}
