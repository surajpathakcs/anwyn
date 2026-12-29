// app/api/help/route.ts
import Anthropic from "@anthropic-ai/sdk";

// Everything it may tell people. Write it as you would for someone's first day on your help desk.
const about = `
Farland sends invoices, and polite reminders when they are late.
- To change a reminder, open Settings, then Reminders. Every word can be edited.
- An accountant can be invited for free. They see everything and change nothing.
- Plans: Alone is free, Studio is £18 a month, Company is £54 a month.
For anything about one person's own account, they should write to help@example.com.
`;

const rules = `You answer questions on our website, in a small chat window.
Use only what is written between the about tags. If the answer isn't there, say you don't know and give the email address. Never guess at prices, dates or promises.
Answer in the language you were asked in, in one to three short sentences, or a short list of steps.
<about>${about}</about>`;

const MOST_TURNS = 30;
const MOST_LETTERS = 2000;

/** The conversation as it came, or null if it's not one. Anyone can send anything here. */
function read(body: unknown): Anthropic.Beta.BetaMessageParam[] | null {
  const turns = (body as { turns?: unknown } | null)?.turns;
  if (!Array.isArray(turns) || turns.length === 0) return null;
  const messages: Anthropic.Beta.BetaMessageParam[] = [];
  for (const turn of turns.slice(-MOST_TURNS) as { role?: unknown; content?: unknown }[]) {
    if (typeof turn?.content !== "string" || !turn.content.trim()) return null;
    if (turn.role === "assistant") messages.push({ role: "assistant", content: turn.content.slice(0, 8000) });
    else if (turn.role === "user" && turn.content.length <= MOST_LETTERS)
      messages.push({ role: "user", content: turn.content });
    else return null;
  }
  while (messages[0]?.role === "assistant") messages.shift();
  return messages.at(-1)?.role === "user" ? messages : null;
}

/**
 * Answers the Help window with Claude, as plain text that arrives a little at a time. It needs ANTHROPIC_API_KEY.
 *
 * Every answer costs you a little, and this address is public. Before you launch, limit how often one visitor can call
 * it, in your host's firewall or with a rate limiter, and set a monthly limit in the Claude Console.
 */
export async function POST(request: Request): Promise<Response> {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response("Not from here", { status: 403 });
  const messages = read(await request.json().catch(() => null));
  if (!messages) return new Response("That isn't a question", { status: 400 });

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
