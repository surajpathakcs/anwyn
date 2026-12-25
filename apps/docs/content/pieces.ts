export type Slug =
  | "button"
  | "liquid"
  | "dialog"
  | "input"
  | "select"
  | "theme-switch"
  | "skeleton"
  | "selection"
  | "toast"
  | "command-menu"
  | "scene"
  | "compare"
  | "carousel"
  | "progress"
  | "swipe-row"
  | "navbar"
  | "accordion"
  | "lightbox"
  | "tooltip"
  | "date-picker"
  | "menu"
  | "table"
  | "chart"
  | "upload"
  | "chat"
  | "slider"
  | "choice"
  | "dock"
  | "marquee"
  | "stack"
  | "page-transition"
  | "tabs"
  | "code"
  | "video"
  | "panels"
  | "combobox"
  | "timeline"
  | "booking"
  | "crop"
  | "fields"
  | "form"
  | "headline"
  | "peek"
  | "gallery"
  | "board"
  | "tour"
  | "signature"
  | "sidebar"
  | "approach"
  | "sideways"
  | "activity"
  | "tree"
  | "embed"
  | "counter"
  | "bento"
  | "sortable"
  | "rose"
  | "pond"
  | "dust"
  | "develop"
  | "letter"
  | "holo-card"
  | "sundial"
  | "reading-line"
  | "lit-text"
  | "anatomy"
  | "popover"
  | "color-picker"
  | "avatar"
  | "badge"
  | "alert"
  | "breadcrumbs"
  | "pagination"
  | "resizable"
  | "event-calendar"
  | "words"
  | "edge"
  | "links"
  | "frames"
  | "terminal"
  | "trace"
  | "sources"
  | "questions"
  | "time-picker"
  | "confirm"
  | "copy"
  | "empty"
  | "loader"
  | "stat"
  | "qr"
  | "globe"
  | "backdrop"
  | "data-grid"
  | "editor"
  | "filters"
  | "notifications"
  | "tag-field"
  | "mention-field"
  | "phone-field"
  | "masked-field"
  | "rating"
  | "toggle-group"
  | "scroll-area";

