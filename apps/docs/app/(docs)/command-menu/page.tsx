import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { CommandMenuDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "command-menu") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Command menu">
        Everything your site can do, a few letters away. This one is real, and works on every page here: try <C>pt</C>{" "}
        for Page transition, or <C>water</C> for Pond.
      </DocHeader>

      <CommandMenuDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It finds commands by the start of a word, by initials, or by other words you give them, forgives a missing
        letter, and puts the best match under the highlight, so Enter is usually all that&apos;s left. Accents and
        capitals don&apos;t matter.
      </p>
      <p className={p}>
        The field never moves. Only the list grows and shrinks beneath it, and the highlight glides from row to row,
        whether you use the arrow keys or the mouse.
      </p>

      <Blueprint slug="command-menu">
        What you type is scored against each word. The best row is already chosen.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="command-menu" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { CommandMenu } from "anwyn/command-menu";
import "anwyn/command-menu.css";

const [open, setOpen] = useState(false);

<CommandMenu
  open={open}
  onOpenChange={setOpen}
  commands={[
    { id: "home", label: "Go home", onSelect: () => router.push("/") },
    { id: "dark", label: "Dark mode", keywords: "theme night", onSelect: goDark },
  ]}
/>`}</Code>
      <p className={p}>
        Ctrl K, or ⌘ K on a Mac, opens it from anywhere in the page. Add a button too: a phone has no Ctrl key.
      </p>

      <h3 className={h3}>Groups, icons and hints</h3>
      <Code>{`{
  id: "copy",
  label: "Copy link to this page",
  group: "This page",
  keywords: "share url",
  icon: <LinkIcon />,
  hint: "⌘ L",
  onSelect: copyLink,
}`}</Code>
      <p className={p}>
        Commands with the same <C>group</C> are listed under its name. The group with the best match comes first.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "commands", type: "Command[]", children: "What it can do." },
          { name: "open", type: "boolean", children: "Whether it's open." },
          {
            name: "onOpenChange",
            type: "(open: boolean) => void",
            children: "Called when it asks to open or close.",
          },
          {
            name: "shortcut",
            type: "string | null",
            default: '"k"',
            children: "The key that opens it with Ctrl or ⌘. null for none.",
          },
          {
            name: "placeholder",
            type: "string",
            default: '"What are you looking for?"',
            children: "In the empty field. It's the menu's name for screen readers too.",
          },
          {
            name: "empty",
            type: "ReactNode",
            default: '"Nothing like that here."',
            children: "Shown when nothing matches.",
          },
          {
            name: "theme",
            type: '"auto" | "light" | "dark"',
            default: '"auto"',
            children: "Which palette it uses. Auto follows the visitor's system setting.",
          },
        ]}
      />

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-command-width", light: "36rem", dark: "36rem", children: "How wide it is at most." },
          { name: "--anwyn-command-height", light: "23rem", dark: "23rem", children: "How tall the list gets." },
          { name: "--anwyn-command-radius", light: "1.5rem", dark: "1.5rem", children: "Its corners." },
          { name: "--anwyn-command-paper", light: "#fdfcfa at 94%", dark: "#20201e at 92%", children: "Its face." },
          { name: "--anwyn-command-ink", light: "#1f1e1b", dark: "#ecebe8", children: "Its words." },
          { name: "--anwyn-command-quiet", light: "#67635b", dark: "#a7a49c", children: "Headings and hints." },
          { name: "--anwyn-command-mark", light: "#1f1e1b at 7%", dark: "#fff at 9%", children: "The highlight." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The focus stays in the field while screen readers follow the highlighted command, and they hear how many match.
        It&apos;s a modal dialog, so the page behind waits, and the focus goes back where it was.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>It opens, closes and changes size at once, and the highlight jumps instead of gliding.</p>
    </DocPage>
  );
}
