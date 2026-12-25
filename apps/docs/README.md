# Anwyn docs

The docs and demos for Anwyn, served at anwyn.surajpathak.com. Run it from the repo root with `npm run dev`.

- `content/groups.ts` puts every piece in the menu, by the job it does. A new piece must be in one group, or the tests fail.
- `content/facts.json` holds each piece's size and number of tests. `scripts/build-facts.mjs` measures them on every build; don't edit it by hand.
- `public/pieces` holds a picture of each running piece, light and dark. After adding a piece or changing a demo, start the docs and run `npm run pictures -w docs -- <slug>`. If the piece shows nothing until it's used, say what to do in `scripts/poses.mjs`.
