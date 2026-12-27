import type { ReactElement } from "react";
import { Many } from "./many";
import { One } from "./one";
import type { ToggleGroupProps } from "./types";

/** A few options side by side. One mark slides to the chosen one, or with `many`, neighbours that are on join up. */
export function ToggleGroup(props: ToggleGroupProps): ReactElement {
  return props.multiple ? <Many {...props} /> : <One {...props} multiple={undefined} />;
}
