# Building a piece

All you need to read, with your own section of the brief. Look a thing up in `CONVENTIONS.md` only when this doesn't answer it. Don't read the older wave files.

**Yours:** `packages/anwyn/src/<slug>/`, `apps/docs/app/(docs)/<slug>/`, `apps/docs/components/blueprint/<slug>.tsx`, `packages/anwyn/test/browser/<slug>.{stage.tsx,browser.test.ts}`, and your section of `packages/anwyn/README.md`. The shells are wired in. Nothing else is yours: no git, no builds in `dist`, no restart of the docs at http://localhost:3461, no dependencies. Ask the lead for a change in `src/internal`.

**How a piece is made**
- `index.ts` exports, `types.ts` documents each prop, pure logic in its own file with a `.node.test.ts`; `.ssr.test.tsx` and `.dom.test.tsx`. Files under 220 lines. Pieces never import each other; shared helpers are in `src/internal` (look at the list before writing one: `place`, `follow-anchor`, `outside`, `form-value`, `press`, `loop`, `in-view`, `canvas`, `media`, `cx`, `ref`, `sr-only`).
- Native props and `ref` go to the root. Controlled and uncontrolled. Words for screen readers can be changed by `labels`. `theme?: Theme`.
- CSS: colours and sizes as `--anwyn-<slug>-*` in `:where()`, dark by `@variant anwyn-dark`. What a `className` should change on the root goes in `@layer base`; the insides stay out of it. Logical properties; works right to left.
- The first picture from the server is right, and nothing moves when React takes over. React mounts twice in development.
- Targets of 44 px for a finger, type of 16 px in fields, focus that can be seen and never falls to the page. Reduced motion is a finished state. Motion starts from where things are and can be turned round.
- What the app returns may throw, reject, never settle or refuse. Data can be swapped under you. Say only what has happened.

**Look like the rest:** open one finished piece that is near yours, its page and its tests, and no more. Calm, neutral, one natural accent, a guest house for the examples, plain words.

**Spend little.** Read whole files once, and only those you need. Write a file in one go. Put several checks in one script and print only what failed. Six pictures at most: 1280 light, 390 dark, and what looks doubtful. Fix, don't explore. If something in the brief isn't worth its cost, leave it out and say so.

**Before you report:** node, ssr and dom tests (`node --import tsx --import ./test/setup-dom.ts --test --test-timeout=30000 <files>`), eslint, prettier and tsc on your files, and your browser test on a bundle in your scratch folder. Real Chrome by `playwright-core`, `launch({ channel: "chrome" })`, one at a time, closed in a `finally`, node with `--max-old-space-size=1500`, a script under a minute. Look at 320 px, touch, keyboard, right to left, reduced motion. Then at most 120 words: what's done, what you decided, what isn't tested, what you need.
