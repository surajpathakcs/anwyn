import type { Metadata } from "next";
import {
  Blueprint,
  C,
  Code,
  DocHeader,
  DocPage,
  Install,
  PhotoCredits,
  PropsTable,
  VarsTable,
  h2,
  h3,
  p,
} from "@/components/doc";
import { pieces } from "@/content/pieces";
import { AreaDemo, PhotoDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "menu") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Menu">
        A menu from a button, a right click or a long press. Open Move to album and cut the corner on your way there: it
        waits for you.
      </DocHeader>

      <PhotoDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        It grows from the corner nearest what opened it, and turns the other way near an edge. One soft highlight glides
        between rows. Press, drag to a row and let go to choose in one move.
      </p>

      <Blueprint slug="menu">The path to a submenu, and the triangle that forgives it.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="menu" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Menu } from "anwyn/menu";
import "anwyn/menu.css";

<Menu
  label="Photo"
  trigger={<button type="button">More</button>}
  items={[
    { id: "rename", label: "Rename", onSelect: rename },
    { id: "move", label: "Move to album", items: albums },
    { id: "dates", label: "Show dates", checked: dates, onSelect: toggle },
    { type: "separator" },
    { id: "delete", label: "Delete", danger: true, onSelect: remove },
  ]}
/>`}</Code>

      <h3 className={h3}>For an area</h3>
      <Code>{`<ContextMenu label="Harbour photo" items={items}>
  <img src="/harbour.jpg" alt="The harbour" />
</ContextMenu>`}</Code>
      <AreaDemo />

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "items",
            type: "MenuItem[]",
            children: "Rows, separators and headings. A row with items opens a submenu.",
          },
          { name: "label", type: "string", children: "The menu's name for screen readers." },
          { name: "trigger", type: "ReactElement", children: "Menu only. The element that opens it." },
          { name: "children", type: "ReactNode", children: "ContextMenu only. The area that has the menu." },
          { name: "align", type: '"start" | "end"', default: '"start"', children: "Which edge it lines up with." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        A row takes <C>id</C>, <C>label</C>, <C>icon</C>, <C>shortcut</C>, <C>onSelect</C>, <C>href</C>, <C>danger</C>,{" "}
        <C>disabled</C>, <C>checked</C> and <C>items</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-menu-colour", light: "#262421", dark: "#eae7df", children: "Words." },
          { name: "--anwyn-menu-paper", light: "#fdfcfa", dark: "#2a2926", children: "The menu." },
          { name: "--anwyn-menu-quiet", light: "#6a665e", dark: "#a19d94", children: "Shortcuts and headings." },
          { name: "--anwyn-menu-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "The highlight." },
          { name: "--anwyn-menu-danger", light: "#a8452f", dark: "#e08a72", children: "Dangerous rows." },
          { name: "--anwyn-menu-radius", light: "0.875em", dark: "0.875em", children: "The corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Arrows move, Home and End go to the ends, typing finds a row, and Escape closes one level at a time. The focus
        returns to what opened it. An area opens its menu with Shift F10 or the menu key. On touch a submenu lies over
        its parent, with a way back.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Menus appear and go at once, the highlight does not glide, and the chosen row does not blink.</p>
      <PhotoCredits files={["p1018.jpg", "p1039.jpg"]} />
    </DocPage>
  );
}
