import { looks, type Look } from "@/content/sites";
import { paintOf } from "./arrange";

/** The looks to choose from, each drawn in its own colours and type. */
export function Looks({ look, onLook }: { look: Look; onLook: (look: Look) => void }) {
  return looks.map((each) => (
    <button
      key={each.slug}
      type="button"
      aria-pressed={each === look}
      onClick={() => onLook(each)}
      style={paintOf(each)}
      className="group cursor-pointer text-xs"
    >
      <span className="grid size-12 place-items-center rounded-full border border-foreground/15 bg-background text-lg font-medium text-foreground outline-offset-2 outline-foreground group-aria-pressed:outline-2">
        Aa
      </span>
      <span className="mt-2 block text-center font-sans">{each.name}</span>
    </button>
  ));
}
