import type { ReactElement } from "react";
import { Asked } from "./asked";
import { Shown } from "./shown";
import type { RatingProps } from "./types";

/** Stars that fill beneath your finger as it slides along them, over real radios. */
export function Rating({
  readOnly = false,
  onValueChange,
  half,
  name,
  required,
  disabled,
  ...shared
}: RatingProps): ReactElement {
  if (readOnly) return <Shown {...shared} />;
  const asked = { onValueChange, half, name, required, disabled };
  return <Asked {...shared} {...asked} />;
}
