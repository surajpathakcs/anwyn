const projects = [
  { name: "Quiraing", about: "A year on one hill in Skye", href: "#quiraing", photo: "/samples/p1018.jpg" },
  { name: "Low Water", about: "The coast at the year’s lowest tides", href: "#low-water", photo: "/samples/p1050.jpg" },
  { name: "Above Namche", about: "Nine days on foot in the Khumbu", href: "#above-namche", photo: "/samples/p29.jpg" },
  { name: "Rain Country", about: "Forests that never quite dry", href: "#rain-country", photo: "/samples/p1039.jpg" },
];

/** Tall pictures in two columns, one hanging lower than the other. */
export function ProjectGrid() {
  return (
    <section className="bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-xl text-4xl leading-[1.05] font-medium tracking-[-0.035em] text-balance sm:text-6xl">
          Places I went back to
        </h2>
        <ul className="mt-14 grid gap-x-6 gap-y-14 sm:mt-20 sm:grid-cols-2 lg:gap-x-10 lg:gap-y-20">
          {projects.map(({ name, about, href, photo }) => (
            <li key={name} className="sm:even:translate-y-28 sm:last:mb-28">
              <a href={href} className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-8">
                <span className="block overflow-hidden rounded-2xl">
                  <img
                    src={photo}
                    alt=""
                    className="aspect-4/5 w-full object-cover transition-[scale] duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-safe:group-hover:scale-104"
                  />
                </span>
                <span className="mt-5 block text-xl font-medium tracking-[-0.015em]">{name}</span>
                <span className="mt-1 block text-muted-foreground">{about}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