export const pieces: { slug: Slug; name: string; blurb: string }[] = [
  {
    slug: "popover",
    name: "Popover",
    blurb:
      "Anything you like beside the button that opened it. It grows from the button's edge, and goes back into it.",
  },
  {
    slug: "color-picker",
    name: "Color picker",
    blurb: "The colour under your finger, with its name, its swatches, and whether words can be read on it.",
  },
  {
    slug: "avatar",
    name: "Avatar",
    blurb: "There is always someone there: initials first, then the photo. A row of them spreads to show each face.",
  },
  {
    slug: "badge",
    name: "Badge",
    blurb: "A small word of status. When it changes, its words roll and its width follows.",
  },
  {
    slug: "alert",
    name: "Alert",
    blurb: "A message that stays in the page, or across the top of it. It makes room for itself, and gives it back.",
  },
  {
    slug: "breadcrumbs",
    name: "Breadcrumbs",
    blurb: "The way back up, always on one line. When there's no room, the middle folds into a menu.",
  },
  {
    slug: "pagination",
    name: "Pagination",
    blurb: "Pages of a long list. The row never changes width, so Next stays under your finger.",
  },
  {
    slug: "resizable",
    name: "Resizable",
    blurb:
      "Panes with an edge you can pull. It holds a little at the sizes that matter, and folds away with a clear pull.",
  },
  {
    slug: "event-calendar",
    name: "Event calendar",
    blurb: "A week, a day or a month of events you can pick up, stretch, and draw on empty space.",
  },
  {
    slug: "words",
    name: "Words",
    blurb: "A word that changes as print, weather or a hand would change it.",
  },
  {
    slug: "edge",
    name: "Edge",
    blurb: "Light that runs along an edge as it would on metal or glass, and means something.",
  },
  {
    slug: "links",
    name: "Links",
    blurb: "Threads between things on the page. They sway when you move what they hold.",
  },
  {
    slug: "frames",
    name: "Frames",
    blurb: "Your page in a real phone, tablet or browser, sharp at any size and alive in it.",
  },
  {
    slug: "terminal",
    name: "Terminal",
    blurb: "A command that types itself, there to be copied.",
  },
  {
    slug: "trace",
    name: "Trace",
    blurb: "What an assistant is doing, in one calm line that opens into the whole story. It asks before it acts.",
  },
  {
    slug: "sources",
    name: "Sources",
    blurb: "A small number in the text, and what it stands on, right there.",
  },
  {
    slug: "questions",
    name: "Questions",
    blurb: "One question at a time, answered by a press or a number key. Go back without losing any.",
  },
  {
    slug: "time-picker",
    name: "Time picker",
    blurb: "Type it any way you like, or turn it with a finger.",
  },
  {
    slug: "confirm",
    name: "Confirm",
    blurb: "Ask before something that can't be undone, in one line of code.",
  },
  {
    slug: "copy",
    name: "Copy button",
    blurb: "You see that it was copied, and what.",
  },
  {
    slug: "empty",
    name: "Empty state",
    blurb: "An empty place that shows what will be there.",
  },
  {
    slug: "loader",
    name: "Loader",
    blurb: "Waiting that knows how long it has been, and says so.",
  },
  {
    slug: "stat",
    name: "Stat",
    blurb: "A figure with its story: what it was, which way it went, and whether that's good.",
  },
  {
    slug: "qr",
    name: "QR code",
    blurb: "A code that can be read, whatever you do to its looks.",
  },
  {
    slug: "globe",
    name: "Globe",
    blurb:
      "The world as it looks from space, in the light it has right now. Turn it with a finger, and press a place to bring it round.",
  },
  {
    slug: "backdrop",
    name: "Backdrop",
    blurb: "Weather for a page: dawn, mist, sunlight through leaves. As slow as the real thing.",
  },
  {
    slug: "data-grid",
    name: "Data grid",
    blurb:
      "A spreadsheet's hands on your own data. Select, type, paste, fill and undo, and each save shows where it happens.",
  },
  {
    slug: "editor",
    name: "Rich text editor",
    blurb:
      "Writes clean text you can keep. What's pasted from Word or a web page comes out as the few things you allow.",
  },
  {
    slug: "filters",
    name: "Filters",
    blurb: "A filter reads as a sentence: Room is Loft or Garden. Press any word of it to change it.",
  },
  {
    slug: "notifications",
    name: "Notification centre",
    blurb: "New things wait for you. What you're reading never moves, and what's dealt with leaves by a flick.",
  },
  {
    slug: "tag-field",
    name: "Tag field",
    blurb: "Tags in the line of your typing. The caret walks through them, and a pasted list is sorted out for you.",
  },
  {
    slug: "mention-field",
    name: "Mention field",
    blurb: "Type @ and the list opens where you're typing. A name goes in as one thing, and comes out as one.",
  },
  {
    slug: "phone-field",
    name: "Phone field",
    blurb: "Type or paste a number any way you like. It's written as its country writes it, and the caret stays put.",
  },
  {
    slug: "masked-field",
    name: "Masked field",
    blurb: "The shape of what's wanted, there to be filled in: a sort code, a reference, a date.",
  },
  {
    slug: "rating",
    name: "Rating",
    blurb: "Slide along the stars and they fill beneath your finger. Let go, and it's given.",
  },
  {
    slug: "toggle-group",
    name: "Toggle group",
    blurb: "The mark slides to what you chose. Where several can be on, neighbours join into one.",
  },
  {
    slug: "scroll-area",
    name: "Scroll area",
    blurb: "The browser's own scrolling, with a thin bar when you want one, and edges that show there's more.",
  },
  {
    slug: "button",
    name: "Button",
    blurb:
      "Ten buttons worth pressing: one that rolls, one that lets go a drop, clear glass, a like that sheds petals and more.",
  },
  {
    slug: "liquid",
    name: "Liquid",
    blurb: "A hero you can put your hand in. Its big words smear under the pointer, then flow back.",
  },
  {
    slug: "dialog",
    name: "Dialog",
    blurb: "It opens out of the button you pressed, and folds back into it. Also a drawer you can pull closed.",
  },
  {
    slug: "input",
    name: "Input",
    blurb: "Fields that answer you: the label steps aside, a mistake is a nudge, and a code can be pasted whole.",
  },
  {
    slug: "select",
    name: "Select",
    blurb: "The row you chose opens exactly where it was, so nothing moves under your eyes. Press, slide, let go.",
  },
  {
    slug: "theme-switch",
    name: "Theme switch",
    blurb: "Night spreads from the button you pressed, and goes back into it in the morning.",
  },
  {
    slug: "skeleton",
    name: "Skeleton",
    blurb: "Your own component, waiting as quiet bars. Each one becomes the thing it stood for.",
  },
  {
    slug: "selection",
    name: "Selection",
    blurb: "Pick several, and they gather in a pile on a toolbar with everything you can do to them.",
  },
  {
    slug: "toast",
    name: "Toast",
    blurb: "Messages that stack, spread out to be read, and turn from saving into saved. Throw one off the side.",
  },
  {
    slug: "command-menu",
    name: "Command menu",
    blurb: "Everything your site can do, a few letters away. Ctrl K, type, Enter.",
  },
  {
    slug: "scene",
    name: "Scene",
    blurb: "Your site on a laptop in a quiet room. The screen wakes, and its light falls on the keys.",
  },
  {
    slug: "compare",
    name: "Compare",
    blurb: "Before and after under one edge. Drag it, throw it, or point at the side you want to see.",
  },
  {
    slug: "panels",
    name: "Panels",
    blurb: "Tall photos side by side, one open. Point at another and it opens like a window onto its picture.",
  },
  {
    slug: "carousel",
    name: "Carousel",
    blurb: "Pictures on a rail with real weight. Throw it and it settles softly on the nearest one.",
  },
  {
    slug: "progress",
    name: "Progress",
    blurb: "How far along it is, said honestly: a bar that never jumps, and steps that hand over to each other.",
  },
  {
    slug: "swipe-row",
    name: "Swipe row",
    blurb: "Pull a row aside to find what you can do with it. Pull it all the way and it's done.",
  },
  {
    slug: "navbar",
    name: "Navbar",
    blurb: "A site's header: panels that glide and reshape from link to link, and a proper menu on a phone.",
  },
  {
    slug: "accordion",
    name: "Accordion",
    blurb: "Questions that open to their answers, smoothly, and can be found with the browser's own search.",
  },
  {
    slug: "lightbox",
    name: "Lightbox",
    blurb:
      "Press a photo and it grows from where it lies. Swipe to the next, pinch to look closer, pull it away to close.",
  },
  {
    slug: "tooltip",
    name: "Tooltip",
    blurb: "A word of help beside what you point at, and a preview card for links.",
  },
  {
    slug: "date-picker",
    name: "Date picker",
    blurb: "A day, or a first and a last, picked from a calendar or typed in.",
  },
  {
    slug: "menu",
    name: "Menu",
    blurb: "A menu from a button or a right click, with submenus that forgive a hand in a hurry.",
  },
  {
    slug: "table",
    name: "Table",
    blurb: "Rows that glide to their places when you sort them, and become cards on a phone.",
  },
  {
    slug: "chart",
    name: "Chart",
    blurb: "Line, area and bar charts you can run a finger along.",
  },
  {
    slug: "upload",
    name: "Upload",
    blurb: "Drop files in. Each lands as a tile and fills as it goes up.",
  },
  {
    slug: "chat",
    name: "Chat",
    blurb: "A conversation that writes itself in smoothly, and a box to answer from.",
  },
  {
    slug: "slider",
    name: "Slider",
    blurb: "One value, or a range with its histogram behind it, in a thumb you want to drag.",
  },
  {
    slug: "choice",
    name: "Switch and Checkbox",
    blurb: "Switches, checkboxes and radio cards that feel like things you can press.",
  },
  {
    slug: "dock",
    name: "Dock",
    blurb: "A row of icons that swell towards the mouse, each pushing the next aside.",
  },
  {
    slug: "marquee",
    name: "Marquee",
    blurb: "An endless strip of logos or words. Grab it, throw it, and it leans into the speed.",
  },
  {
    slug: "stack",
    name: "Stack",
    blurb: "Cards that pile up as you scroll, each settling onto the last.",
  },
  {
    slug: "page-transition",
    name: "Page transition",
    blurb: "Seven ways to move between pages. Put it round your site once; your links stay as they are.",
  },
  {
    slug: "tabs",
    name: "Tabs",
    blurb: "The mark stretches as it travels, and what it opens arrives from the side you went to.",
  },
  {
    slug: "video",
    name: "Video",
    blurb: "The picture is the player: it grows into the middle of the screen, playing, and goes home when it's over.",
  },
  {
    slug: "code",
    name: "Code",
    blurb: "Code that shows what changed: the lines that stayed glide to their new places. Files, focus, diffs, copy.",
  },
  {
    slug: "combobox",
    name: "Combobox",
    blurb:
      "Type to find it, pick one or several. What you pick lifts out of the list and settles in the field as a tag.",
  },
  {
    slug: "timeline",
    name: "Timeline",
    blurb: "Years of work, or a changelog. The line is inked as you read, and the year beside it rolls over.",
  },
  {
    slug: "booking",
    name: "Booking",
    blurb: "A day, then a time. The month folds to your week, and the free times open under it.",
  },
  {
    slug: "crop",
    name: "Crop",
    blurb:
      "Fit a photo into its frame. It has weight, springs back at its edges, and shrinks into its place when you're done.",
  },
  {
    slug: "fields",
    name: "Fields",
    blurb: "A text area as tall as its words, and a number you can drag like a dial.",
  },
  {
    slug: "form",
    name: "Form",
    blurb: "Mistakes are taken to their fields, and you can see it being sent. Long forms go in steps.",
  },
  {
    slug: "headline",
    name: "Headline",
    blurb: "Big words that arrive line by line, each from behind its own edge. Real text, at any width.",
  },
  {
    slug: "peek",
    name: "Peek",
    blurb: "A list of work. Point at a line and its picture comes to your hand, sliding from one to the next.",
  },
  {
    slug: "gallery",
    name: "Gallery",
    blurb: "A wall of photos in their own shapes. Choose a kind, and it rearranges itself.",
  },
  {
    slug: "board",
    name: "Board",
    blurb: "Cards in columns. You carry one, and the board makes room.",
  },
  {
    slug: "tour",
    name: "Tour",
    blurb: "One light moves through your app, from thing to thing, with a word about each.",
  },
  {
    slug: "signature",
    name: "Signature",
    blurb: "A place to sign, with ink that thins when the hand is quick. It gives you a clean SVG.",
  },
  {
    slug: "sidebar",
    name: "Sidebar",
    blurb: "The menu at the side of an app. It folds to its icons, and not one of them moves.",
  },
  {
    slug: "approach",
    name: "Approach",
    blurb: "Scroll into a picture: it grows until it fills the window, and your words appear on it.",
  },
  {
    slug: "sideways",
    name: "Sideways",
    blurb: "A stretch of the page that travels sideways as you scroll down.",
  },
  {
    slug: "activity",
    name: "Activity",
    blurb: "A year of days in small squares. The year comes in like a tide, and any day answers.",
  },
  {
    slug: "tree",
    name: "Tree",
    blurb: "Files and folders that open in place. Walk it with the arrows, or drag a file to where it belongs.",
  },
  {
    slug: "embed",
    name: "Embed",
    blurb: "A YouTube or Vimeo film that loads nothing until you press play, then grows from its picture.",
  },
  {
    slug: "counter",
    name: "Counter",
    blurb: "Digits that roll like wheels, up as a number grows and down as it shrinks. Any currency, any language.",
  },
  {
    slug: "bento",
    name: "Bento",
    blurb:
      "Cards of different sizes under one light that follows the mouse. Press one and it opens to fill the screen.",
  },
  {
    slug: "sortable",
    name: "Sortable",
    blurb: "A list to put in order by hand or by key. Rows step aside, glide when sorted, and come back when you undo.",
  },
  {
    slug: "rose",
    name: "Rose",
    blurb: "A rose drawn from one equation, in small squares. Drag to turn it, click to let it wither.",
  },
  {
    slug: "pond",
    name: "Pond",
    blurb: "A photo under still water. Your pointer leaves ripples; a click drops a stone.",
  },
  { slug: "dust", name: "Dust", blurb: "A picture made of small squares. Move over it and they blow aside like dust." },
  {
    slug: "develop",
    name: "Develop",
    blurb: "Instant photos on a table that develop as you reach them. Pick one up and toss it.",
  },
  {
    slug: "letter",
    name: "Letter",
    blurb: "Your words in a letter folded in three and sealed with wax. It opens as you reach it.",
  },
  {
    slug: "holo-card",
    name: "Holo card",
    blurb: "Holographic trading cards with your content on them, alone or as a hand you can hold up.",
  },
  {
    slug: "sundial",
    name: "Sundial",
    blurb: "The real sun's shadow for any place on Earth, right now. Scrub through the day.",
  },
  {
    slug: "reading-line",
    name: "Reading line",
    blurb: "Where you are in a long read: a glowing pixel rides a line past each section.",
  },
  { slug: "lit-text", name: "Lit text", blurb: "Text that lights up word by word as you scroll past it." },
  {
    slug: "anatomy",
    name: "Anatomy",
    blurb: "Wrap any element and its real measurements are drawn over it: size, padding and gaps.",
  },
];

