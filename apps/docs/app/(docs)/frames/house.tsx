import type { ReactElement } from "react";

const rooms = [
  { name: "The Garden Room", price: 124, text: "Opens onto the herbs", src: "/samples/p1043.jpg" },
  { name: "The Byre", price: 142, text: "Under the old beams", src: "/samples/p1050.jpg" },
  { name: "The Loft", price: 98, text: "For one, with a desk", src: "/samples/p1039.jpg" },
] as const;

const Picture = ({ src, className }: { src: string; className: string }): ReactElement => (
  // eslint-disable-next-line @next/next/no-img-element -- a small local picture
  <img src={src} alt="" loading="lazy" draggable={false} className={`object-cover ${className}`} />
);

/** The guest house's own page, on a phone. Real, so it can be scrolled and pressed. */
export function HouseOnPhone(): ReactElement {
  return (
    <div className="relative bg-[#fbfaf7] pb-28 text-[#262421]">
      <div className="relative">
        <Picture src="/samples/p1018.jpg" className="h-[430px] w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/35" />
        <p className="absolute inset-x-6 bottom-6 text-[40px] leading-[1.05] font-medium tracking-[-0.03em] text-white">
          Four rooms at the end of the road
        </p>
      </div>
      <p className="px-6 pt-6 text-[17px] leading-relaxed text-[#5c574e]">
        Breakfast until ten, a fire in the evening, and nobody in a hurry.
      </p>
      <ul className="mt-7 grid gap-7 px-6">
        {rooms.map(({ name, price, text, src }) => (
          <li key={name}>
            <Picture src={src} className="h-[200px] w-full rounded-2xl" />
            <p className="mt-3 flex justify-between text-[18px] font-medium">
              {name} <span className="tabular-nums">£{price}</span>
            </p>
            <p className="text-[15px] text-[#6a665e]">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The same page, wide. */
export function HouseWide(): ReactElement {
  return (
    <div className="bg-[#fbfaf7] text-[#262421]">
      <div className="flex items-center justify-between px-14 py-7 text-[17px]">
        <p className="text-[21px] font-medium tracking-[-0.02em]">The guest house</p>
        <p className="flex gap-9 text-[#5c574e]">
          <span>Rooms</span>
          <span>Breakfast</span>
          <span>Getting here</span>
        </p>
      </div>
      <div className="relative mx-6 overflow-hidden rounded-3xl">
        <Picture src="/samples/p1018-wide.jpg" className="h-[590px] w-full" />
        <div className="absolute inset-0 bg-gradient-to-tr from-black/60 via-black/5 to-transparent" />
        <p className="absolute bottom-11 left-11 max-w-[660px] text-[76px] leading-none font-medium tracking-[-0.04em] text-white">
          Four rooms at the end of the road
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-7 px-6 pt-14 pb-16">
        {rooms.map(({ name, price, text, src }) => (
          <li key={name}>
            <Picture src={src} className="h-[290px] w-full rounded-2xl" />
            <p className="mt-4 flex justify-between text-[21px] font-medium">
              {name} <span className="tabular-nums">£{price}</span>
            </p>
            <p className="text-[17px] text-[#6a665e]">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
