# Reviewing a piece

You didn't write it; nothing works until you've seen it. Spend little: read the source once, put many checks in one script, few pictures, no transcript.

- Docs at http://localhost:3461/<slug> (don't restart it). Source in `packages/anwyn/src/<slug>`. Change nothing in the repo, and nothing with git. Scripts only in the scratch folder you're given.
- Real Chrome by `playwright-core` (`createRequire('D:/code/next/mylibrary/seren/packages/anwyn/package.json')`), `launch({ channel: "chrome" })`, one at a time, closed in a `finally`; node with `--max-old-space-size=1500`; a script under a minute; stop only what you started. For props the docs don't show, bundle a page from source with esbuild, in StrictMode.
- See it at 1280, 390 and 320 px, by mouse, emulated touch and keys alone, light and dark, reduced motion, right to left, 200% text. Then be nasty: promises that reject, throw, or never settle; an app that refuses or rewrites; data swapped, emptied or removed while it's held, open or moving; everything pressed twice and fast; inside our Dialog; in a plain form and in our Form; IME; two on a page; hostile and huge input. Does focus ever fall to the page? Is anything announced that didn't happen?
- Report only what you reproduced, worst first: what you did, what happened, what should have, breaks / annoys / polish, file and line if known. Then one line on what held up and one on what you couldn't test.
