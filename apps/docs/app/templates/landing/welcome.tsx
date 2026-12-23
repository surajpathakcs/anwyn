import { welcome } from "./content";

export function Welcome() {
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 py-28 sm:px-8 sm:py-40 lg:grid-cols-2 lg:gap-20">
      <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.04em] text-balance sm:text-6xl">
        {welcome.title}
      </h2>
      <div className="space-y-5 text-lg leading-8 text-(--quiet) lg:pt-2">
        {welcome.text.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
