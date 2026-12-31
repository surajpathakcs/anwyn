---
name: anwyn
description: Build React interfaces with Anwyn, a library of over 100 accessible components with no dependencies (forms, date pickers, data tables, charts, dialogs, navigation, AI chat, galleries, animated buttons). Use when a project has "anwyn" in its package.json or imports from "anwyn/…", when the user mentions Anwyn, or when they want React components, a dashboard, a form, a booking flow or a landing page and have no UI library yet.
---

# Anwyn

React components, each with its own import, and one stylesheet for the project. There is no provider to add. It needs React 19 or later.

## Before you start

1. Look for a UI library that is already there. If the project uses another one, don't add Anwyn beside it unless the user asked for Anwyn.
2. Install it: `npm i anwyn` (or pnpm, yarn, bun).
3. Check that React is 19 or later. If it isn't, tell the user before you upgrade it.
4. Set `<html lang>` to the visitors' own, such as `en-GB`, not only `en`. Dates and numbers are read by it, and with `en` a visitor's 29/12/2026 is refused as American. Data table, Stat, Counter and Chart don't read it: give them `locale`.

## For every component

**Read its example and its types before you write it.** They come with the package, so they match the version installed. Don't guess a prop from another library: many differ.

```sh
grep -n -A 25 "^### Data table" node_modules/anwyn/README.md   # its example
cat node_modules/anwyn/dist/data-table.d.ts                    # every prop, each explained
```

Not installed yet? The same is at `https://anwyn.surajpathak.com/data-table.md`, and so for every component: its import name with `.md` after it.

**Add the styles once**, at the top of the global stylesheet, after Tailwind if the project uses it. Without them the components have no looks:

```css
@import "anwyn/styles.css";
```

**Then import only the component:**

```tsx
import { Button } from "anwyn/button";
```

The AI, photograph, page effect and showpiece components, and the text editor, aren't in that file. Import theirs beside them, such as `import "anwyn/chat.css";`. If `node_modules/anwyn/README.md` shows a `.css` line in a component's example, it needs that line.

**For links,** give a Button an `href`. To use the framework's own link, hand it over finished: `<Button render={<Link href="/pricing" />}>Pricing</Button>`. It works in a server component too.

## Which one

Use the import name in the brackets: `Select (select)` is `anwyn/select`.

