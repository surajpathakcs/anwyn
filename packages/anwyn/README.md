# Anwyn

React components for real products. Over 100 of them, from a button to a data table to AI chat. Each is its own import, so you only ship what you use.

Docs and live demos: **[anwyn.surajpathak.com](https://anwyn.surajpathak.com)**

```sh
npm i anwyn
```

Anwyn needs React 19 or later.

Each component has its own small stylesheet, so you only ship what you use. If you use many, import them all at once, in one place:

```tsx
import "anwyn/styles.css";
```

## Make it yours

Tailwind classes work on the outside of every component, with no `!` needed:

```tsx
<Button className="rounded-full bg-red-600 px-8 text-white">Delete</Button>
<Select className="hidden md:inline-flex" />
```

So does any CSS of your own. The parts inside a component, such as the rows of a list, take their colours and sizes from CSS variables named `--anwyn-<component>-*`; each component's page lists them. Three exceptions on the outside: the Liquid and Pour buttons take their colour from `--anwyn-button-color`, the Slide button its height from `--anwyn-button-height`, and the theme switch its size from its font size.

**Your brand, everywhere.** Set any of these, and every component follows. The first three are enough for most sites:

```css
:root {
  --anwyn-brand: #0a7d5a; /* what is chosen, filled or pressed */
  --anwyn-brand-ink: #ffffff; /* the words on it */
  --anwyn-radius: 10px;

  --anwyn-size: 0.875rem; /* the text; everything grows and shrinks with it */
  --anwyn-color: #0d1b2a; /* words */
  --anwyn-quiet: #4c5b6b; /* words that matter less */
  --anwyn-paper: #ffffff; /* dialogs, lists and cards */
  --anwyn-ground: #ffffff; /* the inside of a field */
  --anwyn-bed: #e2e9f0; /* a soft filling, as under a chosen row */
  --anwyn-edge: #c3ced9; /* lines and outlines */
  --anwyn-error: #b42318;
  --anwyn-success: #067647;
}
```

A colour you set is used in the light and in the dark, so set it again where your site is dark: `.dark { --anwyn-color: #e4ecf4; … }`. One component can still differ: `--anwyn-select-paper` wins over `--anwyn-paper`. The pieces that are pictures, such as Letter and Sundial, keep colours of their own.

With a shadcn theme, point them at it once. They follow it in the light and in the dark, as long as your `<html>` says which with a `light` or `dark` class:

```css
:root {
  --anwyn-brand: var(--primary);
  --anwyn-brand-ink: var(--primary-foreground);
  --anwyn-radius: var(--radius);
  --anwyn-color: var(--foreground);
  --anwyn-quiet: var(--muted-foreground);
  --anwyn-paper: var(--popover);
  --anwyn-ground: var(--background);
  --anwyn-bed: var(--muted);
  --anwyn-edge: var(--border);
}
```

**Not using Tailwind?** Put your page's reset in a layer, or it will also reset the components' padding and link colours:

```css
@layer base {
  * {
    margin: 0;
    padding: 0;
  }
}
```

**Right to left?** Set the language as well as the direction, as in `<html lang="ar" dir="rtl">`. Next.js builds the styles to go by the language, so with `dir` alone some components won't turn round. Vite and others that build with Lightning CSS may do the same.

## Components

### Button

Eleven buttons with one body: an edge that catches the light, a press you can feel, and motion you can interrupt. `Button`, `RollButton`, `LiquidButton`, `PourButton`, `MagneticButton`, `GlassButton`, `HoldButton`, `SlideButton`, `MorphButton`, `LikeButton` and `ExpandButton`.

```tsx
import { Button, HoldButton, RollButton } from "anwyn/button";
import "anwyn/button.css";

<RollButton href="/contact">Start a project</RollButton>
<Button onClick={() => saveProfile()}>Save changes</Button>
<HoldButton onConfirm={() => deleteProject()}>Delete project</HoldButton>
```

Return a promise from `onClick` or `onConfirm` and the button shows a ring, then a tick, without changing size.

[Props, styling and accessibility →](https://anwyn.surajpathak.com/button)

### Page transition

Seven ways to move between pages: rise, bend, open, diagonal, sweep, cover and scribble. Put it round your site once and your links stay as they are.

```tsx
"use client";

import { usePathname, useRouter } from "next/navigation";
import { PageTransition } from "anwyn/page-transition";
import "anwyn/page-transition.css";

export function Transitions({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <PageTransition kind="rise" path={usePathname()} navigate={(href) => router.push(href)}>
      {children}
    </PageTransition>
  );
}
```

[All seven, props and browser support →](https://anwyn.surajpathak.com/page-transition)

### Tabs

The mark stretches as it travels, turning each word's ink exactly where it passes. What it opens arrives from the side you went to.

```tsx
import { Tabs } from "anwyn/tabs";
import "anwyn/tabs.css";

<Tabs
  label="Plan"
  tabs={[
    { id: "month", label: "Monthly", content: <Monthly /> },
    { id: "year", label: "Yearly", content: <Yearly /> },
  ]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/tabs)

### Video

The picture is the player: it grows into the middle of the screen, already playing, and goes back to its place when it's over. Chapters, captions, and the frame under the pointer on the timeline. Nothing but the picture loads until someone points at it.

```tsx
import { Video } from "anwyn/video";
import "anwyn/video.css";

<Video src="/film.mp4" poster="/film.jpg" title="A day on the coast" />;
```

[Props, chapters and captions →](https://anwyn.surajpathak.com/video)

### Code

Code that shows what changed: the lines that stayed glide to their new places, and the new ones arrive in the gaps. Several files, lines to focus on, diffs, folding and copy. No highlighter to install.

```tsx
import { Code } from "anwyn/code";
import "anwyn/code.css";

<Code name="send.jsx" code={steps[step]} />;
```

[Props, languages and styling →](https://anwyn.surajpathak.com/code)

### Combobox

A field you type in to find one thing, or several. What you pick lifts out of the list and settles in the field as a tag while the others make room. Capitals and accents don't matter, it can search your server, and it can offer to add what isn't there.

```tsx
import { Combobox, MultiCombobox } from "anwyn/combobox";
import "anwyn/combobox.css";

<MultiCombobox label="What do you need?" name="kit" options={options} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/combobox)

### Timeline

Years of work, or a changelog, down a line that is inked as you read. The year stays beside you and rolls over to the next, and entries open in place.

```tsx
import { Timeline } from "anwyn/timeline";
import "anwyn/timeline.css";

<Timeline label="Work" items={[{ id: "own", year: "2023", title: "Went out on my own" }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/timeline)

### Booking

A day, then a time, then a summary to confirm. The month folds to your week and the free times open under it, in the visitor's own time zone. If a time has just gone, they choose another and keep what they typed.

```tsx
import { Booking } from "anwyn/booking";
import "anwyn/booking.css";

<Booking title="Introductory call" duration={30} slots={slots} onBook={book}>
  <input name="email" type="email" aria-label="E-mail" required />
</Booking>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/booking)

### Crop

Fits a photo into its frame. The photo has weight: throw it and it glides on, pull it past its edge and it springs back. When you're done, it shrinks into the place it was for.

```tsx
import { Crop } from "anwyn/crop";
import "anwyn/crop.css";

<Crop src={file} alt="Your portrait" into={avatar} onDone={(blob) => upload(blob)} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/crop)

### Fields

The two fields a browser does worst. A text area that is always as tall as its words, and a number you can type, step, hold or drag by its label.

```tsx
import { NumberField, TextArea } from "anwyn/fields";
import "anwyn/fields.css";

<NumberField label="Nights" name="nights" defaultValue={3} min={1} max={28} />
<TextArea label="Anything we should know?" name="note" maxLength={300} count />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/fields)

