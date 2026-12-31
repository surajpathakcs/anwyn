"use client";

import { useState } from "react";
import { Editor } from "anwyn/editor";
import "anwyn/editor.css";

const START =
  "<h2>Before you arrive</h2>" +
  '<p>The ferry leaves at <strong>ten past four</strong>. The <a href="https://example.com/timetable">timetable</a> changes in October.</p>' +
  "<ul><li>Boots, for the path</li><li>A jumper<ul><li>Two, in winter</li></ul></li></ul>" +
  "<p>Ring twice, and wait. The kitchen is at the back.</p>";

/** As Word puts it on the clipboard, only shorter: the real thing has some 400 lines of styles before it. */
const WORD = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta name=Generator content="Microsoft Word 15"><style><!-- p.MsoNormal {margin:0cm; font-family:"Calibri",sans-serif;} --></style></head>
<body lang=EN-GB style='tab-interval:36.0pt'><!--StartFragment-->
<h1><span style='font-size:20.0pt;color:#2F5496'>Breakfast<o:p></o:p></span></h1>
<p class=MsoNormal style='line-height:150%'><b><span style='font-family:"Georgia",serif'>Eight to ten</span></b>, in the room with the stove.<o:p></o:p></p>
<p class=MsoListParagraph style='text-indent:-18.0pt;mso-list:l0 level1 lfo1'><![if !supportLists]><span style='mso-list:Ignore'>1.<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp; </span></span><![endif]>Tell us what you don’t eat<o:p></o:p></p>
<p class=MsoListParagraph style='text-indent:-18.0pt;mso-list:l0 level1 lfo1'><![if !supportLists]><span style='mso-list:Ignore'>2.<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp; </span></span><![endif]>Bring <i>nothing</i><o:p></o:p></p>
<!--EndFragment--></body></html>`;

export function EditorDemo() {
  const [letter, setLetter] = useState(START);
  const [isCopied, setCopied] = useState(false);
  return (
    <div className="mx-auto mt-12 grid max-w-2xl gap-5">
      <Editor
        label="Letter to our guests"
        placeholder="Dear guest"
        value={letter}
        onValueChange={setLetter}
        hint="Try # for a heading, - for a list, **two stars** for bold"
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          className="border-edge text-foreground min-h-11 rounded-full border px-5 text-sm font-medium"
          onClick={() => {
            const item = new ClipboardItem({
              "text/html": new Blob([WORD], { type: "text/html" }),
              "text/plain": new Blob(["Breakfast\nEight to ten, in the room with the stove."], { type: "text/plain" }),
            });
            navigator.clipboard.write([item]).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
        >
          Copy a page from Word
        </button>
        <p className="text-muted text-sm" aria-live="polite">
          {isCopied ? "Now paste it in the letter." : "Then paste it in the letter."}
        </p>
      </div>
      <figure className="grid min-w-0 gap-2">
        <figcaption className="text-muted text-sm">What you keep</figcaption>
        <pre className="border-edge text-muted max-h-56 overflow-auto rounded-2xl border p-4 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap">
          {letter.replace(/(<\/(?:p|h2|h3|ul|ol|li|pre|blockquote)>|<[uo]l>)(?=<)/g, "$1\n") || "Nothing yet"}
        </pre>
      </figure>
    </div>
  );
}
