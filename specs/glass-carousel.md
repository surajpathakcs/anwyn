# Glass carousel

Photographs on an endless strip that bends at both sides, as if it ran behind the rounded edge of thick glass. Asked for by the owner, after the carousel on arseniivostrikov.com; the effect and the code are our own.

`import { GlassCarousel } from "anwyn/glass-carousel"; import "anwyn/glass-carousel.css";` Props are in `types.ts`. CSS token: `glass`.

**The bend.** The middle is flat. The outer fifth on each side (at most 0.55 of the height) lies on the inside of a cylinder that comes towards you, turned 1.3 rad at the edge: taller by `0.2 * (1 - cos)`, squeezed by `sin`. `strip.ts` and the vertex shader hold the same rule; change them together. Red and blue part by up to 2 px inside the picture, never at its outline: a coloured rim looked like neon.

**Movement.** One critically damped spring with three strengths: hand 26/s, trackpad 13/s, settling 5.4/s. A throw carries 0.26 s of its speed to the nearest picture. A sideways scroll of more than 60 px always goes on by one. No bounce, no autoplay.

**The real pictures** stay in the DOM and move with the drawn ones, squeezed alike, so clicks and focus rings land where things are seen. If there are too few to fill the window they're repeated, as `aria-hidden` copies.

**States** (`data-anwyn-state`): `ready` bent; `plain` flat, for no WebGL 2, a lost context or a picture without CORS; `still` flat and without inertia, for reduced motion. Without scripts it's a row to scroll.
