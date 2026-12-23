import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ComparePicture {
  src: string;
  /** What the picture shows. Say how it differs from the other one. */
  alt: string;
}

export interface CompareProps extends Omit<ComponentPropsWithRef<"div">, "children" | "defaultValue"> {
  /** The side shown from the start edge up to the line: a picture, or any content. */
  before: ComparePicture | ReactNode;
  /** The side underneath, shown past the line. */
  after: ComparePicture | ReactNode;
  /** A word or two in the bottom corner of the before side. Default none. */
  beforeLabel?: ReactNode;
  /** A word or two in the bottom corner of the after side. Default none. */
  afterLabel?: ReactNode;
  /** How much of the before side shows, 0 to 100, if you keep track of it yourself. */
  value?: number;
  /** Where the edge starts, 0 to 100. Default 50. */
  defaultValue?: number;
  /** Called with where the edge is headed, a whole number from 0 to 100. */
  onValueChange?: (value: number) => void;
  /** The slider's name for screen readers. Default "Compare". */
  label?: string;
  /** What screen readers say for a value. Default "50% before". */
  valueText?: (value: number) => string;
  /** The edge follows a hovering mouse without a press. Default false. */
  follow?: boolean;
}
