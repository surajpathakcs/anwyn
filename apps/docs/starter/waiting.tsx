import { Skeleton } from "anwyn/skeleton";
import "anwyn/skeleton.css";

/** While we find out who is here. The same height as most pages, so the foot of the page stays put. */
export function Waiting() {
  return (
    <Skeleton loading className="min-h-[70dvh]">
      <p className="text-3xl">Good morning</p>
      <p className="mt-4">What you’re owed, and by whom</p>
      <div className="mt-14 grid gap-8">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex justify-between">
            <p>A client with a name</p>
            <p>£1,240</p>
          </div>
        ))}
      </div>
    </Skeleton>
  );
}
