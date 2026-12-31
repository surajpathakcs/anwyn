import type { Metadata } from "next";
import { MatchFilm } from "./film";

export const metadata: Metadata = { title: "Match cut film", robots: { index: false } };

export default function Page() {
  return <MatchFilm />;
}