### Form

Takes a mistake to its field, and shows the sending: the button says what is going on and can't send twice. It asks the browser's own rules, so any field works in it, and it can go in steps.

```tsx
import { Form, FormButton } from "anwyn/form";
import "anwyn/form.css";

<Form onSubmit={send} sent={<p>Thank you.</p>}>
  <Input label="Email" name="email" type="email" required />
  <FormButton>Send</FormButton>
</Form>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/form)

### Headline

Big words that arrive, line by line, from behind their own edge. Before and after, it is ordinary text that wraps anew at any width.

```tsx
import { Headline } from "anwyn/headline";
import "anwyn/headline.css";

<Headline as="h1">
  A small house on Skye, where the <em>kettle</em> is always on.
</Headline>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/headline)

### Peek

A list of work. Point at a line and its picture comes to your hand; go down the list and the pictures slide by. On a phone each line has a small picture instead.

```tsx
import { Peek } from "anwyn/peek";
import "anwyn/peek.css";

<Peek label="Work" items={[{ id: "ridge", title: "Cloud on the ridge", href: "/ridge", image }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/peek)

### Gallery

A wall of photos in their own shapes, with nothing cropped away. Choose a kind and the ones that stay glide to their new places.

```tsx
import { Gallery } from "anwyn/gallery";
import "anwyn/gallery.css";

<Gallery photos={photos} layout="rows" onSelect={(photo) => open(photo)} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/gallery)

### Board

Cards in columns. Carry one by mouse, finger or keys, and the board makes room for it.

```tsx
import { Board } from "anwyn/board";
import "anwyn/board.css";

<Board label="Jobs" columns={columns} onColumnsChange={setColumns} keyOf={(job) => job.id} nameOf={(job) => job.title}>
  {(job) => job.title}
</Board>;
```

Give it `onWrite(text, column)` and Add opens a card to write on. Give it `onOpen(card)` and a press or Enter opens one. Where cards are kept is yours.

[Props, styling and accessibility →](https://anwyn.surajpathak.com/board)

### Tour

Shows someone round your app, a step at a time. One light moves through the page and takes the shape of each thing, with a card beside it.

```tsx
import { Tour } from "anwyn/tour";
import "anwyn/tour.css";

<Tour
  open={open}
  onOpenChange={setOpen}
  steps={[{ target: "#search", title: "Find anyone", children: "Type a name." }]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/tour)

### Signature

A place to sign. The line is thin when the hand is quick and swells when it's slow, and it's kept as a small, clean SVG. A name can be typed instead.

```tsx
import { Signature } from "anwyn/signature";
import "anwyn/signature.css";

<Signature label="Sign here" name="signature" required />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/signature)

### Sidebar

The menu at the side of an app. It folds to its icons without the icons moving, and in a small window it's a drawer you can pull closed.

```tsx
import { Sidebar } from "anwyn/sidebar";
import "anwyn/sidebar.css";

<Sidebar brand="Ashgrove" groups={[{ items: [{ id: "today", label: "Today", href: "/", icon, current: true }] }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/sidebar)

### Approach

A photo that comes towards you. It grows as the page scrolls until it fills the window, then your words appear on it.

```tsx
import { Approach } from "anwyn/approach";
import "anwyn/approach.css";

<Approach title="The glen comes to you" media={<img src="/glen.jpg" alt="A road under green cliffs" />}>
  <p>Stay where the road runs out.</p>
</Approach>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/approach)

### Sideways

A stretch of the page that travels sideways as you scroll down. On a phone it's an ordinary row to swipe.

```tsx
import { Sideways } from "anwyn/sideways";
import "anwyn/sideways.css";

<Sideways label="A year on the hill" heading={<h2>A year on the hill</h2>}>
  <article>January</article>
  <article>March</article>
</Sideways>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/sideways)

### Activity

A year of days in small squares: commits, runs, words written. The year comes in like a tide, and any day answers when you touch it.

```tsx
import { Activity } from "anwyn/activity";
import "anwyn/activity.css";

<Activity label="Walks in 2026" days={[{ date: "2026-03-04", count: 3 }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/activity)

### Tree

Files and folders. A folder opens like a drawer, and with `onMove` anything can be dragged, or moved with Ctrl and the arrows.

```tsx
import { Tree } from "anwyn/tree";
import "anwyn/tree.css";

<Tree label="Files" items={files} onSelect={(file) => show(file.id)} onMove={setFiles} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/tree)

### Popover

Anything you like beside the button that opened it. It grows from the button's edge, and goes back into it.

```tsx
import { Popover } from "anwyn/popover";
import "anwyn/popover.css";

<Popover label="Rates" content={(close) => <Rates onDone={close} />}>
  <button>Rates</button>
</Popover>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/popover)