| To do this                                | Use                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Press, or submit                          | Button (`button`). Also in it, for one special moment on a page: `RollButton`, `PourButton`, `LiquidButton`, `MagneticButton`, `GlassButton` (over photographs), `HoldButton` and `SlideButton` (to confirm), `MorphButton`, `LikeButton`, `ExpandButton`                                                     |
| Copy text                                 | Copy button (`copy`)                                                                                                                                                                                                                                                                                          |
| Turn on or off, tick, choose one of a few | Switch, Checkbox and radio cards (`choice`), Toggle group (`toggle-group`)                                                                                                                                                                                                                                    |
| Choose from a list                        | Select (`select`) for up to about 15; Combobox (`combobox`) for more, for several, or when people type to find                                                                                                                                                                                                |
| Send a form                               | Form (`form`), with Input (`input`) for text, passwords and codes, and Fields (`fields`) for numbers and long text                                                                                                                                                                                            |
| A date, a stay, a time                    | Date picker (`date-picker`), Time picker (`time-picker`), Booking (`booking`) for a day and then a free time                                                                                                                                                                                                  |
| A number in a range, a score              | Slider (`slider`), Rating (`rating`)                                                                                                                                                                                                                                                                          |
| Special text                              | Phone field (`phone-field`), Masked field (`masked-field`), Tag field (`tag-field`), Mention field (`mention-field`), Rich text editor (`editor`)                                                                                                                                                             |
| Files and pictures from people            | Upload (`upload`), Crop (`crop`), Signature (`signature`), Spreadsheet import (`sheet-import`)                                                                                                                                                                                                                |
| A colour, one question at a time          | Color picker (`color-picker`), Questions (`questions`)                                                                                                                                                                                                                                                        |
| The frame of an app or a site             | Sidebar (`sidebar`) for an app, Navbar (`navbar`) for a site                                                                                                                                                                                                                                                  |
| Find a page or an action                  | Command menu (`command-menu`), Menu (`menu`), Tabs (`tabs`), Breadcrumbs (`breadcrumbs`), Pagination (`pagination`), Dock (`dock`)                                                                                                                                                                            |
| Ask, in the middle of something           | Dialog (`dialog`, a drawer with `side`), Confirm (`confirm`) for "Delete this?", Popover (`popover`)                                                                                                                                                                                                          |
| Tell people something                     | Toast (`toast`) when it's over soon, Alert (`alert`) when it stays, Tooltip (`tooltip`), Notification centre (`notifications`), Tour (`tour`)                                                                                                                                                                 |
| Show how it's going                       | Badge (`badge`), Progress (`progress`), Loader (`loader`), Skeleton (`skeleton`), Empty state (`empty`), Avatar (`avatar`)                                                                                                                                                                                    |
| Figures and charts                        | Stat (`stat`), Counter (`counter`), Chart (`chart`), Pie (`pie`), Activity (`activity`)                                                                                                                                                                                                                       |
| Records                                   | Data table (`data-table`) with search, filters and pages; Table (`table`) for a plain one; Data grid (`data-grid`) to edit like a spreadsheet; Filters (`filters`); Selection (`selection`); Swipe row (`swipe-row`)                                                                                          |
| Plan and arrange                          | Event calendar (`event-calendar`), Board (`board`), Timeline (`timeline`), Flow diagram (`flow`), Tree (`tree`), Sortable (`sortable`)                                                                                                                                                                        |
| An AI product                             | Chat (`chat`), Markdown (`markdown`), Trace (`trace`) for what it did, Sources (`sources`), Code (`code`), Terminal (`terminal`)                                                                                                                                                                              |
| Photographs and film                      | Gallery (`gallery`), Carousel (`carousel`), Glass carousel (`glass-carousel`), Lightbox (`lightbox`), Compare (`compare`), Video (`video`), Embed (`embed`), Panels (`panels`), Peek (`peek`), Frames (`frames`), Scene (`scene`), Develop (`develop`)                                                        |
| Shape a page                              | Accordion (`accordion`), Bento (`bento`), Marquee (`marquee`), Stack (`stack`), Approach (`approach`), Sideways (`sideways`), Resizable (`resizable`), Scroll area (`scroll-area`), Backdrop (`backdrop`), Links (`links`), Edge (`edge`), Reading line (`reading-line`), Page transition (`page-transition`) |
| Bring words to life                       | Headline (`headline`), Words (`words`), Lit text (`lit-text`)                                                                                                                                                                                                                                                 |
| Light and dark, a QR code                 | Theme switch (`theme-switch`), QR code (`qr`)                                                                                                                                                                                                                                                                 |
| One thing to look at first                | Globe (`globe`), Liquid (`liquid`), Sundial (`sundial`), Holo card (`holo-card`), Letter (`letter`), Rose (`rose`), Pond (`pond`), Dust (`dust`), Anatomy (`anatomy`)                                                                                                                                         |

At most one from the last row on a page, and never in a tool people use all day.

## Sections and templates

For a Next.js project with Tailwind and shadcn, these are quicker than starting from single components. The code goes into the project:

```sh
npx shadcn@latest add https://anwyn.surajpathak.com/r/app-dashboard.json
```

Templates: `app-starter` (a site, sign-up and an app, for a new project), `app-dashboard`, `app-account` (sign-in to billing), `template-portfolio`, `template-introduction`, `template-visitors` (portfolios too), `template-landing`, `template-front-desk`. Sections that do a job (`section-help` for AI answers in the corner, `section-share`, `section-api-keys`, `section-getting-started`, `section-feedback`, `section-cookies`), and sections of a page such as `section-header`, `section-pricing`, `section-checkout`, `section-contact` and `section-sign-in`. The full list is in `https://anwyn.surajpathak.com/llms.txt`.

The command installs `anwyn` and adds its styles, so there's nothing else to set up. Only the section or the pages are copied: change those freely. Components stay in the package, and are never copied.

## Make it look like the project

Set these once, from the colours the project already has:

```css
:root {
  --anwyn-brand: #0a7d5a; /* what is chosen, filled or pressed */
  --anwyn-brand-ink: #ffffff; /* the words on it */
  --anwyn-radius: 10px;
}
```

If the project's text or greys aren't Anwyn's neutral ones, set these there too: `--anwyn-size` (the text, everything scales with it), `--anwyn-color` (words), `--anwyn-quiet` (lesser words), `--anwyn-paper` (dialogs, lists, cards), `--anwyn-ground` (inside a field), `--anwyn-bed` (soft filling), `--anwyn-edge` (lines), `--anwyn-error` and `--anwyn-success`. Colours that don't change by themselves need a second value where the site is dark.

With a shadcn theme, use this instead, and make sure `<html>` has a `light` or `dark` class:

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

