# Panels

A row of tall photos with one open. Point at another and it opens like a window: the photo behind stays still and at its own size, only the opening widens. For rooms, services, projects.

`import { Panels } from "anwyn/panels"; import "anwyn/panels.css";`

```ts
interface Panel { id: string; title: string; detail?: ReactNode; src: string; alt: string; position?: string /* object-position, default "center" */ }
interface PanelsProps extends div props {
  items: readonly Panel[];
  label: string;                      // the list's name for screen readers
  value?: string; defaultValue?: string /* the first */; onValueChange?: (id: string) => void;
  openOn?: "point" | "press";         // default "point": a resting mouse opens it (after 80 ms); a press always does
}
```

No `theme`: the words lie on photographs, so it looks the same in both schemes.

DOM: `div.anwyn-panels > ul[aria-label] > li.anwyn-panels-panel[data-open?] > img + button[aria-expanded][aria-controls] (its text is the title, upright along a closed panel) + div.anwyn-panels-words[inert unless open] > p.anwyn-panels-title[aria-hidden] + div.anwyn-panels-detail`.
Exactly one is open. Pressing the open one does nothing. An unknown `value` opens the first. `detail` may hold links.
Keys: Tab to each panel's button and on into the open one's links; Enter or Space opens; arrows, Home and End move between the buttons without opening.
Touch: a tap opens. Container under 40em: panels lie as rows, one above the other, and open downwards.

Variables: `--anwyn-panels-height` 30rem (wide), `--anwyn-panels-open` 20rem (height of the open row when narrow), `--anwyn-panels-closed` 5rem (wide), `--anwyn-panels-row` 3.75rem (height of a closed row when narrow), `--anwyn-panels-gap` 0.5rem, `--anwyn-panels-radius` 1.25rem, `--anwyn-panels-ink` #fbfaf6, `--anwyn-panels-shade` #14130f, `--anwyn-panels-ring` currentColor, `--anwyn-panels-time` 700ms.
Reduced motion: it opens at once.