### Color picker

The colour under your finger, with its name, its swatches, and whether words can be read on it.

```tsx
import { ColorPicker, ColorField } from "anwyn/color-picker";
import "anwyn/color-picker.css";

<ColorPicker label="Colour of the door" against="#fbfaf6" onValueChange={setColour} />
<ColorField label="The sign" name="sign" defaultValue="#48596a" />
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/color-picker)

### Avatar

There is always someone there: initials first, then the photo. A row of them spreads to show each face.

```tsx
import { Avatar, AvatarGroup } from "anwyn/avatar";
import "anwyn/avatar.css";

<AvatarGroup label="Who works here" max={4} onMore={showEveryone}>
  {staff.map((person) => (
    <Avatar key={person.id} name={person.name} src={person.photo} status="online" />
  ))}
</AvatarGroup>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/avatar)

### Badge

A small word of status. When it changes, its words roll and its width follows.

```tsx
import { Badge } from "anwyn/badge";
import "anwyn/badge.css";

<h2>
  The Heather room{" "}
  <Badge tone="good" dot>
    Confirmed
  </Badge>
</h2>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/badge)

### Alert

A message that stays in the page, or across the top of it. It makes room for itself, and gives it back.

```tsx
import { Alert } from "anwyn/alert";
import "anwyn/alert.css";

<Alert tone="warn" title="No ferry on Thursday afternoon" open={storm} onOpenChange={setStorm}>
  A gale is forecast from noon.
</Alert>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/alert)

### Breadcrumbs

The way back up, always on one line. When there's no room, the middle folds into a menu.

```tsx
import { Breadcrumbs } from "anwyn/breadcrumbs";
import "anwyn/breadcrumbs.css";

<Breadcrumbs
  items={[{ label: "Ashgrove", href: "/" }, { label: "Guests", href: "/guests" }, { label: "Morag Sinclair" }]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/breadcrumbs)

### Pagination

Pages of a long list. The row never changes width, so Next stays under your finger.

```tsx
import { Pagination } from "anwyn/pagination";
import "anwyn/pagination.css";

<Pagination label="Guests" pages={40} onPageChange={(page) => load(page)} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/pagination)

### Resizable

Panes with an edge you can pull. It holds a little at the sizes that matter, and folds away with a clear pull.

```tsx
import { Resizable, ResizablePanel } from "anwyn/resizable";
import "anwyn/resizable.css";

<Resizable remember="letters">
  <ResizablePanel label="Folders" defaultSize={25} min="8rem" collapsible>
    <Folders />
  </ResizablePanel>
  <ResizablePanel label="Letters">
    <Letters />
  </ResizablePanel>
</Resizable>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/resizable)

### Event calendar

A week, a day or a month of events you can pick up, stretch, and draw on empty space.

```tsx
import { EventCalendar } from "anwyn/event-calendar";
import "anwyn/event-calendar.css";

<EventCalendar
  label="The guest house"
  events={[{ id: "1", title: "Boiler visit", start: "2026-12-23T10:30", end: "2026-12-23T12:00", tone: "rust" }]}
  onMove={(event, change) => save(event.id, change)} // a promise: rejected, the event glides back
  onCreate={(span) => add(span)}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/event-calendar)

### Words

A word that changes as print, weather or a hand would change it. On a station board, in ink, as sand, typed, marked, or on the wheels of a lock.

```tsx
import { Words } from "anwyn/words";
import "anwyn/words.css";

<h1>
  A room for <Words>{["writers", "walkers", "two", "the dog"]}</Words>
</h1>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/words)

### Edge

Light that runs along an edge as it would on metal or glass, and means something. For the card that's being worked on, or the field an assistant is filling in.

```tsx
import { Edge } from "anwyn/edge";
import "anwyn/edge.css";

<Edge when="busy">
  <article aria-busy={working}>...</article>
</Edge>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/edge)

### Links

Threads between things on the page. They follow what they're tied to in the same frame, and sway when it moves. Light runs along them, and one that fails comes apart.

```tsx
import { Links, Node } from "anwyn/links";
import "anwyn/links.css";

<Links links={[{ from: "site", to: "house", flow: true }]}>
  <Node id="site">The website</Node>
  <Node id="house" pull>
    The guest house
  </Node>
</Links>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/links)

### Frames

Your page in a real phone, tablet or browser, sharp at any size and alive in it. Metal and glass are drawn in CSS, so there's nothing to fetch, and at an angle it's a solid thing.

```tsx
import { Browser, Phone } from "anwyn/frames";
import "anwyn/frames.css";

<Phone tilt="left" color="sand" scroll>
  <HomePage />
</Phone>;
<Browser address="theguesthouse.example" src="/home.png" label="The home page" />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/frames)

### Terminal

A command that types itself on paper or slate, there to be copied. All its text is in the page from the start, at its full height.

```tsx
import { Terminal } from "anwyn/terminal";
import "anwyn/terminal.css";

<Terminal steps={[{ run: "npm create guest-house" }, { ask: "How many rooms?", answer: "4" }, { out: "Open." }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/terminal)

### Trace

What an assistant is doing, in one calm line that opens into the whole story. It asks before it acts.

```tsx
import { Trace } from "anwyn/trace";
import "anwyn/trace.css";

<Trace
  busy={answering}
  steps={[
    { id: "1", title: "Reading the ferry times", state: "done", from, to, output: "Uig, 21:40" },
    { id: "2", title: "Book the Byre", state: "asking", input: { nights: 2 } },
  ]}
  onDecide={(id, allow) => answer(id, allow)} // a promise: rejected, the buttons come back
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/trace)

### Sources

A small number in the text, and what it stands on, right there.

```tsx
import { Cite, SourceList, Sources } from "anwyn/sources";
import "anwyn/sources.css";

<Sources
  items={[
    { id: "calmac", title: "Winter timetable", href: "https://example.com/ferries", text: "Last sailing 21:40." },
  ]}
>
  <p>
    The last boat is in at 21:40.
    <Cite id="calmac" />
  </p>
  <SourceList />
</Sources>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/sources)

### Questions

One question at a time, answered by a press or a number key. Go back without losing any.

```tsx
import { Questions } from "anwyn/questions";
import "anwyn/questions.css";

