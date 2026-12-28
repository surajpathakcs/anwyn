// The match cut film: which component is up, which part of it the cut is made on, and what the pointer does there.
// Times are in seconds of the film. match-sound.py sounds at the same ones.

/** The pointer goes to a part of the component: `x` and `y` are where on it, from 0 to 1. Seconds after the cut. */
interface Move {
  from: number;
  at: number;
  on: string;
  x: number;
  y: number;
}
export interface Cut {
  id: string;
  from: number;
  /** What it's called, under the picture. */
  name: string;
  /** The part that lands exactly on the shape before it: same place, same height. */
  on: string;
  /** The part the next component lands on, when it's another one. */
  out?: string;
  /** What has to be in the picture a moment later. The part itself, when left out. */
  whole?: string;
  /** The room that has, in pixels. It's made as large as fits. */
  fit: [wide: number, tall: number];
  hand?: Move[];
  /** Seconds after the cut: when the pointer goes down, and when it comes up. */
  press?: [number, number];
  /** Nothing to press here: the pointer is out of the picture. */
  bare?: boolean;
}

const BUTTON: [number, number] = [1500, 210];
const PANEL = ".match-panel";

export const cuts: Cut[] = [
  { id: "button", from: 0, name: "Button", on: "button", fit: BUTTON, press: [0.26, 0.34] },
  { id: "roll", from: 1.2, name: "Roll button", on: ".anwyn-button", fit: BUTTON },
  {
    id: "slide",
    from: 2.1,
    name: "Slide button",
    on: ".anwyn-button-slide",
    fit: BUTTON,
    hand: [
      { from: 0.02, at: 0.28, on: ".anwyn-button-slide", x: 0.11, y: 0.62 },
      { from: 0.34, at: 0.76, on: ".anwyn-button-slide", x: 0.94, y: 0.64 },
    ],
    press: [0.31, 0.8],
  },
  { id: "pour", from: 3.5, name: "Pour button", on: ".anwyn-button", fit: BUTTON },
  { id: "liquid", from: 4.3, name: "Liquid button", on: ".anwyn-button", fit: BUTTON },
  { id: "hold", from: 5.15, name: "Hold button", on: ".anwyn-button", fit: BUTTON, press: [0.08, 0.72] },
  {
    id: "tabs",
    from: 6.35,
    name: "Tabs",
    on: ".anwyn-tabs-mark",
    whole: PANEL,
    fit: [1240, 590],
    hand: [{ from: 0.02, at: 0.24, on: '[role="tab"]:nth-of-type(2)', x: 0.62, y: 0.7 }],
    press: [0.26, 0.33],
  },
  {
    id: "switch",
    from: 7.2,
    name: "Switch",
    on: ".anwyn-switch-face",
    out: ".anwyn-switch-thumb",
    whole: PANEL,
    fit: [1240, 330],
    press: [0.28, 0.35],
  },
  {
    id: "slider",
    from: 8,
    name: "Slider",
    on: ".anwyn-slider-knob",
    whole: PANEL,
    fit: [1360, 480],
    hand: [{ from: 0.44, at: 0.88, on: ".anwyn-slider-rail", x: 0.76, y: 0.62 }],
    press: [0.42, 0.92],
  },
  {
    id: "color",
    from: 9.1,
    name: "Color picker",
    on: ".anwyn-color-thumb",
    whole: PANEL,
    fit: [1400, 790],
    hand: [{ from: 0.44, at: 1.02, on: ".anwyn-color-square", x: 0.43, y: 0.6 }],
    press: [0.42, 1.06],
  },
  {
    id: "pages",
    from: 10.4,
    name: "Pagination",
    on: ".anwyn-pages-mark",
    whole: ".anwyn-pages",
    fit: [1420, 200],
    hand: [{ from: 0.06, at: 0.28, on: '[aria-label="Page 5"]', x: 0.64, y: 0.68 }],
    press: [0.3, 0.37],
  },
  {
    id: "calendar",
    from: 11.15,
    name: "Calendar",
    on: ".anwyn-date-mark",
    whole: PANEL,
    fit: [1200, 790],
    hand: [{ from: 0.22, at: 0.5, on: "[data-anwyn-day='2027-04-16']", x: 0.64, y: 0.7 }],
    press: [0.52, 0.59],
  },
  {
    id: "chat",
    from: 12.15,
    name: "Chat",
    on: ".anwyn-chat-send",
    whole: PANEL,
    fit: [1400, 704],
    press: [0.42, 0.49],
  },
  { id: "pie", from: 13.55, name: "Donut chart", on: ".anwyn-pie-round", whole: PANEL, fit: [1560, 640], bare: true },
  { id: "globe", from: 14.5, name: "Globe", on: ".anwyn-globe-ball", fit: [1500, 720], bare: true },
  { id: "expand", from: 15.45, name: "Expand button", on: ".anwyn-button", fit: BUTTON },
  { id: "input", from: 16.3, name: "Input", on: ".anwyn-input-field", fit: BUTTON },
  { id: "date", from: 16.75, name: "Date picker", on: ".anwyn-date-field", fit: BUTTON },
  { id: "copy", from: 17.2, name: "", on: ".anwyn-copy-button", fit: BUTTON, press: [0.34, 0.41] },
];
/** The name comes up, and the pill makes room for it. */
export const NAME = 17.86;
/** The colour the picker is dragged to. Everything after it wears it. */
export const GREEN = "#3f6b4a";
export const at = (id: string): number => cuts.find((cut) => cut.id === id)!.from;
