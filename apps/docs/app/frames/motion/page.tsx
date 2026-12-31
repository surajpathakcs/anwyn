import type { Metadata } from "next";
import { MotionFilm } from "./film";

export const metadata: Metadata = { title: "Motion film", robots: { index: false } };

export default function Page() {
  return <MotionFilm />;
}