<Questions
  items={[
    {
      id: "room",
      title: "Which room?",
      options: [
        { value: "byre", label: "The Byre" },
        { value: "loft", label: "The Loft" },
      ],
    },
    {
      id: "extras",
      title: "Anything else?",
      multiple: true,
      other: true,
      optional: true,
      options: [{ value: "soup", label: "Soup on arrival" }],
    },
  ]}
  onDone={(answers) => send(answers)} // a promise: rejected, everything stays
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/questions)

### Time picker

A time of day: typed any way (`2.30pm`, `1430`, `noon`), picked from a list, or on a phone turned on two wheels. The value is `"14:30"`, and it works in a form like any field.

```tsx
import { TimePicker } from "anwyn/time-picker";
import "anwyn/time-picker.css";

<TimePicker label="Supper at" name="supper" min="18:00" max="21:00" step={15} required />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/time-picker)

### Confirm

Ask before something that can't be undone, in one line. Put `<Confirmer />` in the page once. It can wait for your request, says why if it fails, and can ask for a word to be typed first.

```tsx
import { confirm, Confirmer } from "anwyn/confirm";
import "anwyn/confirm.css";

if (await confirm({ title: "Delete the loft?", action: "Delete", danger: true })) remove();
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/confirm)

### Copy button

A button that copies, and shows that it has: two sheets become a tick, without changing width. The value can be fetched on press. When the browser won't copy, the text is laid out already selected.

```tsx
import { Copy } from "anwyn/copy";
import "anwyn/copy.css";

<Copy value="https://house.example/loft" showValue />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/copy)

### Empty state

An empty place that shows what will be there.

```tsx
import { Empty } from "anwyn/empty";
import "anwyn/empty.css";

<Empty picture="photos" title="No photographs yet" text="The garden in June is a good start." />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/empty)

### Loader

Waiting that knows how long it has been, and says so.

```tsx
import { Loader } from "anwyn/loader";
import "anwyn/loader.css";

<Loader label="Finding rooms" late={[{ after: 5000, text: "Still looking…" }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/loader)

### Stat

A figure with its story: what it was, which way it went, and whether that's good.

```tsx
import { Stat, StatGroup } from "anwyn/stat";
import "anwyn/stat.css";

<StatGroup>
  <Stat label="Taken in April" value={8960} was={7640} format={{ style: "currency", currency: "EUR" }} />
  <Stat label="Cancellations" value={3} was={5} better="down" />
</StatGroup>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/stat)

### QR code

A code that can be read, whatever you do to its looks.

```tsx
import { QR } from "anwyn/qr";
import "anwyn/qr.css";

<QR value="https://example.com/rooms/heather" shape="round" label="The Heather room, online" />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/qr)

### Globe

The world as it looks from space, in the light it has right now. Turn it with a finger, and press a place to bring it round.

```tsx
import { Globe } from "anwyn/globe";
import "anwyn/globe.css";

const places = [
  { id: "house", at: [57.28, -6.18], label: "The guest house", content: "Four rooms on Skye" },
  { id: "oslo", at: [59.91, 10.75], label: "Oslo", content: "44 guests this year" },
];

<Globe label="Where our guests come from" places={places} routes={[{ from: "oslo", to: "house" }]} turn />;
```

Where it's night on the globe, it's night there. It's made of NASA's satellite photographs (credit in `THIRD-PARTY.txt`): about 360 kB, in the package, fetched when a globe comes near the view. The places are also a list of buttons under it, and the routes are read out in words.

[Props, styling and accessibility →](https://anwyn.surajpathak.com/globe)

### Backdrop

Weather for a page: dawn, mist, sunlight through leaves. As slow as the real thing.

```tsx
import { Backdrop } from "anwyn/backdrop";
import "anwyn/backdrop.css";

<Backdrop kind="leaves" className="grid min-h-96 place-items-center">
  <h1>Stay a little longer</h1>
</Backdrop>;
```

The kinds are `dawn`, `mist`, `leaves`, `water`, `paper` and `stars`. Behind your text the drawing holds itself to at least 4.5 to 1, as long as all of it is dark or all of it is light.

[Props, styling and accessibility →](https://anwyn.surajpathak.com/backdrop)

### Data grid

A spreadsheet's hands on your own data. Select, type, paste, fill and undo, and each save shows where it happens.

```tsx
import { DataGrid } from "anwyn/data-grid";
import "anwyn/data-grid.css";

<DataGrid
  label="Rates"
  columns={[
    { id: "name", header: "Room" },
    { id: "may", header: "May", kind: "number" },
    { id: "open", header: "To let", kind: "check" },
  ]}
  rows={rooms}
  keyOf={(room) => room.id}
  onChange={async (changes) => {
    await save(changes); // rejected, the cells go back and say why
    setRooms((now) => withChanges(now, changes)); // your rows are what's shown once it's saved
  }}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/data-grid)

### Spreadsheet import

An Excel or CSV file, or cells pasted from one, become clean rows. People match the columns and correct what's wrong before anything is sent. `.xlsx` files are read in the browser, with nothing to add.

```tsx
import { SheetImport } from "anwyn/sheet-import";
import "anwyn/sheet-import.css";

<SheetImport
  label="Import guests"
  columns={[
    { id: "name", name: "Name", required: true },
    { id: "email", name: "Email", kind: "email", required: true, unique: true },
    { id: "arrives", name: "Arrives", kind: "date" },
  ]}
  onImport={(rows) => saveGuests(rows)}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/sheet-import)

### Flow diagram

Steps joined by lines: a workflow, an agent's run, an approval. It lays itself out, so you never work out a coordinate. People can move steps, join them and take them away, by hand or by keyboard.

```tsx
import { Flow } from "anwyn/flow";
import "anwyn/flow.css";

