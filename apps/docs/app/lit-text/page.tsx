import type { Metadata } from "next";
import { Blueprint, DocHeader, DocPage, p } from "../_site/doc";
import { pieces } from "../_site/registry";

const piece = pieces.find((x) => x.slug === "lit-text") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name={piece.name}>{piece.blurb}</DocHeader>
      <Blueprint slug="lit-text">How it works.</Blueprint>
      <p className={p}>Being built. See the lab for a rough sketch.</p>
    </DocPage>
  );
}
