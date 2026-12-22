import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./lab.css";
import { Dust } from "./_sketches/dust";
import { Develop } from "./_sketches/develop";
import { Pond } from "./_sketches/pond";
import { Letter } from "./_sketches/letter";
import { Sundial } from "./_sketches/sundial";
import { LitText } from "./_sketches/lit-text";
import { PhotoCredits } from "../_site/doc";

export const metadata: Metadata = {
  title: "Lab",
  description: "Rough sketches of pieces that might join Anwyn.",
  robots: { index: false },
};

function Exhibit({ n, name, line, input, children }: { n: number; name: string; line: string; input: string; children: ReactNode }) {
  return (
    <section className="border-t border-rule py-16">
      <div className="flex items-baseline gap-4">
        <span className="font-mono text-xs text-muted">{String(n).padStart(2, "0")}</span>
        <h2 className="text-xl font-medium tracking-tight">{name}</h2>
      </div>
      <p className="mt-2 max-w-[34rem] text-[15px] leading-7 text-muted">{line}</p>
      <p className="mt-1 font-mono text-xs text-muted">You pass in: {input}</p>
      <div className="mt-10 flex justify-center">{children}</div>
    </section>
  );
}

export default function Lab() {
  return (
    <main className="mx-auto w-full max-w-[52rem] px-6 pb-40">
      <h1 className="mt-6 text-3xl font-medium tracking-tight">Lab</h1>
      <p className="mt-3 max-w-[34rem] text-[15px] leading-7 text-muted">
        Rough sketches, to see which ones are worth building properly. Play with each. None of this is in the library yet.
      </p>

      <Exhibit n={1} name="Dust" input="an image" line="A photo made of small squares. Move over it and they blow aside like dust, then drift home. Click to scatter it all.">
        <Dust src="/lab/p1043.jpg" />
      </Exhibit>

      <Exhibit n={2} name="Develop" input="images and captions" line="Instant photos dropped on a table. They develop one by one once you reach them. Pick one up and toss it.">
        <Develop
          photos={[
            { src: "/lab/p1015.jpg", caption: "the fjord, early" },
            { src: "/lab/p1018.jpg", caption: "road to the pass" },
            { src: "/lab/p1039.jpg", caption: "falls, after rain" },
            { src: "/lab/p10.jpg", caption: "above the trees" },
            { src: "/lab/p29.jpg", caption: "last light, snow" },
          ]}
        />
      </Exhibit>

      <Exhibit n={3} name="Pond" input="an image, or anything" line="A photo under still water. Your pointer trails ripples that bend it; click to drop a stone. Now and then something small lands on the surface by itself.">
        <Pond src="/lab/p1050.jpg" />
      </Exhibit>

      <Exhibit n={4} name="Letter" input="any content" line="A letter folded in three and sealed. As you scroll to it the seal lifts and it opens, one fold at a time. Scroll back and it folds up again.">
        <Letter seal="S">
          <p>Dear reader,</p>
          <p className="mt-4">
            Thank you for coming all this way down the page. I make small, careful things for the web, and I would love to hear
            what you are making.
          </p>
          <p className="mt-4">Write any time. I read every letter.</p>
          <p className="mt-6 italic">Suraj</p>
        </Letter>
      </Exhibit>

      <Exhibit n={5} name="Sundial" input="a place and its timezone" line="The time somewhere, told by the sun. The shadow falls where it really falls there right now. Run your pointer across the dial to move through the day.">
        <Sundial lat={27.7172} lon={85.324} timeZone="Asia/Kathmandu" place="Kathmandu" />
      </Exhibit>

      <Exhibit n={6} name="Lit text" input="text" line="A line that lights up word by word as it scrolls past, and dims again on the way back.">
        <div className="w-full">
          <LitText lines={["The difference between", "something good", "and something great", "is attention to detail."]} />
        </div>
      </Exhibit>
      <PhotoCredits files={["p1043.jpg", "p1015.jpg", "p1018.jpg", "p1039.jpg", "p10.jpg", "p29.jpg", "p1050.jpg"]} />
    </main>
  );
}
