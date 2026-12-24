# Handoff

Written 2026-12-24 for the engineer taking over. `specs/CONVENTIONS.md` is the code standard and is enforced in review; this covers what it and the code don't say.

**State:** 66 pieces, no users. npm has only a placeholder, `anwyn@0.0.1`. The package says 0.1.0 and has never been released. The docs aren't hosted, so every `anwyn.surajpathak.com` link in the README is dead. The owner has paused hosting and release to add more first. Don't restart either without asking.

## Principles

- **Would someone put it in a real site this week?** This rule killed Rain, Globe and Silk after they were planned. Useful first, then beautiful.
- **Every piece stands alone.** No provider, no shared state, no "works better together". That is why pieces can't import each other.
- **One idea per piece**, written in its brief in `specs/`. If you can't say it in a sentence, don't build it.
- **Calm.** Neutral, at most one natural accent. The owner has rejected clip-art, muddy tiles, loud charts and anything that "looks AI generated". The Dock took three redesigns. Show a picture before you polish.
- **Motion explains something** and can be interrupted halfway. Reduced motion, keyboard and phone are part of done.

## Odd, but deliberate

- **Most piece CSS is unlayered, so it beats Tailwind utilities.** A plain stylesheet has to survive any host page. The cost: `className="w-80"` often loses. Sizes meant to be overridden sit in `@layer base`. Set a piece's variables with `style`.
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
- A full event calendar, a rich text editor, more backgrounds and text effects: too large, or already everywhere.
- "Fluted glass": it came from VengeanceUI. Look at others, copy nothing.
- Fixed waits in tests: they pass here and fail on GitHub. Use `eventually` and `untilThrown`.

## Known bugs and weak spots

**Never tested:** Safari itself, a real phone, a real screen reader. The browser tests also run in Firefox and in WebKit, Safari's engine, but WebKit on Linux isn't Safari on a Mac: it focuses a button that's clicked, for one.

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
- Browser tests use `dist/`. Forget to rebuild and you test old code.
- The full browser run takes over ten minutes. Three parallel lanes work; run Compare and Develop alone, because load makes them fail.
- Film and view-transition tests need `launch({ frameLimit: true })`, or they stall.
- At 2x, headless Chrome draws other sites' frames at half size. That is the test, not the piece.
- Work goes to `wave-5`. Run CI there (`gh workflow run ci.yml --ref wave-5`) and move `main` only when it is green. GitHub's slower Linux machine has found real bugs that never showed here.
- A `v*` tag stages a release on npm, and the owner approves it there. This path has never been used, and I have no record of trusted publishing being set up on npm.

## What I'd do differently

1. **Stop adding pieces.** 66 is too many for something nobody has used. I'd release the best 20 and let real use pick the rest.
2. **Don't trust the evenness.** Most later pieces were written by small AI agents from a brief, then reviewed once by a stronger model. Tests are good; judgement varies. Reread each piece before calling it stable.
3. **Add visual regression tests.** Looks are the product, and they're checked only by someone looking at screenshots.
4. ~~Run WebKit and Firefox in CI.~~ The everyday pieces do now, in the `engines` job. Add the rest.
5. **Settle the unlayered CSS question before 0.1.0.** It will be the most common complaint, and changing it later breaks people.
6. **Finish sharing the drag code.** Board and Tree now share press handling and edge scrolling. Sortable and others still have their own, and the same bugs were fixed more than once.
7. **Bring the decision log into git.** `LOG.md` is excluded and lives only on the owner's machine. Ask for it: it holds the reasons behind most of this page.
8. **Rewrite the root README's "Add a component".** The build entries and docs aliases it tells you to add are automatic now (`scripts/pieces.mjs`); only `exports` is by hand. It also wrongly says every piece works with no props.
