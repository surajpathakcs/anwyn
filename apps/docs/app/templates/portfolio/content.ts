/** Every word, link and picture on the page. Make it yours by editing this file. */

export const person = {
  name: "Ailsa Moray",
  email: "hello@ailsamoray.example",
  description: "Landscape photographer and web designer on the Isle of Skye.",
};

export const nav = [
  { id: "work", label: "Websites", href: "#work" },
  { id: "photographs", label: "Photographs", href: "#photographs" },
  { id: "about", label: "About", href: "#about" },
];

export const hero = {
  title: "Photographs and websites for places worth the drive.",
  lede: "I'm Ailsa. I work from Staffin, on the north end of Skye, with people who run small places: guesthouses, boat trips, workshops.",
  photo: {
    src: "/samples/p1018-wide.jpg",
    alt: "A single-track road winding below the green cliffs of the Quiraing under low cloud",
    caption: "The Quiraing road, ten minutes from my desk.",
  },
};

export const projects = [
  {
    name: "Camas Bothy",
    kind: "Guesthouse website and photography",
    story:
      "Three rooms above a shingle bay. The site shows each window's view and takes booking requests without a middleman.",
    year: "2026",
    src: "/samples/p1039.jpg",
    alt: "A tall waterfall dropping into a green wooded gorge",
  },
  {
    name: "Rubha Boat Trips",
    kind: "Sailing times and tickets",
    story:
      "Departures change with the weather, so the skipper updates them from her phone. Today's sailings sit at the top of the page.",
    year: "2025",
    src: "/samples/p1050.jpg",
    alt: "Pale sea stacks standing in dark green water beneath a clouded sky",
  },
  {
    name: "Glen Road Weavers",
    kind: "Online shop",
    story:
      "Each length of cloth is one of a kind. I photograph it by the north window and it goes on sale the same afternoon.",
    year: "2025",
    src: "/samples/p28.jpg",
    alt: "A burn running over flat rock into bright spring woodland",
  },
];

export const photographs = [
  {
    src: "/samples/p1015-wide.jpg",
    width: 1500,
    height: 1000,
    title: "Long water",
    alt: "A deep blue fjord between bare rock hills, seen from a high ledge",
  },
  {
    src: "/samples/p15.jpg",
    width: 900,
    height: 1100,
    title: "After a week of rain",
    alt: "A narrow white waterfall above a bed of broken slate",
  },
  {
    src: "/samples/p10.jpg",
    width: 900,
    height: 1100,
    title: "Across the sound",
    alt: "Young conifers in front of blue water and a far line of hills",
  },
  {
    src: "/samples/p29-wide.jpg",
    width: 1500,
    height: 1000,
    title: "First snow, far from home",
    alt: "Snow-covered mountains above a deep, shadowed valley",
  },
  {
    src: "/samples/p1043-wide.jpg",
    width: 1500,
    height: 1000,
    title: "Still river, September",
    alt: "Granite cliffs and pines reflected in a slow river",
  },
];

export const clients = ["Camas Bothy", "Rubha Boat Trips", "Glen Road Weavers", "Kilbride Pottery", "The Byre Café"];

export const about = {
  title: "I'd rather photograph your place than find a stock picture of it.",
  /** A link inside the text, with a card that shows where it goes. */
  link: {
    words: "the Quiraing",
    href: "#top",
    title: "The Quiraing",
    description: "A landslip on the Trotternish ridge, and where most of my mornings start.",
    image: "/samples/p1018.jpg",
  },
  before: "I grew up below",
  after:
    ", trained as a web designer in Glasgow and came home with a camera. Now I do both jobs for the same people, so the pictures and the pages fit each other.",
  questions: [
    {
      id: "cost",
      title: "What does a website cost?",
      content:
        "Most small sites are between £1,800 and £4,500, photography included. You get a fixed price before we start.",
    },
    {
      id: "time",
      title: "How long does it take?",
      content: "Six to eight weeks. The photography depends on the weather, so we book two days and a spare.",
    },
    {
      id: "travel",
      title: "Do you work off the island?",
      content: "Yes, across the Highlands and Islands. Travel is charged at cost.",
    },
    {
      id: "after",
      title: "What happens after launch?",
      content: "You can change the words and pictures yourself. I'll show you how, and I answer the phone.",
    },
  ],
};

export const contact = {
  title: "Tell me about your place.",
  lede: "A few lines is plenty: what it is, where it is and when you'd like to be found. I reply within a week.",
};
