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
import { GroupDemo, SizesDemo, StaffDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "avatar") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Avatar">
        There is always someone there: initials at once, then the photo over them when it&apos;s ready. Here the photos
        come slowly, and one never does.
      </DocHeader>

      <StaffDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The initials are in the page from the first moment, on one of six quiet tints that the name always gets. The
        photo is shown only once it has loaded and is ready to draw, so it fades in whole. If it fails, nothing changes.
        A photo the browser already has is simply there.
      </p>
      <p className={p}>
        The mark in the corner sits in a real hole, so it looks right on a photo, a card or a gradient. Each status has
        its own shape: a disc, a clock, a no-entry sign, a ring.
      </p>

      <Blueprint slug="avatar">Three in a row, and how far they go when you point at them.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="avatar" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Avatar, AvatarGroup } from "anwyn/avatar";
import "anwyn/avatar.css";

<Avatar name="Isla MacLeod" src="/isla.jpg" status="online" />`}</Code>

      <h3 className={h3}>Size and shape</h3>
      <p className={p}>
        It&apos;s 2.5 times the size of the text around it. Give it a font size, or a width and height; the initials and
        the mark follow either.
      </p>
      <Code>{`<Avatar name="Isla MacLeod" className="text-4xl" />
<Avatar name="Isla MacLeod" className="size-9" />
<Avatar name="Isla MacLeod" className="size-20" shape="square" />`}</Code>
      <SizesDemo />

      <h3 className={h3}>A row of people</h3>
      <p className={p}>
        Each face is cut to fit round the one before. Point at the row, or tap it, and it spreads so that every face can
        be seen. It keeps its width in the layout, so nothing beside it moves, and it stays inside the window. Size the
        row with a font size on the group.
      </p>
      <Code>{`<AvatarGroup label="Who works here" max={4} onMore={showEveryone}>
  {staff.map((person) => (
    <Avatar key={person.id} name={person.name} src={person.photo} />
  ))}
</AvatarGroup>`}</Code>
      <GroupDemo />
      <p className={p}>
        The row is never wider than its place. When there isn&apos;t room the faces move closer together, and past half
        a face the last ones join the number.
      </p>
      <p className={p}>
        If you&apos;ve loaded only some of them, say how many there are with <C>total</C>. An Avatar can be inside a
        link.
      </p>

      <h2 className={h2}>Avatar props</h2>
      <PropsTable
        rows={[
          { name: "name", type: "string", children: "Gives the initials and tint, and is what screen readers hear." },
          { name: "src", type: "string", optional: true, children: "The photo." },
          {
            name: "status",
            type: '"online" | "away" | "busy" | "offline"',
            optional: true,
            children: "The mark in the corner.",
          },
          {
            name: "statusLabel",
            type: "string",
            default: "the status",
            children: "What screen readers hear after the name.",
          },
          { name: "shape", type: '"circle" | "square"', default: '"circle"', children: "Its outline." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <h2 className={h2}>AvatarGroup props</h2>
      <PropsTable
        rows={[
          { name: "children", type: "ReactNode", children: "The Avatars." },
          { name: "label", type: "string", children: "Who they are together, for screen readers." },
          {
            name: "max",
            type: "number",
            default: "4",
            children:
              "Faces to show before “+5”, where there's room. A single one left over is shown too, as it takes the same room.",
          },
          { name: "total", type: "number", optional: true, children: "How many people there are in all." },
          { name: "onMore", type: "() => void", optional: true, children: "Makes “+5” a button." },
          {
            name: "labels",
            type: "{ count?, more? }",
            default: '"+5", "5 more"',
            children: "What the last cell shows, and what screen readers hear. Both are functions of the number.",
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element of each.</p>

      <h2 className={h2}>Styling</h2>
      <p className={p}>
        <C>--anwyn-avatar-colour</C> and <C>--anwyn-avatar-ink</C> replace the tint that comes from the name.
      </p>
      <VarsTable
        rows={[
          { name: "--anwyn-avatar-colour", light: "by name", dark: "by name", children: "Behind the initials." },
          { name: "--anwyn-avatar-ink", light: "by name", dark: "by name", children: "The initials." },
          { name: "--anwyn-avatar-online", light: "#4c8a60", dark: "#7fbd92", children: "Online." },
          { name: "--anwyn-avatar-away", light: "#b8842a", dark: "#dcae5c", children: "Away." },
          { name: "--anwyn-avatar-busy", light: "#b14c34", dark: "#e08a72", children: "Busy." },
          { name: "--anwyn-avatar-offline", light: "#8b867c", dark: "#8f8a80", children: "Offline." },
          {
            name: "--anwyn-avatar-overlap",
            light: "0.55em",
            dark: "0.55em",
            children: "How far a row's faces overlap.",
          },
          { name: "--anwyn-avatar-gap", light: "0.15em", dark: "0.15em", children: "Between them when it's spread." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Each is one image named by the person and their status, whether or not the photo came. Where the name is printed
        beside it, add <C>aria-hidden</C> so it isn&apos;t said twice. The row is a named group. It also spreads when a
        link or button in it has the keyboard&apos;s focus.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Photos appear without a fade, and the row opens at once.</p>

      <h2 className={h2}>Without JavaScript</h2>
      <p className={p}>Initials and photos are both in the page, and the row still spreads under a mouse.</p>
      <PhotoCredits files={["p1015.jpg", "p1018.jpg", "p1039.jpg", "p1043.jpg", "p1050.jpg", "p29.jpg"]} />
    </DocPage>
  );
}
