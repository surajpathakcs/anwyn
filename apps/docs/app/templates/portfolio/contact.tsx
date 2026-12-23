import { Button } from "anwyn/button";
import "anwyn/button.css";
import { contact, person } from "./content";
import { CopyEmail } from "./copy-email";
import { SectionTitle } from "./section-title";

export function Contact() {
  return (
    <footer id="contact" className="scroll-mt-20 px-5 pt-28 pb-10 sm:px-10 sm:pt-44">
      <SectionTitle>{contact.title}</SectionTitle>
      <p className="mt-6 max-w-lg text-lg leading-relaxed text-(--quiet)">{contact.lede}</p>
      <div className="mt-10 flex flex-wrap items-center gap-3 text-lg [--anwyn-button-colour:var(--accent)] [--anwyn-button-ink:var(--paper)]">
        <Button href={`mailto:${person.email}`}>Email Ailsa</Button>
        <CopyEmail email={person.email} />
      </div>
      <p className="mt-4 text-(--quiet)">{person.email}</p>
      <p className="mt-28 border-t border-(--rule) pt-6 text-sm text-(--quiet)">
        © {new Date().getFullYear()} {person.name}. Staffin, Isle of Skye.
      </p>
    </footer>
  );
}
