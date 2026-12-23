const places = [
  {
    from: "2023",
    to: "Now",
    role: "Independent photographer",
    at: "Staffin, Skye",
    text: "Books and long stories about places, for publishers and for the people who live there.",
  },
  {
    from: "2019",
    to: "2023",
    role: "Staff photographer",
    at: "The Northern Review",
    text: "Forty-one stories in four years, nine of them on the cover.",
  },
  {
    from: "2016",
    to: "2019",
    role: "Picture editor",
    at: "Harbour Press",
    text: "Chose and printed the pictures for a dozen books. Learned what to leave out.",
  },
  {
    from: "2014",
    to: "2016",
    role: "Darkroom assistant",
    at: "Leith Print Workshop",
    text: "Mixed chemicals, swept floors, printed other people’s work until it looked like theirs.",
  },
];

/** Where you've worked, newest first. */
export function Experience() {
  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_2fr] lg:gap-20">
        <div className="self-start lg:sticky lg:top-16">
          <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.035em] text-balance sm:text-5xl">
            Twelve years so far
          </h2>
          <a
            href="#cv"
            className="mt-5 inline-block underline decoration-border underline-offset-6 hover:decoration-current"
          >
            Download my CV
          </a>
        </div>
        <ol className="border-t border-border">
          {places.map(({ from, to, role, at, text }) => (
            <li key={from} className="grid gap-x-8 gap-y-2 border-b border-border py-8 sm:grid-cols-[8rem_1fr]">
              <p className="text-muted-foreground tabular-nums">
                {from} to {to.toLowerCase()}
              </p>
              <div>
                <h3 className="text-xl font-medium tracking-[-0.015em]">{role}</h3>
                <p className="mt-0.5 text-muted-foreground">{at}</p>
                <p className="mt-4 max-w-lg leading-relaxed text-pretty">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
