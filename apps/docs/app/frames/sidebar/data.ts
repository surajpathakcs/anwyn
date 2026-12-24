// Everything the app shows. Ashgrove is invented, and so is everyone in it.
// The day is fixed so that the pages read the same whenever they're opened.

export const today = 17;

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
/** 15 June is a Monday here. */
export const dayName = (day: number) => `${weekdays[(day - 15) % 7]} ${day} June`;
export const week = [17, 18, 19, 20, 21, 22, 23];

export const rooms = [
  {
    id: "loft",
    name: "The Loft",
    rate: 175,
    sleeps: 2,
    photo: "/samples/p1018.jpg",
    about: "Under the eaves, with the long window over the bay.",
    jobs: ["Fresh linen on the 19th", "Skylight catch is stiff"],
  },
  {
    id: "shore",
    name: "Shore Room",
    rate: 145,
    sleeps: 2,
    photo: "/samples/p1015.jpg",
    about: "Ground floor, a few steps from the water.",
    jobs: ["Top up the tea tray", "Bath sealant booked for July"],
  },
  {
    id: "garden",
    name: "Garden Room",
    rate: 160,
    sleeps: 4,
    photo: "/samples/p10.jpg",
    about: "Opens onto the kitchen garden. Takes a cot and a spare bed.",
    jobs: ["Set up the cot for the 18th", "Oil the garden door"],
  },
  {
    id: "byre",
    name: "Byre",
    rate: 120,
    sleeps: 2,
    photo: "/samples/p1043.jpg",
    about: "The old cattle shed, stone walls and its own stove.",
    jobs: ["Fill the log basket", "Sweep the flue in September"],
  },
] as const;

export type RoomId = (typeof rooms)[number]["id"];
export const roomName = (id: RoomId) => rooms.find((room) => room.id === id)!.name;

export interface Stay {
  guest: string;
  from: string;
  /** Times they've stayed, this one included. */
  visits: number;
  room: RoomId;
  party: number;
  /** Day of June. */
  arrives: number;
  nights: number;
  eta: string;
  note: string;
}

export const stays: Stay[] = [
  {
    guest: "Priya and Sam Nair",
    from: "Leeds",
    visits: 3,
    room: "loft",
    party: 2,
    arrives: 14,
    nights: 5,
    eta: "16:00",
    note: "Anniversary on Thursday",
  },
  {
    guest: "Bea Corrin",
    from: "Cork",
    visits: 1,
    room: "byre",
    party: 1,
    arrives: 14,
    nights: 3,
    eta: "18:00",
    note: "Leaving for the 10:40 ferry",
  },
  {
    guest: "Ailsa Teller",
    from: "Dundee",
    visits: 5,
    room: "shore",
    party: 1,
    arrives: 15,
    nights: 2,
    eta: "14:00",
    note: "Settled up already",
  },
  {
    guest: "Jonas Brekke",
    from: "Bergen",
    visits: 1,
    room: "garden",
    party: 2,
    arrives: 16,
    nights: 2,
    eta: "15:00",
    note: "Early breakfast, 07:15",
  },
  {
    guest: "Hollis Fenwick",
    from: "Bristol",
    visits: 2,
    room: "shore",
    party: 2,
    arrives: 17,
    nights: 2,
    eta: "15:30",
    note: "Packed lunch for two tomorrow",
  },
  {
    guest: "Ines Calder",
    from: "Porto",
    visits: 1,
    room: "byre",
    party: 1,
    arrives: 17,
    nights: 1,
    eta: "20:45",
    note: "Late ferry, leave the porch light on",
  },
  {
    guest: "The Aubert family",
    from: "Lyon",
    visits: 2,
    room: "garden",
    party: 4,
    arrives: 18,
    nights: 3,
    eta: "17:00",
    note: "Cot, and one guest eats no dairy",
  },
  {
    guest: "Rhona Kettle",
    from: "Inverness",
    visits: 7,
    room: "loft",
    party: 2,
    arrives: 19,
    nights: 4,
    eta: "13:30",
    note: "Likes the desk by the window",
  },
  {
    guest: "Yuki Tanabe",
    from: "Kyoto",
    visits: 1,
    room: "byre",
    party: 1,
    arrives: 19,
    nights: 3,
    eta: "16:15",
    note: "Meet at the bus stop",
  },
  {
    guest: "Oskar Lind",
    from: "Malmö",
    visits: 1,
    room: "shore",
    party: 2,
    arrives: 20,
    nights: 2,
    eta: "17:45",
    note: "Bringing bicycles",
  },
];

export const leaves = (stay: Stay) => stay.arrives + stay.nights;
export const taken = (day: number) => stays.filter((s) => s.arrives <= day && leaves(s) > day).length;

export const messages = [
  {
    from: "Ines Calder",
    when: "08:12",
    unread: true,
    text: "The ferry is on time, so I should be with you just before nine.",
  },
  {
    from: "The Aubert family",
    when: "07:40",
    unread: true,
    text: "Is there somewhere dry for a pushchair? We can fold it.",
  },
  { from: "Oskar Lind", when: "Yesterday", unread: true, text: "May we keep two bicycles indoors overnight?" },
  { from: "Rhona Kettle", when: "Monday", unread: false, text: "Same room as ever, please. See you Friday." },
];

export const unread = messages.filter((message) => message.unread).length;

export const photos = [
  { src: "/samples/p1018.jpg", alt: "Hills under low cloud", caption: "From the Loft" },
  { src: "/samples/p1015.jpg", alt: "A river far below a cliff", caption: "The walk north" },
  { src: "/samples/p1043.jpg", alt: "Granite above a quiet river", caption: "Down at the water" },
  { src: "/samples/p29.jpg", alt: "A mountain in clear air", caption: "A guest's postcard" },
  { src: "/samples/p10.jpg", alt: "A path through woodland", caption: "Behind the house" },
  { src: "/samples/p28.jpg", alt: "Trees in soft light", caption: "Early morning" },
];