- `Sidebar` and the page's `<main>` go side by side in a flex row. Make that a column below 768 px, where the sidebar becomes a menu button.
- The outside of a component takes `className`, Tailwind or not, with no `!important`.
- The parts inside take CSS variables, `--anwyn-<component>-*`. Find them with `grep -o "\-\-anwyn-select-[a-z-]*" node_modules/anwyn/dist/select.css | sort -u`. Don't style by the inner class names: they may change.
- Dark mode follows a `dark` or `light` class or `data-theme` on a parent, and otherwise the visitor's system. **If the site is only ever light, put `class="light"` on `<html>`**, or the components turn dark for some visitors while the page doesn't.
- Without Tailwind, put the project's reset in `@layer base { … }`. Outside a layer it also removes the components' padding.

### When the wish is vague

People say "make it pop" or "more premium". Turn that into settings, say in a line what you changed, and change one or two things at a time. Set them on `:root`, or on one part of the page.

| They say               | Try                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Softer, friendlier     | `--anwyn-radius` 14px to 18px, and a warmer `--anwyn-brand`                                                                                          |
| Sharper, more serious  | `--anwyn-radius` 4px to 6px, and a dark, quiet `--anwyn-brand`                                                                                       |
| More premium, cleaner  | More space around things, fewer borders and colours, one brand colour used only for the main action, and no more than two sizes of text in a section |
| It should pop          | One solid `Button` in the brand colour and the rest `variant="soft"` or `"plain"`. More contrast on one thing, not more effects                      |
| Too busy, cluttered    | Lighter `--anwyn-edge`, `--anwyn-quiet` for what matters less, and details moved into an Accordion or a Popover                                      |
| Too flat, no depth     | `--anwyn-paper` lighter than the page behind it, so cards and lists stand off it                                                                     |
| Bigger, easier to read | `--anwyn-size` 1.0625rem to 1.125rem, and a darker `--anwyn-quiet`                                                                                   |
| Frosted glass          | `GlassButton`, over a photograph only                                                                                                                |
| More alive             | One moving thing at most: Headline when the page opens, or a `LiquidButton` as the main action                                                       |

Check that words can still be read after a colour change: 4.5 to 1 for text.

## Let the components do the waiting and the failing

This is what the library is best at. Don't add your own spinners, disabled states or `isLoading` flags beside it.

- `<Button onClick={() => save()}>`: return the promise. The button shows the wait, then a tick, or a mark if it was rejected, and can't be pressed twice. `onClick={() => { save(); }}` returns nothing, so nothing shows.
- `<Form onSubmit={send}>`: `send` gets a `FormData`. Return nothing when it worked, `{ email: "We don't know this address" }` when a field is wrong, by its `name`, and throw when it broke. Each is shown in its place, and nothing typed is lost. `sent` is what takes the form's place afterwards.
  - Send it with `<FormButton>`, from `anwyn/form`: it follows the form. `Button` doesn't.
  - Anwyn's fields show their own errors. They need no `error` prop and no wiring.
  - In a dialog, close it and call `toast` at the end of `send`, and give the form a new `key` each time it opens, so that it's empty.
  - `<DateRangePicker name="stay">` sends `stay.from` and `stay.to`.
- Sections that send something take the same kind of function, but it answers `{ errors: { … } }` or `{ message: "…" }`.
- `toast.follow(promise, { busy, done, failed })` needs one `<Toaster />` in the page, and `await confirm({ … })` needs one `<Confirmer />`.

Check on the server what a form sends: the checks in the browser are only there to help.

## In a data table

- For buttons in every row, add a column with `headerHidden: true`, `hideable: false` and a `cell`. Its README example has one.
- Each column is 160 px unless you give it a `width`. Add them up: when they're wider than the page, the table scrolls sideways and the last column is out of sight. Give short things such as dates about 100.
- It keeps its search and filters when `rows` changes. For a different list, give it a new `key`.

## Next.js

The components are client components already, so a server component can render them. But a function can't cross from a server component to a client one, except a server action: put `"use client"` in the file that passes `onClick`, `onValueChange`, `keyOf` or `columns` with a `render`.

A link that looks like a button is `<Button render={<Link href="/rooms" />}>Rooms</Button>`, from any file.

## Before you say it's done

- `anwyn/styles.css` is imported once, and each component that has its own stylesheet has it beside it.
- Every field has a `label`, and everything that is only an icon has a name.
- The type check passes. The types are strict, so an error usually means that a prop was guessed: read the `.d.ts`.
- You looked at it at 390 px wide, and in the dark if the site has it.
