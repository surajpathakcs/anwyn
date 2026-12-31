import type { Metadata } from "next";
import { IBM_Plex_Sans, Nunito } from "next/font/google";
import { Desk } from "./desk";
import "./brands.css";

const harbour = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-harbour" });
const pip = Nunito({ subsets: ["latin"], variable: "--font-pip" });

export const metadata: Metadata = { title: "One page, three brands", robots: { index: false } };

export default function Page() {
  return (
    <div className={`${harbour.variable} ${pip.variable}`}>
      <Desk />
    </div>
  );
}