<Flow
  label="Refund request"
  steps={[
    { id: "ask", title: "Request comes in", status: "done" },
    { id: "check", title: "Check the order", status: "running" },
    { id: "pay", title: "Pay it back" },
  ]}
  lines={[
    { from: "ask", to: "check" },
    { from: "check", to: "pay", label: "Under £100" },
  ]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/flow)

### Rich text editor

Writes clean text you can keep. What's pasted from Word or a web page comes out as the few things you allow.

```tsx
import { Editor } from "anwyn/editor";
import "anwyn/editor.css";

<Editor label="Letter to our guests" name="letter" placeholder="Dear guest" onValueChange={setLetter} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/editor)

### Data table

Search, filters, order, pages and columns that can be put away, in one component. It stays quick with a hundred thousand rows, and on a phone each row is a card.

```tsx
import { DataTable } from "anwyn/data-table";
import "anwyn/data-table.css";

<DataTable
  caption="Bookings"
  rows={bookings}
  keyOf={(booking) => booking.id}
  columns={[
    { id: "guest", header: "Guest" },
    { id: "room", header: "Room", filter: "choice" },
    { id: "total", header: "Total", filter: "number", align: "end" },
  ]}
  search
  pageSize={25}
/>;
```

For buttons in every row, add a column with `headerHidden`:

```tsx
{
  id: "delete",
  header: "Delete",
  headerHidden: true,
  hideable: false,
  width: 110,
  cell: (booking) => <Button variant="plain" onClick={() => remove(booking)}>Delete</Button>,
}
```

With the rows on your server, give it `load` in place of `rows`.

[Props, styling and accessibility →](https://anwyn.surajpathak.com/data-table)

### Filters

A filter reads as a sentence: Room is Loft or Garden. Press any word of it to change it.

```tsx
import { Filters, matches } from "anwyn/filters";
import "anwyn/filters.css";

<Filters
  search
  fields={[
    { id: "room", label: "Room", kind: "choice", options: rooms },
    { id: "arrives", label: "Arrives", kind: "date" },
    { id: "price", label: "Price", kind: "number", unit: "£" },
  ]}
  value={filters}
  onValueChange={setFilters}
/>;
const found = bookings.filter((booking) => matches(booking, filters));
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/filters)

### Notification centre

New things wait for you. What you're reading never moves, and what's dealt with leaves by a flick.

```tsx
import { Bell, Notifications } from "anwyn/notifications";
import "anwyn/notifications.css";

<Notifications items={notices} filter onRead={markRead} onRemove={remove} />;
<Bell count={unread} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/notifications)

### Tag field

Tags in the line of your typing. The caret walks through them, and a pasted list is sorted out for you.

```tsx
import { TagField } from "anwyn/tag-field";
import "anwyn/tag-field.css";

<TagField
  label="Who gets it"
  name="to"
  check={(tag) => (tag.includes("@") ? tag.toLowerCase() : { error: `${tag} isn't an address.` })}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/tag-field)

### Mention field

Type @ and the list opens where you're typing. A name goes in as one thing, and comes out as one.

```tsx
import { MentionField } from "anwyn/mention-field";
import "anwyn/mention-field.css";

const people = [{ id: "hana", name: "Hana Sato", detail: "Room 3" }];

<MentionField label="Note to the kitchen" name="note" triggers={{ "@": people }} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/mention-field)

### Phone field

Type or paste a number any way you like. It's written as its country writes it, and the caret stays put.

```tsx
import { PhoneField } from "anwyn/phone-field";
import "anwyn/phone-field.css";

<PhoneField label="Your phone number" name="phone" country="GB" favorites={["GB", "IE"]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/phone-field)

### Masked field

The shape of what's wanted, there to be filled in: a sort code, a reference, a date.

```tsx
import { MaskedField } from "anwyn/masked-field";
import "anwyn/masked-field.css";

<MaskedField label="Sort code" name="sort" mask="99-99-99" hint="Six digits" />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/masked-field)

### Rating

Slide along the stars and they fill beneath your finger. Let go, and it's given.

```tsx
import { Rating } from "anwyn/rating";
import "anwyn/rating.css";

<Rating label="How was your stay?" name="stay" words={["Poor", "Fair", "Good", "Lovely", "Wonderful"]} />;
<Rating readOnly label="Harbour House" value={4.3} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/rating)

### Toggle group

The mark slides to what you chose. Where several can be on, neighbours join into one.

```tsx
import { Toggle, ToggleGroup } from "anwyn/toggle-group";
import "anwyn/toggle-group.css";

<ToggleGroup
  label="Show"
  defaultValue="week"
  options={[
    { value: "day", label: "Day" },
    { value: "week", label: "Week" },
  ]}
/>;
<ToggleGroup multiple label="Style" options={styles} value={on} onValueChange={setOn} />;
<Toggle defaultPressed>Quiet hours</Toggle>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/toggle-group)

### Scroll area

The browser's own scrolling, with a thin bar when you want one, and edges that show there's more.

```tsx
import { ScrollArea } from "anwyn/scroll-area";
import "anwyn/scroll-area.css";

<ScrollArea label="Guests" style={{ maxHeight: 320 }}>
  <GuestList />
</ScrollArea>;
<ScrollArea label="Log" stickToEnd style={{ height: 240 }}>
  {lines}
</ScrollArea>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/scroll-area)

### Embed

A film from YouTube or Vimeo. Until someone presses play, none of their player is on your page.

```tsx
import { Embed } from "anwyn/embed";
import "anwyn/embed.css";

<Embed src="https://youtu.be/eRsGyueVLvQ" title="Sintel" poster="/sintel.jpg" />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/embed)

### Counter

Digits that roll like the wheels of a counter, up as the number grows and down as it shrinks. It writes any currency, unit or language the browser knows.

```tsx
import { Counter } from "anwyn/counter";
import "anwyn/counter.css";

<Counter value={total} format={{ style: "currency", currency: "USD" }} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/counter)

### Liquid

A hero whose big words, colour and picture are liquid: they smear under the pointer and flow back. The words stay real text, and whatever you put on top stays sharp.

