import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { UploadDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "upload") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Upload">
        Drop files anywhere on it. Each lands as a tile and fills as it goes up. The guests here are sending the house
        their photos from Skye, and the first one doesn&apos;t make it the first time.
      </DocHeader>

      <UploadDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The edge lights from where the files are. They rise into place from where you let go, a ring fills round each
        preview and closes on a tick. Three go up at once and the rest wait their turn.
      </p>

      <Blueprint slug="upload">The sheet lifted, one file on its way and one arrived.</Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="upload" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { Upload } from "anwyn/upload";
import "anwyn/upload.css";

<Upload
  label="Send us your photos"
  accept="image/*"
  onUpload={async (file, { signal, progress }) => {
    await send(file, { signal, onProgress: progress });
  }}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          {
            name: "onUpload",
            type: "(file, { signal, progress }) => Promise<void>",
            children: "Sends one file. Reject to offer another try.",
          },
          { name: "label", type: "string", children: "What the sheet says." },
          { name: "hint", type: "string", optional: true, children: "A quieter second line." },
          { name: "accept", type: "string", optional: true, children: "As on a file input." },
          { name: "multiple", type: "boolean", default: "true", children: "When false, a new file replaces the old." },
          { name: "maxSize", type: "number", optional: true, children: "In bytes, per file." },
          { name: "maxFiles", type: "number", optional: true, children: "How many it holds." },
          { name: "onChange", type: "(items) => void", optional: true, children: "The files and their progress." },
          { name: "name", type: "string", optional: true, children: "So the files go with a form." },
          { name: "labels", type: "Partial<UploadLabels>", optional: true, children: "Its other words." },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>All other props go to the root element.</p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-upload-accent", light: "#f2590d", dark: "#ff7a33", children: "The ring and the lit edge." },
          { name: "--anwyn-upload-colour", light: "#1c1c1e", dark: "#f4f2ec", children: "Words." },
          { name: "--anwyn-upload-quiet", light: "#6e6b66", dark: "#a19e98", children: "Sizes and hints." },
          { name: "--anwyn-upload-paper", light: "#fff", dark: "#242426", children: "The sheet and the rows." },
          { name: "--anwyn-upload-line", light: "black at 9%", dark: "white at 12%", children: "Their hairline." },
          {
            name: "--anwyn-upload-bed",
            light: "black at 5%",
            dark: "white at 8%",
            children: "A file with no picture.",
          },
          { name: "--anwyn-upload-success", light: "#1f9d55", dark: "#3fcf7f", children: "Arrived." },
          { name: "--anwyn-upload-error", light: "#c9301f", dark: "#ff7466", children: "Refusals and failures." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        Underneath is a real <C>input type=&quot;file&quot;</C>, so Tab reaches it and Enter or Space opens the chooser.
        Additions, arrivals and failures are read out, not every percent. After a removal the focus moves to the next
        file.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>Tiles appear and leave at once, and the ring jumps to each value.</p>
    </DocPage>
  );
}
