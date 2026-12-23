const me = {
  name: "Ailsa Munro",
  does: "Photographs of weather, and of the people who live in it.",
  free: "Free from March 2027",
  email: "hello@example.com",
  photo: { src: "/samples/p1018-wide.jpg", alt: "A road winding under green cliffs on a grey day" },
};

/** Your name as wide as the page, over one photograph. */
export function HeroName() {
  return (
    <section className="@container flex min-h-svh flex-col bg-background p-5 text-foreground sm:p-8">
      <div className="flex flex-wrap justify-between gap-x-12 gap-y-4 text-[0.9375rem] leading-6">
        <p className="max-w-64 text-balance">{me.does}</p>
        <p className="text-muted-foreground sm:text-right">
          {me.free}
          <br />
          <a href={`mailto:${me.email}`} className="text-foreground underline-offset-4 hover:underline">
            {me.email}
          </a>
        </p>
      </div>
      {/* 11 letters fill the page at 20.8cqi. For a longer name use less, for a shorter one more. */}
      <h1 className="-ml-[0.05em] mt-auto pt-16 text-[20.8cqi] leading-[0.95] font-medium tracking-[-0.065em] whitespace-nowrap">
        {me.name}
      </h1>
      <div className="mt-[2cqi] h-[52svh] overflow-hidden rounded-2xl transition-[clip-path] duration-1200 ease-[cubic-bezier(0.2,0.8,0.2,1)] [clip-path:inset(0_round_1rem)] motion-safe:starting:[clip-path:inset(100%_0_0_0_round_1rem)]">
        <img
          src={me.photo.src}
          alt={me.photo.alt}
          className="size-full object-cover transition-[scale] duration-1600 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-safe:starting:scale-115"
        />
      </div>
    </section>
  );
}
