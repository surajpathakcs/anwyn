import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { Views } from "@/components/doc/views";
import { ChatDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "chat") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Chat">
        A conversation and the field to write in. Answers flow in word by word. Ask about the ferry, then scroll up
        while it is still answering.
      </DocHeader>

      <Views slug="chat">
        <ChatDemo />
      </Views>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        However unevenly the text arrives, it is let out at a steady pace. The view follows the end only while you are
        there: scroll up and it lets go at once.
      </p>

      <Blueprint slug="chat">A sent message rises from the field to its place.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="chat" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Chat, Composer } from "anwyn/chat";
import "anwyn/chat.css";

<Chat label="Front desk" messages={messages} onRetry={retry} />
<Composer label="Message" busy={busy} onSend={send} onStop={stop} />`}</Code>
      <p className={p}>
        While an answer arrives, keep adding to its <C>content</C> with the status <C>streaming</C>, then leave the
        status out.
      </p>

      <h2 className={h2}>Chat props</h2>
      <PropsTable
        rows={[
          { name: "messages", type: "{ id, from, content, status? }[]", children: "Oldest first." },
          { name: "label", type: "string", children: "The conversation's name for screen readers." },
          { name: "onRetry", type: "(id: string) => void", optional: true, children: "For failed messages." },
          { name: "empty", type: "ReactNode", optional: true, children: "Shown with no messages." },
          { name: "labels", type: "ChatLabels", optional: true, children: "The words it says itself." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />

      <h2 className={h2}>Composer props</h2>
      <PropsTable
        rows={[
          { name: "onSend", type: "(text: string) => void", children: "Called with the trimmed text." },
          { name: "label", type: "string", children: "The field's name for screen readers." },
          { name: "value", type: "string", optional: true, children: "The text, if you keep it yourself." },
          { name: "defaultValue", type: "string", default: '""', children: "The text to start with." },
          { name: "onValueChange", type: "(value: string) => void", optional: true, children: "As it changes." },
          { name: "busy", type: "boolean", default: "false", children: "Turns the send button into stop." },
          { name: "onStop", type: "() => void", optional: true, children: "Called by the stop button." },
          { name: "placeholder", type: "string", optional: true, children: "Words in the empty field." },
          { name: "actions", type: "ReactNode", optional: true, children: "Your own buttons, beside send." },
          { name: "maxRows", type: "number", default: "8", children: "Lines before it scrolls." },
          { name: "suggestions", type: "string[]", optional: true, children: "Ready-made messages." },
          { name: "sendLabel", type: "string", default: '"Send"', children: "The send button's name." },
          { name: "stopLabel", type: "string", default: '"Stop"', children: "The stop button's name." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-chat-color", light: "#171717", dark: "#ededed", children: "Words and buttons." },
          { name: "--anwyn-chat-ink", light: "#ffffff", dark: "#171717", children: "Icons on buttons." },
          { name: "--anwyn-chat-quiet", light: "#666666", dark: "#a1a1a1", children: "Placeholder and dots." },
          { name: "--anwyn-chat-bed", light: "#171717 at 6.5%", dark: "#ededed at 9%", children: "Field and bubble." },
          { name: "--anwyn-chat-error", light: "#a8452f", dark: "#e08a72", children: "A failed message." },
          { name: "--anwyn-chat-radius", light: "1.875em", dark: "1.875em", children: "The field's corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Enter sends and Shift and Enter starts a new line, and an input method&apos;s Enter is left alone. Each finished
        message is read out once, whole.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Messages and words appear without moving or fading, and the dots hold still.</p>
    </DocPage>
  );
}