```tsx
import { Liquid } from "anwyn/liquid";
import "anwyn/liquid.css";

<Liquid text={"Slow\nwater"} src="/loch.jpg">
  <a href="/stay">Come and stay</a>
</Liquid>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/liquid)

### Dialog

A modal dialog that opens out of the button you pressed and folds back into it. With `side`, it's a drawer you can pull closed. On phones it comes up from the bottom.

```tsx
import { Dialog } from "anwyn/dialog";
import "anwyn/dialog.css";

<button onClick={() => setOpen(true)}>Stay here</button>
<Dialog open={open} onClose={() => setOpen(false)} title="How long will you stay?">
  {/* anything */}
</Dialog>
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/dialog)

### Theme switch

A switch for dark mode. Night spreads over the page from where it stands, and goes back the same way.

```tsx
import { ThemeSwitch } from "anwyn/theme-switch";
import "anwyn/theme-switch.css";

<ThemeSwitch dark={dark} onDarkChange={setDark} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/theme-switch)

### Input

A text field whose label steps out of the way, with hints, errors that unfold, a tick, and a password you can show. `CodeInput` is for the codes you send people.

```tsx
import { CodeInput, Input } from "anwyn/input";
import "anwyn/input.css";

<Input label="Email" type="email" error={error} />
<CodeInput label="Your code" onComplete={check} />
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/input)

### Select

A select that opens with the chosen row exactly over the button. Press, slide and let go, or type the first letters.

```tsx
import { Select } from "anwyn/select";
import "anwyn/select.css";

<Select showLabel label="Room" options={rooms} value={room} onValueChange={setRoom} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/select)

### Skeleton

Wrap your own component. While it waits, its words and pictures are quiet bars in their exact places, so there is no second layout to draw.

```tsx
import { Skeleton } from "anwyn/skeleton";
import "anwyn/skeleton.css";

<Skeleton loading={!guest} label="Loading guest">
  <GuestCard guest={guest ?? example} />
</Skeleton>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/skeleton)

### Selection

Pick several things. Each one leaves a small copy on a pile, on a toolbar with what you can do to them.

```tsx
import { Selection } from "anwyn/selection";
import "anwyn/selection.css";

<Selection label="Photos" items={photos} keyOf={(p) => p.id} nameOf={(p) => p.title} actions={actions}>
  {(photo) => <img src={photo.src} alt="" />}
</Selection>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/selection)

### Scene

Your page on the screen of a laptop, in a quiet room. The screen wakes, and lights what is around it.

```tsx
import { Scene } from "anwyn/scene";
import "anwyn/scene.css";

<Scene
  room={{
    photo: "/desk.jpg",
    size: [1600, 1200],
    // Top left, top right, bottom right, bottom left of the screen in the photo.
    screen: [
      [512, 240],
      [1180, 262],
      [1140, 690],
      [498, 640],
    ],
  }}
  shot="/my-site.webp"
  alt="The home page of my site"
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/scene)

### Compare

Two pictures, or two live interfaces, under one edge you can drag and throw.

```tsx
import { Compare } from "anwyn/compare";
import "anwyn/compare.css";

<Compare
  before={{ src: "/before.jpg", alt: "The byre in 1968" }}
  after={{ src: "/after.jpg", alt: "The byre today" }}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/compare)

### Panels

Tall photos side by side, one open. Point at another and it opens like a window: the photo stays still and only the opening widens. On a phone they lie in rows.

```tsx
import { Panels } from "anwyn/panels";
import "anwyn/panels.css";

<Panels
  label="Rooms"
  items={[
    { id: "ridge", title: "The Ridge", detail: "Two windows, both west.", src: "/ridge.jpg", alt: "Hills at dusk" },
    { id: "burn", title: "The Burn", detail: "You sleep to the water.", src: "/burn.jpg", alt: "A stream in moss" },
  ]}
/>;
```

### Carousel

Pictures, or anything else, on a rail with weight. It is native scrolling underneath, so touch, trackpad and keys all work.

```tsx
import { Carousel } from "anwyn/carousel";
import "anwyn/carousel.css";

<Carousel label="Rooms">
  {rooms.map((room) => (
    <RoomCard key={room.id} room={room} />
  ))}
</Carousel>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/carousel)

### Glass carousel

Photographs on an endless strip that bends at both sides, as if it ran behind the rounded edge of thick glass. Throw it and it settles slowly on one. Without WebGL the strip is flat and does the same.

```tsx
import { GlassCarousel } from "anwyn/glass-carousel";
import "anwyn/glass-carousel.css";

<GlassCarousel
  label="Walks"
  items={[
    { src: "/ridge.jpg", alt: "A road below green cliffs", title: "The ridge", href: "/walks/ridge", ratio: 1.45 },
    { src: "/burn.jpg", alt: "A waterfall between mossy rocks", title: "The burn", href: "/walks/burn" },
    { src: "/stacks.jpg", alt: "Two sea stacks in green water", title: "The stacks", href: "/walks/stacks" },
  ]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/glass-carousel)

### Progress

A bar that never jumps or goes back, and `Steps` for things done in order.

```tsx
import { Progress, Steps } from "anwyn/progress";
import "anwyn/progress.css";

<Progress label="Sending photos" value={sent} />
<Steps steps={steps} current={1} />
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/progress)

### Swipe row

Wrap a row of a list, and pull it aside to find what can be done with it. Pull it all the way to do it.

```tsx
import { SwipeRow } from "anwyn/swipe-row";
import "anwyn/swipe-row.css";

<SwipeRow end={[{ id: "delete", label: "Delete", color: "danger", onSelect: remove }]}>
  <Message message={message} />
</SwipeRow>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/swipe-row)

### Navbar

A site's header, with panels that glide from link to link and a menu for phones.

```tsx
import { Navbar } from "anwyn/navbar";
import "anwyn/navbar.css";

<Navbar
  brand={<a href="/">Taigh Beag</a>}
  items={[
    { id: "rooms", label: "Rooms", panel: <RoomLinks /> },
    { id: "journal", label: "Journal", href: "/journal" },
  ]}
  end={<a href="/book">Book</a>}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/navbar)

### Accordion

Questions that open to their answers.