/** What nearly every app needs, in the order someone would try them. */
const everyday: readonly Slug[] = [
  "button",
  "form",
  "input",
  "select",
  "combobox",
  "fields",
  "choice",
  "date-picker",
  "dialog",
  "toast",
  "menu",
  "tooltip",
  "popover",
  "alert",
  "badge",
  "avatar",
  "pagination",
  "breadcrumbs",
  "words",
  "edge",
  "links",
  "frames",
  "terminal",
  "trace",
  "sources",
  "questions",
  "time-picker",
  "confirm",
  "copy",
  "empty",
  "loader",
  "stat",
  "qr",
  "globe",
  "backdrop",
  "data-grid",
  "editor",
  "filters",
  "notifications",
  "tag-field",
  "mention-field",
  "phone-field",
  "masked-field",
  "rating",
  "toggle-group",
  "scroll-area",
  "tabs",
  "table",
  "slider",
  "upload",
];

/** Something to look at first, and to use once. */
const showpieces: readonly Slug[] = [
  "liquid",
  "scene",
  "rose",
  "pond",
  "dust",
  "develop",
  "letter",
  "holo-card",
  "sundial",
  "reading-line",
  "lit-text",
  "anatomy",
  "signature",
];

const those = (slugs: readonly Slug[]) => slugs.flatMap((slug) => pieces.filter((piece) => piece.slug === slug));

/** Every piece once, the everyday ones first. */
export const shelves = [
  { name: "Every day", pieces: those(everyday) },
  {
    name: "Pages and apps",
    pieces: pieces.filter(({ slug }) => !everyday.includes(slug) && !showpieces.includes(slug)),
  },
  { name: "Showpieces", pieces: those(showpieces) },
];
