import { Marquee } from "anwyn/marquee";
import "anwyn/marquee.css";
import { clients } from "./content";

export function Clients() {
  return (
    <section aria-label="Clients" className="mt-28 border-y border-(--rule) py-10 sm:mt-44">
      <Marquee label="Places I've worked for" speed={30} gap={64}>
        {clients.map((client) => (
          <span key={client} className="text-2xl tracking-[-0.02em] whitespace-nowrap text-(--quiet) sm:text-3xl">
            {client}
          </span>
        ))}
      </Marquee>
    </section>
  );
}
