# Handoff

Written 2026-12-24, brought up to date 2026-12-25, for the engineer taking over. `specs/CONVENTIONS.md` is the code standard and is enforced in review; this covers what it and the code don't say.

**State:** 103 pieces, no users. Work is on the branch `best-in-class`, which has never been pushed: this computer has the only copy. npm has only a placeholder, `anwyn@0.0.1`. The package says 0.1.0 and has never been released. The docs aren't hosted, so every `anwyn.surajpathak.com` link in the README is dead. The owner has paused hosting and release. Don't push, host or release without asking.

## Before a release

Nobody could do these from a desk:

1. **A real phone, best an iPhone.** Rich text editor (type, make a list, autocorrect, paste), Globe (turn it, then scroll past it), Checkout (slide to pay), QR code (scan it).
2. **A real screen reader**, such as VoiceOver, on a few pieces.
3. **Pasting from real Word, Google Docs and Excel.** The samples in the tests were written from memory.
4. **CI on GitHub**, whose newer jobs have never run, and `shadcn add` from the hosted address.

## What to add next

The owner wants a large library; `specs/gaps.md` lists what others have and we don't. In this order: sign-up with a code, plans and billing, settings, onboarding, attachments for AI chat, sparkline and donut, emoji picker, file manager. Leave the rest until someone asks.

How a batch is built: `specs/BUILD.md` for whoever builds, `specs/REVIEW.md` for a fresh reviewer who tries to break it, then someone else fixes. Every review so far has found real faults, so don't skip it.

## Principles

- **Would someone put it in a real site this week?** This rule killed Rain and Silk after they were planned. Useful first, then beautiful.
- **Every piece stands alone.** No provider, no shared state, no "works better together". That is why pieces can't import each other.
- **One idea per piece**, written in its brief in `specs/`. If you can't say it in a sentence, don't build it.
- **Calm.** Neutral, at most one natural accent. The owner has rejected clip-art, muddy tiles, loud charts and anything that "looks AI generated". The Dock took three redesigns. Show a picture before you polish.
- **Motion explains something** and can be interrupted halfway. Reduced motion, keyboard and phone are part of done.

## Odd, but deliberate

- **What `className` changes on the outside of a piece is in `@layer base`; its insides are unlayered.** So Tailwind classes win outside, and a page's own reset can't break the inside. `restyle.browser.test.ts` holds this; the pieces from waves 13 to 15 aren't in it yet.
- **Globe is made of NASA photographs**, as base64 modules of about 360 kB that load when it's near. The first one, drawn from map outlines, looked like plastic and the owner said so. Credits are in `THIRD-PARTY.txt`; `tools/globe` remakes them. All globes on a page share one WebGL context, as Backdrops do.
- **The Rich text editor is our own**, with no editor library beneath it. Its model, not the page, is the truth.
- **"auto" theme looks for the site's own `dark`/`light` class or `data-theme` before the system.** The rule exists twice, in `internal/theme.css` and `internal/media.ts`. Change both or pieces will disagree.
- **Glass bends light only in Chromium** and is plain frost elsewhere. That is the design, not a missing fallback.
- **Holo card's foil is off by default on photographs.** It suits cards of words; the owner disliked it on pictures.
- **Embed takes the keyboard back after a click on YouTube's or Vimeo's player** and passes the usual keys on. Otherwise Escape never reaches the page. Someone who tabs in is left there.
- **Signatures are 5 to 30 KB of SVG.** Simplifying harder saved about 15% and flattened the curves.
- **`rollup` is aliased to its WebAssembly build** because Windows blocks the native one on the owner's machine.
- **The docs have their own CSS loader** (`tailwind-variant-loader.mjs`). Without it, production loses dark mode. The npm CSS never had this problem.
- **The names.** npm refused `seren` and `ovana` as too similar to other packages. The folder is still called `seren`.

## Tried and rejected

- Links between pieces, such as one sun lighting them all: it broke standalone use.
- A live home page of moving pieces: the owner doubted it was worth it.
- "Fluted glass": it came from VengeanceUI. Look at others, copy nothing.
- Fixed waits in tests: they pass here and fail on GitHub. Use `eventually` and `untilThrown`.

## Known bugs and weak spots

**Never tested:** Safari itself, a real phone, a real screen reader. The browser tests also run in Firefox and in WebKit, Safari's engine, but WebKit on Linux isn't Safari on a Mac: it focuses a button that's clicked, for one.

