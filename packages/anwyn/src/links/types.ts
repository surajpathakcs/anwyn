import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Theme } from "../internal/media";

export type { Theme };

/** How the lines go: a soft bend, straight with round corners, or a thread that hangs and sways. */
export type LinksShape = "curve" | "step" | "thread";

export interface NodeLink {
  /** The `id` of the `Node` it begins at. */
  from: string;
  /** The `id` of the `Node` it ends at. */
  to: string;
  /** Drops of light run along it, or "back" the other way. Default false. */
  flow?: boolean | "back";
  /** A few words on a tag in its middle. They are also read out. */
  label?: string;
  /** "busy" runs quicker and closer together, "failed" comes apart. Default "idle". */
  state?: "idle" | "busy" | "failed";
}

/** What the list for screen readers says. */
export interface LinksLabels {
  /** The list's name. Default "How these are connected". */
  list: string;
  /** One link. Default "A to B". */
  link: (from: string, to: string) => string;
  /** Default "working". */
  busy: string;
  /** Default "not getting through". */
  failed: string;
}

/** `className`, `style`, `ref` and all other props go to the root `<div>`. */
export interface LinksProps extends ComponentPropsWithRef<"div"> {
  /** Whatever you like, with a `Node` around each thing to be linked, as deep as you want. */
  children?: ReactNode;
  /** Those to a node that isn't there are neither drawn nor said. */
  links: readonly NodeLink[];
  /** Default "thread". */
  shape?: LinksShape;
  labels?: Partial<LinksLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}

/** `className`, `style`, `ref` and all other props go to its `<div>`. */
export interface NodeProps extends Omit<ComponentPropsWithRef<"div">, "id"> {
  /** What `links` call it. Not an id in the page. */
  id: string;
  /** What it's called in the list for screen readers. Default: its id. */
  name?: string;
  /** Can be pulled about by hand, and goes home when let go. For play, by mouse or finger: nothing is kept, so no key does it. Default false. */
  pull?: boolean;
}
