/** Every word, link and picture on the page. Make it yours by editing this file. */

export const person = {
  name: "Sam Arden",
  does: "Product designer. I work on the parts of a service people only notice when they’re missing.",
  place: "By the water in Rosendal",
  email: "sam@arden.example",
  description: "Sam Arden, product designer. Work, history, prices and photographs, in the order you need them.",
  photo: { src: "/samples/p1015-wide.jpg", alt: "A deep blue fjord between bare hills" },
};

export type SectionId = "work" | "history" | "terms" | "notes" | "photographs";

/**
 * Who comes by, and what they came for. The page puts itself in that order. Each has its own address, such as ?for=hiring,
 * so the link in a job application opens on the right page.
 */
export const visitors: readonly {
  id: string;
  words: string;
  line: string;
  order: readonly SectionId[];
  action: { words: string; subject: string };
}[] = [
  {
    id: "looking",
    words: "Looking around",
    line: "Welcome. Pictures first, then what I’ve been making.",
    order: ["photographs", "work", "notes", "history", "terms"],
    action: { words: "Say hello", subject: "Hello" },
  },
  {
    id: "hiring",
    words: "Hiring",
    line: "I’m open to one permanent role, from March. Here’s where I’ve been.",
    order: ["history", "work", "notes", "photographs", "terms"],
    action: { words: "Ask for my CV", subject: "A role" },
  },
  {
    id: "project",
    words: "Planning a project",
    line: "I take on four a year. Here’s what they cost and how they went.",
    order: ["terms", "work", "history", "notes", "photographs"],
    action: { words: "Tell me about it", subject: "A project" },
  },
];

export const titles: Record<SectionId, string> = {
  work: "Work",
  history: "Where I’ve been",
  terms: "What it costs",
  notes: "Notes",
  photographs: "On the way to work",
};

export const work = [
  {
    name: "Fjordline",
    text: "Tickets for eleven ferries that never leave on time, and an app that says so before you’ve walked down.",
    result: "A third fewer calls on windy days",
    year: "2026",
    href: "#fjordline",
    src: "/samples/p1043-wide.jpg",
    alt: "Granite cliffs reflected in a slow river",
  },
  {
    name: "Seter",
    text: "Booking for summer farms, made for owners who answer once a day.",
    result: "Booked out by May",
    year: "2025",
    href: "#seter",
    src: "/samples/p1018.jpg",
    alt: "A single-track road below green cliffs",
  },
  {
    name: "Vannverk",
    text: "One screen for the people who keep a town’s water running.",
    result: "Night shifts of one, not two",
    year: "2024",
    href: "#vannverk",
    src: "/samples/p1039.jpg",
    alt: "A tall waterfall dropping into a wooded gorge",
  },
];

export const history = [
  {
    id: "a",
    year: "2023",
    title: "Independent",
    place: "Ferries, farms and water",
    text: "Four projects a year, start to finish.",
  },
  {
    id: "b",
    year: "2019",
    title: "Lead designer",
    place: "A regional bank",
    text: "Rebuilt the app around the three things people open it for.",
  },
  {
    id: "c",
    year: "2016",
    title: "Designer",
    place: "A public library",
    text: "Learned to write a label that needs no manual.",
  },
];

export const terms = [
  {
    name: "A look at what you have",
    time: "One week",
    price: "€3,200",
    text: "I use it, watch five others use it, and write down what to fix first.",
  },
  {
    name: "One hard part",
    time: "Four to six weeks",
    price: "€16,000",
    text: "The booking, the first day, the thing people ring you about. Designed, tried and handed over.",
  },
  {
    name: "The whole thing",
    time: "Three to five months",
    price: "from €48,000",
    text: "From the first talk to people using it, with your own team beside me.",
  },
];

export const notes = [
  { title: "Say when, not soon", when: "September 2026", href: "#when" },
  { title: "The third time someone asks", when: "May 2026", href: "#third" },
  { title: "Designing for the night shift", when: "January 2026", href: "#night" },
];

export const photographs = [
  {
    src: "/samples/p10.jpg",
    width: 900,
    height: 1100,
    alt: "Young conifers in front of blue water",
    caption: "The bus stop",
  },
  {
    src: "/samples/p29.jpg",
    width: 900,
    height: 1100,
    alt: "Snow-covered mountains above a valley",
    caption: "First snow",
  },
  {
    src: "/samples/p28.jpg",
    width: 900,
    height: 1100,
    alt: "A burn running over flat rock into woodland",
    caption: "Behind the house",
  },
  {
    src: "/samples/p15.jpg",
    width: 900,
    height: 1100,
    alt: "A narrow white waterfall above broken slate",
    caption: "After rain",
  },
  { src: "/samples/p1043.jpg", width: 900, height: 1100, alt: "Cliffs and pines beside a river", caption: "Upriver" },
  {
    src: "/samples/p1050.jpg",
    width: 900,
    height: 1100,
    alt: "Sea stacks in green water",
    caption: "The long way round",
  },
];
