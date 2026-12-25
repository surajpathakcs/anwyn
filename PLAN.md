# Plan

## First impressions

Written after using the production build, before reading the handoff or the code.
Checked at 1280 and 390 px, by mouse, touch emulation and keyboard, with a look at dark.

**What is already excellent**

- Select opens with the chosen row over the button. Interrupted halfway with Escape, it
  closes cleanly and keeps the focus. Rows are 44 px tall under a finger.
- Dialog comes out of its button, becomes a drawer on a phone, and gives the focus back.
- Form takes you to the first mistake, and to the right field when the server says no.
- Booking folds from month to week to summary, and the focus goes with it.
- 30 page loads (15 pages, two sizes): no console errors, nothing wider than the screen.

**What let it down**

1. The front door has nothing to touch. The first screen is a name, a sentence and an
   install line. The proof is two clicks away.
2. The components on the home page are technical drawings. They're handsome, but they
   explain a feeling instead of giving it.
3. The template cards were still empty 1.2 s after load, on a local server.
4. Nothing shows the parts working together. Form, Select, Slide and Toast each have a
   good demo, but the hard thing, one flow through failure and out again, isn't there.
5. The fields inside Booking don't look like Input: label above and a pale box, against a
   label inside and a filled box. Side by side they look like two libraries.
6. 66 pieces are listed with equal weight. A stranger can't tell which to try first.

## What matters most

The offer: **everyday UI that feels as good as a showpiece and doesn't fall apart when things go wrong.**
The parts already do this. Nobody can see it, and nobody has checked it outside Chrome.

What a look at the others changed: we can't say "first" or "only". shadcn.io shows a refused
card with a retry (scripted, paid), a third-party button already follows promises, and React
Aria's button announces its work. What we didn't find is one free library where every piece
takes your real promise and carries it through waiting, failure, retry and focus, by touch and
keyboard. So the line is **hand it a promise**, and the flow has to run on a real one.

1. **Make it true in every engine.** Run the browser tests in Firefox and WebKit as well as
   Chrome, and fix what breaks in the everyday pieces first. "Works by touch and keyboard" is
   not a promise we can make while the iPhone's engine is untested.
2. **One whole flow: Checkout.** Choose delivery, choose a card, slide to pay, be refused, try
   another, get a receipt. Its idea is the moment others leave out: the connection drops and
   nobody knows if the card was charged. The order is held as it was, and trying again repeats
   the same payment under the same key, so it can't be taken twice. Installs like any section.
3. **A front door you can touch.** That flow, live, in the first screen of the home page.
   Everyday pieces first in the list, showpieces after.
4. **Pieces that work together.** Every control tells the form it's in when it changes, and takes the
   focus and the error when it's wrong. Found while building Checkout: none of them did. Also,
   Booking's demo now uses our own Input.

**Where it stands, 24 December 2026:** all four are done on `best-in-class`. What's still unproven is
in `HANDOFF.md`, under known bugs and weak spots.

## What we won't do

- No side-by-side with "an ordinary select" for now. The flow makes the same point without
  running anyone else down.
- No sign-in, upload or onboarding flows until Checkout has been used by someone.
- No live wall of moving pieces on the home page. One thing to touch, and it is useful.
- No release, hosting or announcement. Those are the owner's to start.

## For the owner to decide

- **When to host and release.** `best-in-class` is backed up on the private GitHub repo, and nothing is public.

**Decided, 24 December 2026:** Tailwind classes win on the outside of a piece, and the inside stays out of the layer.
Moving everything into a layer was the first idea. Measured, a page's own `* { margin: 0; padding: 0 }` would then have
broken the spacing of 10 to 121 elements a page, against 3 to 19 now.

**Decided by the owner, 24 December 2026:** the library should be large. People should find what they're looking for,
ready made, in one place. This replaces the earlier "no new pieces".