```tsx
import { Accordion } from "anwyn/accordion";
import "anwyn/accordion.css";

<Accordion items={[{ id: "dogs", title: "Can I bring my dog?", content: "Yes, and there's a towel by the door." }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/accordion)

### Lightbox

Photos that grow from where they lie, to swipe, zoom and pull away.

```tsx
import { Lightbox } from "anwyn/lightbox";
import "anwyn/lightbox.css";

<Lightbox photos={[{ src: "/hills.jpg", alt: "Hills at dawn", width: 1600, height: 1067 }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/lightbox)

### Tooltip

A word of help beside what you point at. `Preview` shows a card for a link.

```tsx
import { Tooltip } from "anwyn/tooltip";
import "anwyn/tooltip.css";

<Tooltip content="Copy link">
  <button aria-label="Copy link">…</button>
</Tooltip>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/tooltip)

### Date picker

A day, or a first and a last, picked or typed.

```tsx
import { DatePicker, DateRangePicker } from "anwyn/date-picker";
import "anwyn/date-picker.css";

<DatePicker label="Arriving" onValueChange={setDay} />
<DateRangePicker label="Your stay" onValueChange={setStay} />
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/date-picker)

### Menu

A menu from a button. `ContextMenu` opens one from a right click or a long press.

```tsx
import { Menu, ContextMenu } from "anwyn/menu";
import "anwyn/menu.css";

<Menu
  label="Photo"
  trigger={<button>Options</button>}
  items={[
    { id: "rename", label: "Rename", onSelect: rename },
    { id: "delete", label: "Delete", danger: true, onSelect: remove },
  ]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/menu)

### Table

A real table that sorts, selects and stays readable on a phone.

```tsx
import { Table } from "anwyn/table";
import "anwyn/table.css";

<Table
  caption="Bookings"
  rows={bookings}
  keyOf={(row) => row.id}
  columns={[
    { id: "guest", header: "Guest", value: (row) => row.guest, sortable: true },
    { id: "nights", header: "Nights", value: (row) => row.nights, align: "end" },
  ]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/table)

### Chart

Line, area and bar charts you can run a finger along.

```tsx
import { Chart } from "anwyn/chart";
import "anwyn/chart.css";

<Chart label="Nights sold" data={rows} x="month" series={[{ id: "now", name: "This year" }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/chart)

### Pie

Parts of a whole, as a ring, a pie or one bar, with every number written beside it. Small parts are put together, and the percents always add up to 100.

```tsx
import { Pie } from "anwyn/pie";
import "anwyn/pie.css";

<Pie
  label="Guests by country"
  data={[
    { id: "uk", name: "UK", value: 214 },
    { id: "de", name: "Germany", value: 96 },
  ]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/pie)

### Upload

Drop files in, and see each one land and fill as it goes up.

```tsx
import { Upload } from "anwyn/upload";
import "anwyn/upload.css";

<Upload label="Your photos" accept="image/*" multiple onUpload={send} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/upload)

### Chat

A conversation that streams in smoothly, and the box to write from.

```tsx
import { Chat, Composer } from "anwyn/chat";
import "anwyn/chat.css";

<Chat label="Ask the house" messages={messages} />
<Composer label="Message" onSend={send} busy={busy} onStop={stop} />
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/chat)

### Markdown

An AI's answer as it should look, also while it is still arriving: headings, lists, tables and coloured code. It never shows raw symbols, and an answer can't slip in a script or load a picture unless you allow it.

```tsx
import { Markdown } from "anwyn/markdown";
import "anwyn/markdown.css";

<Markdown text={answer} streaming={isStreaming} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/markdown)

### Slider

One value, or a range with a histogram behind it.

```tsx
import { Slider, RangeSlider } from "anwyn/slider";
import "anwyn/slider.css";

<Slider label="Warmth" defaultValue={18} min={10} max={25} />
<RangeSlider label="Price" defaultValue={[80, 160]} min={40} max={240} />
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/slider)

### Switch and Checkbox

Switches, checkboxes and radio cards on real inputs.

```tsx
import { Switch, Checkbox, RadioCards } from "anwyn/choice";
import "anwyn/choice.css";

<Switch label="Porch light" defaultChecked />
<Checkbox label="Pack boots" />
<RadioCards label="Breakfast" name="breakfast" options={options} />
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/choice)

### Dock

A row of icons that swell towards the mouse.

```tsx
import { Dock } from "anwyn/dock";
import "anwyn/dock.css";

<Dock label="Main" items={[{ id: "home", label: "Home", icon: <HomeIcon />, href: "/" }]} />;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/dock)

### Marquee

An endless strip that can be grabbed and thrown.

```tsx
import { Marquee } from "anwyn/marquee";
import "anwyn/marquee.css";

<Marquee label="Our partners">
  {logos.map((logo) => (
    <img key={logo.name} src={logo.src} alt={logo.name} />
  ))}
</Marquee>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/marquee)

### Stack

Cards that pile up as you scroll. Pure CSS where the browser can.

```tsx
import { Stack } from "anwyn/stack";
import "anwyn/stack.css";

<Stack>
  {rooms.map((room) => (
    <RoomCard key={room.id} room={room} />
  ))}
</Stack>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/stack)

### Toast

Short messages that stack at the edge of the window, spread out when you point at them and can be swiped away. One message can follow a promise from busy to done.

```tsx
import { toast, Toaster } from "anwyn/toast";
import "anwyn/toast.css";

<Toaster />;

toast("Link copied");
toast.follow(save(), { busy: "Saving", done: "Saved", failed: "Couldn't save" });
```

[Options, styling and accessibility →](https://anwyn.surajpathak.com/toast)

### Command menu

Everything your site can do, a few letters away. It opens with Ctrl K or ⌘ K, finds by words, initials or keywords, and works from the keyboard throughout.

```tsx
import { CommandMenu } from "anwyn/command-menu";
import "anwyn/command-menu.css";

<CommandMenu
  open={open}
  onOpenChange={setOpen}
  commands={[
    { id: "home", label: "Go home", onSelect: () => router.push("/") },
    { id: "dark", label: "Dark mode", keywords: "theme night", onSelect: goDark },
  ]}
/>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/command-menu)

### Bento

A grid of cards of different sizes under one light, which follows the mouse from card to card. Give a card `detail` and it opens to fill the screen.

```tsx
import { Bento, BentoCard } from "anwyn/bento";
import "anwyn/bento.css";

<Bento>
  <BentoCard size="large" title="The fjord" text="From every window" over detail={<Story />}>
    <img src="/fjord.jpg" alt="" />
  </BentoCard>
  <BentoCard title="Four rooms" />
</Bento>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/bento)

