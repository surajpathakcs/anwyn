import type { Metadata } from "next";
import { LaunchFilm } from "./film";

export const metadata: Metadata = { title: "Launch film", robots: { index: false } };

export default function Page() {
  return <LaunchFilm />;
}
