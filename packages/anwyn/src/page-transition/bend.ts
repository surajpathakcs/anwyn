// Brings in what's on the new page while the page itself slides up: pictures bend and settle flat, headings follow.
import { bow } from "./bow";

/** Smaller than this and it's an icon or an avatar, not a picture (px). */
const SMALLEST = 120;
/** How long after one picture the next begins, and the most that any waits (ms). */
const STAGGER = 80;
const LONGEST_WAIT = 400;

const PICTURES = "img, video, [data-anwyn-bend]";

const onScreen = ({ top, bottom, left, right }: DOMRect): boolean =>
  bottom > 0 && top < innerHeight && right > 0 && left < innerWidth;

function picturesIn(page: ParentNode): HTMLElement[] {
  return [...page.querySelectorAll<HTMLElement>(PICTURES)].filter((el) => {
    if (el.dataset.anwynBend === "none" || el.parentElement?.closest("[data-anwyn-bend]")) return false;
    const box = el.getBoundingClientRect();
    return box.width >= SMALLEST && box.height >= SMALLEST / 2 && onScreen(box);
  });
}

/** Call it once the new page is in the document, as its picture begins to move. */
export function bendIn(page: ParentNode): void {
  picturesIn(page).forEach((picture, i) => {
    const timing: KeyframeAnimationOptions = {
      duration: 1250,
      delay: Math.min(i * STAGGER, LONGEST_WAIT),
      fill: "backwards",
    };
    // It hangs from the pull upwards, then settles flat: swinging past would bare the edges of a full-screen picture.
    picture.animate(
      [
        { clipPath: bow(0.2), easing: "ease-in-out" },
        { clipPath: bow(0.17), offset: 0.3, easing: "cubic-bezier(0.4, 0, 0.1, 1)" },
        { clipPath: bow(0) },
      ],
      timing,
    );
    picture.animate({ scale: ["1.14", "1"] }, { ...timing, easing: "cubic-bezier(0.3, 0, 0.1, 1)" });
  });
  for (const heading of page.querySelectorAll("h1, h2")) {
    if (!onScreen(heading.getBoundingClientRect())) continue;
    heading.animate(
      { translate: ["0 0.7em", "0 0"], opacity: [0, 1] },
      { duration: 800, delay: 380, fill: "backwards", easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }
}
