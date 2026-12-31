/** Every word, link and picture on the page. Make it yours by editing this file. */

export const person = {
  name: "Noa Ferris",
  email: "noa@ferris.example",
  description: "Noa Ferris builds software for people who work outdoors.",
};

export interface Project {
  kind: "project";
  name: string;
  year: string;
  text: string;
  /** What you did, in a few words each. */
  did: string[];
  link: { words: string; href: string };
  photo: { src: string; alt: string };
  /** A piece of the thing itself, laid on the photograph. */
  piece: { title: string; rows: [string, string][]; foot: string };
}
export type Opening =
  | Project
  | { kind: "jobs"; items: { id: string; year: string; title: string; place: string; text: string }[] }
  | { kind: "notes"; items: { title: string; text: string; when: string; href: string }[] }
  | { kind: "write"; text: string; elsewhere: { words: string; href: string }[] };

/** Words, and words that open. What opens comes under its paragraph. */
export type Part = string | { id: string; words: string; opens: Opening };

export const paragraphs: Part[][] = [
  [
    "I’m Noa. I make software for people who work outdoors, where the signal is poor and the gloves stay on. Lately that’s ",
    {
      id: "tideline",
      words: "a tide table for small harbours",
      opens: {
        kind: "project",
        name: "Tideline",
        year: "2026",
        text: "Forty harbours too small for the printed tables. It works out each one from its neighbours, and keeps a month of them on the phone for when there’s no signal.",
        did: ["Design and code", "The sums behind it", "Three winters of asking skippers"],
        link: { words: "Open Tideline", href: "#tideline" },
        photo: { src: "/samples/p1050.jpg", alt: "Sea stacks standing in green water below a cliff" },
        piece: {
          title: "North pier, today",
          rows: [
            ["High", "06:42"],
            ["Low", "12:58"],
            ["High", "19:11"],
          ],
          foot: "Saved for 31 days",
        },
      },
    },
    " and ",
    {
      id: "coldstart",
      words: "a logbook for mountain huts",
      opens: {
        kind: "project",
        name: "Hutbook",
        year: "2025",
        text: "Wardens used to phone each other every evening to say who had arrived. Now the huts tell each other, by radio if they have to.",
        did: ["Design and code", "Syncing over a slow radio", "Training eleven wardens"],
        link: { words: "Read how it works", href: "#hutbook" },
        photo: { src: "/samples/p29.jpg", alt: "Snow on a line of mountains above a dark valley" },
        piece: {
          title: "Upper hut, tonight",
          rows: [
            ["Expected", "14"],
            ["Arrived", "11"],
            ["Still out", "3"],
          ],
          foot: "Heard from 4 minutes ago",
        },
      },
    },
    ".",
  ],
  [
    "Before that I spent nine years ",
    {
      id: "jobs",
      words: "in other people’s teams",
      opens: {
        kind: "jobs",
        items: [
          {
            id: "own",
            year: "2024",
            title: "On my own",
            place: "Small teams, two at a time",
            text: "From the first sketch to the thing people use.",
          },
          {
            id: "lead",
            year: "2020",
            title: "Lead engineer",
            place: "A mapping company",
            text: "Six people, one map, and offline by default.",
          },
          {
            id: "front",
            year: "2015",
            title: "Interface engineer",
            place: "A railway timetable",
            text: "Learned that nobody reads a screen while running.",
          },
        ],
      },
    },
    ", where I learned to ship on a Tuesday and to delete more than I add. I still ",
    {
      id: "notes",
      words: "write down what I find out",
      opens: {
        kind: "notes",
        items: [
          {
            title: "Buttons for cold hands",
            text: "What a pair of ski gloves does to a tap target.",
            when: "October 2026",
            href: "#cold-hands",
          },
          {
            title: "The last good copy",
            text: "Showing old data honestly, and saying how old it is.",
            when: "June 2026",
            href: "#last-copy",
          },
          {
            title: "A month without a spinner",
            text: "What people do while they wait, if you let them.",
            when: "February 2026",
            href: "#spinner",
          },
        ],
      },
    },
    ", mostly so I don’t have to find it out twice.",
  ],
  [
    "I have room for one more project from March. If yours has to work in the rain, ",
    {
      id: "write",
      words: "write to me",
      opens: {
        kind: "write",
        text: "Tell me who it’s for and what they do now instead. I answer within two days, also when it’s a no.",
        elsewhere: [
          { words: "Code", href: "#code" },
          { words: "CV", href: "#cv" },
        ],
      },
    },
    ".",
  ],
];

/** Open when the page does, so people see how it works. */
export const openAtFirst = ["tideline"];
