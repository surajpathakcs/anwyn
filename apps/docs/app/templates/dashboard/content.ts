// Everything on the page. Ashgrove is invented, and so is everyone in it.
// The day is fixed so that the page reads the same whenever it's opened.

export const house = { name: "Ashgrove", place: "Skye", today: "Wednesday 17 June", day: 17 };

export const rooms = [
  { id: "cuillin", name: "Cuillin", rate: 145 },
  { id: "raasay", name: "Raasay", rate: 135 },
  { id: "trotternish", name: "Trotternish", rate: 160 },
  { id: "storr", name: "Storr", rate: 120 },
  { id: "quiraing", name: "Quiraing", rate: 150 },
  { id: "waternish", name: "Waternish", rate: 110 },
  { id: "loft", name: "The Loft", rate: 175 },
] as const;

type RoomId = (typeof rooms)[number]["id"];

export interface Booking {
  id: string;
  guest: string;
  party: number;
  room: RoomId;
  /** Day of June. */
  arrives: number;
  nights: number;
  paid: boolean;
  /** For tonight's arrivals. */
  eta?: string;
  note?: string;
}

export const bookings: Booking[] = [
  { id: "corrin", guest: "Bea Corrin", party: 1, room: "quiraing", arrives: 14, nights: 3, paid: true },
  { id: "nair", guest: "Priya and Sam Nair", party: 2, room: "loft", arrives: 14, nights: 5, paid: true },
  { id: "teller", guest: "Morag Teller", party: 1, room: "cuillin", arrives: 15, nights: 4, paid: true },
  { id: "brekke", guest: "Jonas Brekke", party: 2, room: "storr", arrives: 16, nights: 3, paid: false },
  {
    id: "fenwick",
    guest: "Hollis Fenwick",
    party: 2,
    room: "raasay",
    arrives: 17,
    nights: 2,
    paid: true,
    eta: "15:30",
    note: "Walking the ridge tomorrow, packed lunch for two",
  },
  {
    id: "aubert",
    guest: "The Aubert family",
    party: 4,
    room: "trotternish",
    arrives: 17,
    nights: 3,
    paid: false,
    eta: "17:00",
    note: "Cot set up, one guest eats no dairy",
  },
  {
    id: "calder",
    guest: "Ines Calder",
    party: 1,
    room: "waternish",
    arrives: 17,
    nights: 1,
    paid: false,
    eta: "20:45",
    note: "Late ferry, leave the porch light on",
  },
  { id: "moss", guest: "Declan Moss", party: 2, room: "quiraing", arrives: 18, nights: 2, paid: false },
  { id: "tanabe", guest: "Yuki Tanabe", party: 1, room: "waternish", arrives: 18, nights: 3, paid: true },
  { id: "kettle", guest: "Rhona Kettle", party: 2, room: "raasay", arrives: 19, nights: 4, paid: false },
  { id: "lind", guest: "Oskar Lind", party: 2, room: "storr", arrives: 20, nights: 2, paid: false },
];

export const roomOf = (booking: Booking) => rooms.find((room) => room.id === booking.room)!;
export const totalOf = (booking: Booking) => roomOf(booking).rate * booking.nights;
export const date = (day: number) => `${day} Jun`;
export const pounds = { style: "currency", currency: "GBP", maximumFractionDigits: 0 } as const;
export const money = (value: number) => new Intl.NumberFormat("en-GB", pounds).format(value);

export type Stay = "Leaving today" | "Staying" | "Arriving" | "Here" | "Coming";

export function stayOf(booking: Booking, checkedIn: readonly string[]): Stay {
  if (booking.arrives > house.day) return "Coming";
  if (booking.arrives === house.day) return checkedIn.includes(booking.id) ? "Here" : "Arriving";
  return booking.arrives + booking.nights === house.day ? "Leaving today" : "Staying";
}

/** Money received in June, up to this morning. */
export const takings = [
  { week: "1 to 7 June", amount: 4385 },
  { week: "8 to 14 June", amount: 5120 },
  { week: "15 to 17 June", amount: 2240 },
];

/** Nights sold by month of stay. June onwards counts what is booked ahead. */
export const nights = [
  { month: "Jan", before: 62, now: 71 },
  { month: "Feb", before: 74, now: 80 },
  { month: "Mar", before: 108, now: 121 },
  { month: "Apr", before: 146, now: 158 },
  { month: "May", before: 171, now: 188 },
  { month: "Jun", before: 182, now: 196 },
  { month: "Jul", before: 199, now: 204 },
  { month: "Aug", before: 203, now: 181 },
  { month: "Sep", before: 176, now: 132 },
  { month: "Oct", before: 128, now: 74 },
  { month: "Nov", before: 61, now: 28 },
  { month: "Dec", before: 57, now: 22 },
];

export const switches = [
  { id: "online", label: "Take bookings online", hint: "The website shows free rooms" },
  { id: "stove", label: "Light the stove at four", hint: "Reminds whoever is on" },
  { id: "garden", label: "Breakfast in the garden", hint: "Tells guests the night before" },
] as const;

export type SwitchId = (typeof switches)[number]["id"];
