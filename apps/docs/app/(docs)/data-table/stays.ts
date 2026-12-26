export interface Stay {
  id: string;
  guest: string;
  room: string;
  status: "Paid" | "Due" | "Cancelled";
  arrives: string;
  nights: number;
  total: number;
}

const FIRST =
  "Morag Jonas Priya Tom Elin Marco Aiko Fergus Claire Sam Ines Rhona Zoë Leo Nadia Owen Maja Rafael Hana Iona".split(
    " ",
  );
const LAST =
  "Sinclair Weber Nair Ashworth Haugen Bellini Tanaka MacLeod Dubois Okafor Carvalho Beaton Lind Moreau Kaya Byrne Novak Silva Sato Reid".split(
    " ",
  );
const ROOMS = [
  ["Loft", 145],
  ["Harbour", 165],
  ["Garden", 120],
  ["Byre", 110],
  ["Bothy", 95],
] as const;

/** The same made-up stays every time, so the server's page and the browser's agree. */
export function makeStays(count: number): Stay[] {
  let seed = 11;
  const pick = (below: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  const start = Date.UTC(2024, 0, 1);
  return Array.from({ length: count }, (_, i) => {
    const [room, rate] = ROOMS[pick(ROOMS.length)];
    const nights = 1 + pick(7);
    const luck = pick(20);
    return {
      id: `B-${String(i + 1).padStart(6, "0")}`,
      guest: `${FIRST[pick(FIRST.length)]} ${LAST[pick(LAST.length)]}`,
      room,
      status: luck < 14 ? "Paid" : luck < 18 ? "Due" : "Cancelled",
      arrives: new Date(start + pick(1100) * 86_400_000).toISOString().slice(0, 10),
      nights,
      total: nights * rate,
    };
  });
}
