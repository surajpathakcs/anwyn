import { pieces, type Slug } from "./pieces";

export interface Group {
  slug: string;
  name: string;
  /** What someone would come here for. */
  blurb: string;
  /** The piece whose picture stands for the group. */
  face: Slug;
  pieces: readonly Slug[];
}

const byJob: readonly Group[] = [
  {
    slug: "buttons",
    name: "Buttons and choices",
    blurb: "Things to press, switch and slide.",
    face: "slider",
    pieces: ["button", "copy", "choice", "toggle-group", "slider", "rating", "theme-switch"],
  },
  {
    slug: "forms",
    name: "Forms",
    blurb: "Every kind of answer you might ask for, and what to say when it's wrong.",
    face: "date-picker",
    pieces: [
      "form",
      "input",
      "fields",
      "select",
      "combobox",
      "date-picker",
      "time-picker",
      "booking",
      "phone-field",
      "masked-field",
      "tag-field",
      "mention-field",
      "color-picker",
      "upload",
      "crop",
      "signature",
      "editor",
      "questions",
    ],
  },
  {
    slug: "navigation",
    name: "Getting around",
    blurb: "Headers, menus and the way back.",
    face: "command-menu",
    pieces: [
      "navbar",
      "sidebar",
      "tabs",
      "menu",
      "command-menu",
      "breadcrumbs",
      "pagination",
      "dock",
      "page-transition",
      "reading-line",
      "tour",
    ],
  },
  {
    slug: "messages",
    name: "Dialogs and messages",
    blurb: "Asking, telling and warning, without losing anyone's place.",
    face: "notifications",
    pieces: ["dialog", "popover", "tooltip", "confirm", "toast", "alert", "notifications"],
  },
  {
    slug: "status",
    name: "Status and waiting",
    blurb: "How it's going, and what to show until it's done.",
    face: "stat",
    pieces: ["badge", "avatar", "progress", "loader", "skeleton", "empty", "stat", "counter"],
  },
  {
    slug: "data",
    name: "Data",
    blurb: "Tables, charts, calendars and boards for real records.",
    face: "table",
    pieces: [
      "data-table",
      "table",
      "data-grid",
      "sheet-import",
      "flow",
      "filters",
      "chart",
      "pie",
      "activity",
      "timeline",
      "event-calendar",
      "board",
      "tree",
      "sortable",
      "selection",
      "swipe-row",
      "qr",
    ],
  },
  {
    slug: "ai",
    name: "AI and code",
    blurb: "A conversation, what the assistant did, and what it stands on.",
    face: "trace",
    pieces: ["chat", "markdown", "trace", "sources", "code", "terminal"],
  },
  {
    slug: "media",
    name: "Photos and film",
    blurb: "Pictures to look through, open, compare and play.",
    face: "panels",
    pieces: [
      "gallery",
      "carousel",
      "glass-carousel",
      "lightbox",
      "compare",
      "video",
      "embed",
      "panels",
      "peek",
      "frames",
      "scene",
      "develop",
    ],
  },
  {
    slug: "layout",
    name: "Page layout",
    blurb: "The shape of a page, and how its words arrive.",
    face: "bento",
    pieces: [
      "accordion",
      "bento",
      "marquee",
      "stack",
      "approach",
      "sideways",
      "resizable",
      "scroll-area",
      "backdrop",
      "headline",
      "words",
      "lit-text",
      "edge",
      "links",
    ],
  },
  {
    slug: "showpieces",
    name: "Showpieces",
    blurb: "Something to look at first, and to use once.",
    face: "globe",
    pieces: ["globe", "liquid", "sundial", "holo-card", "letter", "rose", "pond", "dust", "anatomy"],
  },
];

const bySlug = new Map(pieces.map((piece) => [piece.slug, piece]));

/** Every piece once, by the job it does, and by name within it. `groups.test.ts` holds this to `pieces`. */
export const groups: readonly Group[] = byJob.map((group) => ({
  ...group,
  pieces: group.pieces.toSorted((a, b) => pieceOf(a).name.localeCompare(pieceOf(b).name, "en")),
}));

/** A piece's name and blurb. */
export function pieceOf(slug: Slug): (typeof pieces)[number] {
  const piece = bySlug.get(slug);
  if (!piece) throw new Error(`No piece called "${slug}"`);
  return piece;
}

/** The group a piece is in. */
export function groupOf(slug: Slug): Group {
  const group = groups.find((each) => each.pieces.includes(slug));
  if (!group) throw new Error(`"${slug}" is in no group: add it to content/groups.ts`);
  return group;
}

const inOrder = groups.flatMap((group) => group.pieces);

/** The pieces before and after one, in the order of the menu. */
export function neighboursOf(slug: Slug): { before?: Slug; after?: Slug } {
  const at = inOrder.indexOf(slug);
  return { before: inOrder[at - 1], after: inOrder[at + 1] };
}