- **Rich text editor:** its author saw Chrome's tab crash twice, and nobody has found out why. Pasting 150,000 lines takes seconds. An app that saves late and also rewrites the text can overwrite newer typing. No images or tables.
- **Mention field:** in Safari's engine a dragged name doesn't arrive in the other field, so ours puts it in itself (`onInput` in `use-note.ts`). Why it goes missing isn't known.
- **Words:** the flip board may hold the page for 0.1 to 0.2 s as it first appears, and `ink` for up to 0.3 s before it plays: one shader that the driver builds in one go. A long board drawn on the server may break mid-word until React loads.
- **Edge** doesn't follow elliptical corners or a rotated element.
- **Links** notices an outside `el.animate()` within a quarter of a second, not in the same frame.
- **Backdrop** doesn't promise contrast for see-through text or `:hover` colours.
- **Data grid:** if it's removed while someone is typing something it can't read, that text is lost.
- Ten Globes at once run at 23 to 31 ms a frame with the CPU slowed four times.
- Three pieces read dates each in their own way (`filters/day.ts`, `date-picker/parse.ts`, `data-grid/read.ts`). They should share one.
- A toast shown behind a modal may not be announced.
- A required Select in a plain `<form>` holds it back without a message. Inside our Form it says why.
- An emptied MultiCombobox gets its default back when Form restores a draft, and Signature isn't restored at all.
- Booking still shows the browser's own bubbles for its mistakes, not our Form's messages.
- At 200% text on a phone, Select and Slide shorten their words with an ellipsis.
- Upload's tiles survive a form reset. Table widths go stale if the columns change after a resize. A retried Chat answer may not stream again.
- Code reads a capitalised JSX tag as a generic when its text starts with "(".
- Compare, Command menu, Date picker, Toast and Swipe row: very long labels are unproven.
- Letter is the slowest piece: 27 fps on an integrated GPU in headless Chrome, where the others managed 43 to 61.
- Slider's histogram looks blocky, and Dust may not earn its place.
- YouTube and Vimeo can change their messages without notice. Tests use a stand-in page, and that stand-in hid a real bug: Vimeo reports its time as `playProgress`, not `timeupdate`. Try real films before each release.
- The sample photographs come from Unsplash through picsum.photos. Check credits and terms before the repo goes public.

## Run, test, build

Node 24 and an installed Google Chrome (or `CHROME_PATH`).

```sh
npm ci
npm run dev                 # docs on :3000, using the library's source
npm run typecheck && npm run lint && npm run format:check
npm test                    # logic, server render, jsdom
npm run build               # library, then docs
npm run test:browser        # real Chrome; build the library first
node --test apps/docs/scripts/*.test.mjs   # registry tests
```

- `ANWYN_BROWSER=firefox` or `webkit` runs the browser tests there, after `npx playwright-core install firefox webkit`. Smart App Control stops WebKit on the owner's Windows machine; there, run a Playwright server in its Docker image and give its address as `ANWYN_WEBKIT`.
- The shared test page starts scrolled, with the stage centred: use `startAtTop` where a place matters.
- Too many browsers at once use up this computer's memory and crash pages, in Firefox first. Rerun a crash alone before believing it. The docs server grows too: start it with `NODE_OPTIONS=--max-old-space-size=4096`.
- Browser tests use `dist/`. Forget to rebuild and you test old code.
- The full browser run takes over ten minutes. Three parallel lanes work; run Compare and Develop alone, because load makes them fail.
- Film and view-transition tests need `launch({ frameLimit: true })`, or they stall.
- At 2x, headless Chrome draws other sites' frames at half size. That is the test, not the piece.
- Work goes to `best-in-class`. Once the owner agrees to push it, run CI there (`gh workflow run ci.yml --ref best-in-class`) and move `main` only when it is green. GitHub's slower Linux machine has found real bugs that never showed here.
- A `v*` tag stages a release on npm, and the owner approves it there. This path has never been used, and I have no record of trusted publishing being set up on npm.

## What I'd do differently

1. **Put it in front of people before adding much more.** It's large, and nobody outside has used it.
2. **Don't trust the evenness.** Most later pieces were written by small AI agents from a brief, then reviewed once by a stronger model. Tests are good; judgement varies. Reread each piece before calling it stable.
3. **Add visual regression tests.** Looks are the product, and they're checked only by someone looking at screenshots.
4. ~~Run WebKit and Firefox in CI.~~ The everyday pieces do now, in the `engines` job. Add the rest.
5. ~~Settle the unlayered CSS question.~~ Done: see the end of `PLAN.md`, and `restyle.browser.test.ts`.
6. **Finish sharing the drag code.** Board and Tree now share press handling and edge scrolling. Sortable and others still have their own, and the same bugs were fixed more than once.
7. **Bring the decision log into git.** `LOG.md` is excluded and lives only on the owner's machine. Ask for it: it holds the reasons behind most of this page.
8. **Rewrite the root README's "Add a component".** The build entries and docs aliases it tells you to add are automatic now (`scripts/pieces.mjs`); only `exports` is by hand. It also wrongly says every piece works with no props.