### Sortable

A list to put in order by hand, by finger or by key. Rows step aside for the one you carry, glide whenever the order changes, and can be removed with a moment to undo it.

```tsx
import { Sortable } from "anwyn/sortable";
import "anwyn/sortable.css";

<Sortable
  label="Places to visit"
  items={places}
  onItemsChange={setPlaces}
  keyOf={(place) => place.id}
  nameOf={(place) => place.name}
  removable
>
  {(place) => <p>{place.name}</p>}
</Sortable>;
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/sortable)

### Reading line

Where you are in a long read. A glowing pixel rides a line down the article's sections, lighting each one as it passes. On narrow screens it becomes a slim bar across the top.

```tsx
import { ReadingLine } from "anwyn/reading-line";
import "anwyn/reading-line.css";

export default function Post() {
  return (
    <main>
      <ReadingLine />
      <article>{/* your post, with h2s and h3s */}</article>
    </main>
  );
}
```

[Props, styling and accessibility →](https://anwyn.surajpathak.com/reading-line)

### Rose

A rose drawn from one equation, as a grid of small squares. It blooms when it comes into view and leans toward the pointer. Drag it to turn it; click it and it withers, drops its petals and grows back. It draws to a canvas, so there's no stylesheet.

```tsx
import { Rose } from "anwyn/rose";

export default function Hero() {
  return <Rose className="w-full max-w-sm" />;
}
```

On touch screens, up and down swipes scroll the page by default; pass `touch="turn"` to have every swipe turn the rose.

[Props and options →](https://anwyn.surajpathak.com/rose)

### Holo card

Holographic trading cards with your content on them: they tilt toward the pointer and a rainbow foil follows it. `HoloCard` is the card (put anything on its face), `HoloScreen` an optional pixel-grid panel for it, and `HoloHand` deals any cards into a fanned hand where you can hold one up to look at.

```tsx
import { HoloCard, HoloHand, HoloScreen } from "anwyn/holo-card";
import "anwyn/holo-card.css";

export function Plants({ plants }) {
  return (
    <HoloHand>
      {plants.map((plant) => (
        <HoloCard key={plant.id} label={plant.name}>
          <h3>{plant.name}</h3>
          <HoloScreen background={plant.art}>{plant.glyph}</HoloScreen>
          <p>{plant.about}</p>
        </HoloCard>
      ))}
    </HoloHand>
  );
}
```

[Props, sizing and styling →](https://anwyn.surajpathak.com/holo-card)

### Dust

A picture made of small squares. Move across it and they blow aside like dust, then drift back. Click it to scatter the whole picture.

```tsx
import { Dust } from "anwyn/dust";
import "anwyn/dust.css";

<Dust src="/river.jpg" width={900} height={1100} alt="Cliffs above a still river" className="w-full max-w-sm" />;
```

Pictures from another origin need CORS headers and the `crossOrigin` prop.

[Props and options →](https://anwyn.surajpathak.com/dust)

### Develop

Instant photos strewn on a table. They develop one by one as they come into view. Pick one up and toss it, with a pointer or the keyboard.

```tsx
import { Develop } from "anwyn/develop";
import "anwyn/develop.css";

<Develop
  photos={[
    { src: "/fjord.jpg", alt: "A long blue fjord", caption: "the fjord, early" },
    { src: "/road.jpg", alt: "A wet road under green cliffs", caption: "road to the pass" },
  ]}
/>;
```

[Props and options →](https://anwyn.surajpathak.com/develop)

### Pond

A picture under still water. Your pointer leaves a wake of ripples that bend the picture and catch the light; a click drops a stone.

```tsx
import { Pond } from "anwyn/pond";
import "anwyn/pond.css";

<Pond src="/gorge.jpg" width={900} height={1100} alt="A waterfall in a mossy gorge" className="w-full max-w-sm" />;
```

Give it children instead of `src` to put the water's surface over any content. Pictures from another origin need CORS headers and the `crossOrigin` prop.

[Props and options →](https://anwyn.surajpathak.com/pond)

### Letter

Your words in a letter folded in three and sealed with wax. The seal cracks and it opens as it scrolls into view.

```tsx
import { Letter } from "anwyn/letter";
import "anwyn/letter.css";

<Letter seal="S">
  <p>Dear reader,</p>
  <p>Write any time.</p>
</Letter>;
```

[Props and options →](https://anwyn.surajpathak.com/letter)

### Sundial

The real sun's shadow for a place on Earth, right now. Move across the dial to run through the day.

```tsx
import { Sundial } from "anwyn/sundial";
import "anwyn/sundial.css";

<Sundial latitude={27.7172} longitude={85.324} timeZone="Asia/Kathmandu" place="Kathmandu" />;
```

[Props and options →](https://anwyn.surajpathak.com/sundial)

### Lit text

Text that lights up word by word as it scrolls past, and dims again when you scroll back. Links and emphasis inside it keep working.

```tsx
import { LitText } from "anwyn/lit-text";
import "anwyn/lit-text.css";

<LitText as="h2">The difference between good and great is attention to detail.</LitText>;
```

[Props and options →](https://anwyn.surajpathak.com/lit-text)

### Anatomy

Wrap any element and see its real measurements drawn over it on hover: its size, its padding and the gaps between its children. It adds no wrapper to your markup.

```tsx
import { Anatomy } from "anwyn/anatomy";
import "anwyn/anatomy.css";

<Anatomy>
  <div className="card">{/* your card */}</div>
</Anatomy>;
```

[Props and options →](https://anwyn.surajpathak.com/anatomy)

## Styles

Each component ships its own small stylesheet, except the rose, which needs none. It never resets your page's styles, and every class is prefixed `anwyn-`, so nothing clashes with yours. Restyle a component by setting its CSS variables.

## License

MIT © Suraj Pathak
