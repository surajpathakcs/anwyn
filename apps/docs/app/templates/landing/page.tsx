import type { Metadata } from "next";
import "./theme.css";
import { Booking } from "./booking";
import { Footer } from "./footer";
import { Header } from "./header";
import { Hero } from "./hero";
import { Notes } from "./notes";
import { Questions } from "./questions";
import { Rooms } from "./rooms";
import { Welcome } from "./welcome";
import { hero, house } from "./content";

const title = `${house.name} · A guest house on Skye`;

export const metadata: Metadata = {
  title: { absolute: title },
  description: hero.text,
  openGraph: { title, description: hero.text, images: [hero.photo.src] },
};

export default function LandingPage() {
  return (
    <div className="ashgrove flex-1">
      <Header />
      <main>
        <Hero />
        <Welcome />
        <Rooms />
        <Booking />
        <Notes />
        <Questions />
      </main>
      <Footer />
    </div>
  );
}
