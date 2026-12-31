# Anwyn

React components for real products. Over 100 of them, from a button to a data table to AI chat, with loading, errors and empty states already designed. And the sections, templates and SaaS starter made with them.

[**See them all**](https://anwyn.surajpathak.com/components) · [Get started](https://anwyn.surajpathak.com/start) · [Sections](https://anwyn.surajpathak.com/sections) · [Templates](https://anwyn.surajpathak.com/templates) · [Composer](https://anwyn.surajpathak.com/composer)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/images/components-dark.png">
  <img src=".github/images/components-light.png" alt="A form, a chart, a calendar, a list of people, an AI chat and a file upload, all made with Anwyn">
</picture>

## Start

```sh
npm i anwyn
```

Add the styles once, at the top of your global stylesheet:

```css
@import "anwyn/styles.css";
```

Then each component is one import:

```tsx
import { Button } from "anwyn/button";

<Button onClick={() => saveBooking()}>Save</Button>;
```

If `saveBooking` returns a promise, the button shows the wait, then a tick, or a mark if it failed. There's no provider to add. It needs React 19 or later.

The larger and rarer ones, such as Chat, Video and Globe, need one more line for their styles, shown on their pages. If your site is always light, put `class="light"` on `<html>`, or the components turn dark for visitors whose system is.

**Want more than single parts?** Sections and templates are copied into your project, and yours to change. The components in them still come from npm.

```sh
npx shadcn@latest add https://anwyn.surajpathak.com/r/section-pricing.json
```

**Want a whole site?** In the [composer](https://anwyn.surajpathak.com/composer) you put sections in order, choose a look, and take the code.

## Why use it

- **Built for the bad days too.** Waiting, empty and failed are designed, not left to you.
- **It works with your backend.** Forms and tables take plain functions, so any API, validation or database will do.
- **No dependencies.** It brings no other package, and only the components you import are in your code.
- **For everyone.** Components work by keyboard, have names for screen readers, and keep still for people who ask for less motion.
- **It looks like yours.** Three lines set your colour and corners everywhere, and a few more the greys, text size and paper. Tailwind classes work too.

```css
:root {
  --anwyn-brand: #0a7d5a;
  --anwyn-brand-ink: #ffffff;
  --anwyn-radius: 10px;
}
```

## What's in it

**Buttons and choices:** [Button](https://anwyn.surajpathak.com/button), [Copy button](https://anwyn.surajpathak.com/copy), [Rating](https://anwyn.surajpathak.com/rating), [Slider](https://anwyn.surajpathak.com/slider), [Switch and Checkbox](https://anwyn.surajpathak.com/choice), [Theme switch](https://anwyn.surajpathak.com/theme-switch), [Toggle group](https://anwyn.surajpathak.com/toggle-group)

**Forms:** [Booking](https://anwyn.surajpathak.com/booking), [Color picker](https://anwyn.surajpathak.com/color-picker), [Combobox](https://anwyn.surajpathak.com/combobox), [Crop](https://anwyn.surajpathak.com/crop), [Date picker](https://anwyn.surajpathak.com/date-picker), [Fields](https://anwyn.surajpathak.com/fields), [Form](https://anwyn.surajpathak.com/form), [Input](https://anwyn.surajpathak.com/input), [Masked field](https://anwyn.surajpathak.com/masked-field), [Mention field](https://anwyn.surajpathak.com/mention-field), [Phone field](https://anwyn.surajpathak.com/phone-field), [Questions](https://anwyn.surajpathak.com/questions), [Rich text editor](https://anwyn.surajpathak.com/editor), [Select](https://anwyn.surajpathak.com/select), [Signature](https://anwyn.surajpathak.com/signature), [Tag field](https://anwyn.surajpathak.com/tag-field), [Time picker](https://anwyn.surajpathak.com/time-picker), [Upload](https://anwyn.surajpathak.com/upload)

**Getting around:** [Breadcrumbs](https://anwyn.surajpathak.com/breadcrumbs), [Command menu](https://anwyn.surajpathak.com/command-menu), [Dock](https://anwyn.surajpathak.com/dock), [Menu](https://anwyn.surajpathak.com/menu), [Navbar](https://anwyn.surajpathak.com/navbar), [Page transition](https://anwyn.surajpathak.com/page-transition), [Pagination](https://anwyn.surajpathak.com/pagination), [Reading line](https://anwyn.surajpathak.com/reading-line), [Sidebar](https://anwyn.surajpathak.com/sidebar), [Tabs](https://anwyn.surajpathak.com/tabs), [Tour](https://anwyn.surajpathak.com/tour)

**Dialogs and messages:** [Alert](https://anwyn.surajpathak.com/alert), [Confirm](https://anwyn.surajpathak.com/confirm), [Dialog](https://anwyn.surajpathak.com/dialog), [Notification centre](https://anwyn.surajpathak.com/notifications), [Popover](https://anwyn.surajpathak.com/popover), [Toast](https://anwyn.surajpathak.com/toast), [Tooltip](https://anwyn.surajpathak.com/tooltip)

**Status and waiting:** [Avatar](https://anwyn.surajpathak.com/avatar), [Badge](https://anwyn.surajpathak.com/badge), [Counter](https://anwyn.surajpathak.com/counter), [Empty state](https://anwyn.surajpathak.com/empty), [Loader](https://anwyn.surajpathak.com/loader), [Progress](https://anwyn.surajpathak.com/progress), [Skeleton](https://anwyn.surajpathak.com/skeleton), [Stat](https://anwyn.surajpathak.com/stat)

**Data:** [Activity](https://anwyn.surajpathak.com/activity), [Board](https://anwyn.surajpathak.com/board), [Chart](https://anwyn.surajpathak.com/chart), [Data grid](https://anwyn.surajpathak.com/data-grid), [Data table](https://anwyn.surajpathak.com/data-table), [Event calendar](https://anwyn.surajpathak.com/event-calendar), [Filters](https://anwyn.surajpathak.com/filters), [Flow diagram](https://anwyn.surajpathak.com/flow), [Pie](https://anwyn.surajpathak.com/pie), [QR code](https://anwyn.surajpathak.com/qr), [Selection](https://anwyn.surajpathak.com/selection), [Sortable](https://anwyn.surajpathak.com/sortable), [Spreadsheet import](https://anwyn.surajpathak.com/sheet-import), [Swipe row](https://anwyn.surajpathak.com/swipe-row), [Table](https://anwyn.surajpathak.com/table), [Timeline](https://anwyn.surajpathak.com/timeline), [Tree](https://anwyn.surajpathak.com/tree)

**AI and code:** [Chat](https://anwyn.surajpathak.com/chat), [Code](https://anwyn.surajpathak.com/code), [Markdown](https://anwyn.surajpathak.com/markdown), [Sources](https://anwyn.surajpathak.com/sources), [Terminal](https://anwyn.surajpathak.com/terminal), [Trace](https://anwyn.surajpathak.com/trace)

**Photos and film:** [Carousel](https://anwyn.surajpathak.com/carousel), [Compare](https://anwyn.surajpathak.com/compare), [Develop](https://anwyn.surajpathak.com/develop), [Embed](https://anwyn.surajpathak.com/embed), [Frames](https://anwyn.surajpathak.com/frames), [Gallery](https://anwyn.surajpathak.com/gallery), [Glass carousel](https://anwyn.surajpathak.com/glass-carousel), [Lightbox](https://anwyn.surajpathak.com/lightbox), [Panels](https://anwyn.surajpathak.com/panels), [Peek](https://anwyn.surajpathak.com/peek), [Scene](https://anwyn.surajpathak.com/scene), [Video](https://anwyn.surajpathak.com/video)

**Page layout:** [Accordion](https://anwyn.surajpathak.com/accordion), [Approach](https://anwyn.surajpathak.com/approach), [Backdrop](https://anwyn.surajpathak.com/backdrop), [Bento](https://anwyn.surajpathak.com/bento), [Edge](https://anwyn.surajpathak.com/edge), [Headline](https://anwyn.surajpathak.com/headline), [Links](https://anwyn.surajpathak.com/links), [Lit text](https://anwyn.surajpathak.com/lit-text), [Marquee](https://anwyn.surajpathak.com/marquee), [Resizable](https://anwyn.surajpathak.com/resizable), [Scroll area](https://anwyn.surajpathak.com/scroll-area), [Sideways](https://anwyn.surajpathak.com/sideways), [Stack](https://anwyn.surajpathak.com/stack), [Words](https://anwyn.surajpathak.com/words)

**Showpieces:** [Anatomy](https://anwyn.surajpathak.com/anatomy), [Dust](https://anwyn.surajpathak.com/dust), [Globe](https://anwyn.surajpathak.com/globe), [Holo card](https://anwyn.surajpathak.com/holo-card), [Letter](https://anwyn.surajpathak.com/letter), [Liquid](https://anwyn.surajpathak.com/liquid), [Pond](https://anwyn.surajpathak.com/pond), [Rose](https://anwyn.surajpathak.com/rose), [Sundial](https://anwyn.surajpathak.com/sundial)

**Sections that do a job:** [Help](https://anwyn.surajpathak.com/sections/help) that answers with AI, [Share](https://anwyn.surajpathak.com/sections/share), [API keys](https://anwyn.surajpathak.com/sections/api-keys), [Getting started](https://anwyn.surajpathak.com/sections/getting-started), [Feedback](https://anwyn.surajpathak.com/sections/feedback) and [Cookie consent](https://anwyn.surajpathak.com/sections/cookies). One command each, then give them your functions.

**Templates:** a [SaaS starter](https://anwyn.surajpathak.com/starter), a [sign-up to paid flow](https://anwyn.surajpathak.com/account) with its backend, a [dashboard](https://anwyn.surajpathak.com/dashboard), [portfolios and a landing page](https://anwyn.surajpathak.com/templates). Copy one and change it.

## Using an AI assistant?

Give it the Anwyn skill, which teaches it which component to choose and how to use it:

```sh
npx skills add surajpathakcs/anwyn --skill anwyn
```

Three more work in any web project, with or without Anwyn:

- `smooth-size`: cards, dialogs and lists that glide to a new size, only where it's needed
- `check-motion`: looks at a movement frame by frame, and finds what feels wrong
- `finished-states`: waiting, failing, being empty and changing your mind

Or point it at [llms.txt](https://anwyn.surajpathak.com/llms.txt), a plain list of every component.

## Before you rely on it

This is an early version, so a prop may still change its name before 1.0. It hasn't been tried on a real iPhone or with a real screen reader yet. [How it's checked](https://anwyn.surajpathak.com/quality) says what has been tested and what hasn't.

## Help

Something broken or missing? [Open an issue](https://github.com/surajpathakcs/anwyn/issues). To work on Anwyn itself, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Free to use in anything you make, paid work included. The one thing you may not do is publish Anwyn, or a changed version of it, as a component library of your own. The terms are in [LICENSE](LICENSE): MIT + Commons Clause, with a condition on republishing.

© Suraj Pathak
