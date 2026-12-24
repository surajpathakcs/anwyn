# Wave 13: things people stop to look at

Asked for by the owner on 2026-12-25, after `specs/gaps.md`. The top of `specs/wave-10.md`, `wave-11.md` and `wave-12.md` holds, and:

- **Calm, natural, precise.** Light, weather, paper, water, stone. No neon, no purple glow, no noise for its own sake. If it looks like every other landing page, start again.
- **It has a job.** Each carries something of the user's: places, a heading, a set of nodes. Say in one line what someone would use it for.
- **It costs little.** Still when out of view, in a hidden tab, or with nothing to do. Measure a frame and say on what. No library, no files to fetch unless there's no other way. Without WebGL, or before it loads, there's a still picture that is good by itself, and nothing moves when it takes over.
- Reduced motion gives a composed still, not an empty box. What is said by the picture is said in words too, and what can be pressed can be reached by key.
- Text over it stays readable: say how, and measure the contrast at its worst.

---

# Globe

**The one idea: a small real world in the light it has right now, that you can turn with a finger.**

`import { Globe } from "anwyn/globe"; import "anwyn/globe.css";`

```ts
interface GlobePlace { id: string; at: readonly [lat: number, lng: number]; label: string; content?: ReactNode }
interface GlobeProps extends div props without children { label: string; places?: readonly GlobePlace[]; routes?: readonly { from: string; to: string }[];
  selected?: string | null; defaultSelected?: string | null; onSelectedChange?: (id: string | null) => void;
  /** The side lit by the sun: now, a moment, or none. */ sun?: "now" | Date | false; turn?: boolean /* slowly, until touched */; theme?: Theme }
```
- Land as fine dots or a soft relief drawn from a small bit mask in the code. Its source has to be in the public domain (Natural Earth is); add it to `THIRD-PARTY.txt`. Day, dusk and night fall where they do at that moment: node test the sun's place against known ones.
- Drag turns it with weight and it glides on; a finger that moves up or down the page scrolls the page. Pressing a place, or its name in a real list, turns the world to it the short way round and shows its label.
- Routes are arcs that draw themselves once. Labels hide behind the world and never lie on each other.
Demo: where the guest house's guests come from.

# Backdrop

**The one idea: weather for a page. A few quiet skies and surfaces that move as slowly as the real ones.**

`import { Backdrop } from "anwyn/backdrop"; import "anwyn/backdrop.css";`

```ts
interface BackdropProps extends div props { /** Lies over it. */ children?: ReactNode; kind?: "dawn" | "mist" | "leaves" | "water" | "paper" | "stars" /* dawn */;
  /** Up to four; each kind has its own. */ colours?: readonly string[]; pace?: number /* 1 */; strength?: number /* 0 to 1 */; seed?: number; theme?: Theme }
```
- One small WebGL drawing with a shader for each kind, loaded only when that kind is used; no banding (dither), no visible repeat, the same picture for the same seed. "leaves" is sunlight through leaves on a wall: the one to get right.
- It draws no sharper than needed and drops its own pace if frames get slow. Many on one page don't run out of contexts.
- A CSS picture of the same colours comes first, and stays where there's no WebGL.
Demo: a heading and a button on each, with a switch between them.
