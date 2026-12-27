import type { ComponentPropsWithRef, ReactElement } from "react";
import type { Theme } from "../internal/media";

/** The words the edges say. */
export interface ResizableLabels {
  /** An edge's name. Default "Between Folders and Letters". */
  edge: (before: string, after: string) => string;
  /** Where an edge is, by the pane before it. Default "Folders 25%". */
  size: (pane: string, percent: number) => string;
  /** The same when that pane is folded away. Default "Folders folded away". */
  collapsed: (pane: string) => string;
}

export interface ResizablePanelProps extends ComponentPropsWithRef<"div"> {
  /** The pane's name for screen readers, which its edges use too. */
  label: string;
  /** Its share of the room to start with, in percent. Default: what's left, shared. 0 starts a `collapsible` one folded. */
  defaultSize?: number;
  /** The least it can be: percent, or a length in px, rem or em such as "12rem". Default 10. */
  min?: number | string;
  /** The most it can be, in the same ways. Default 100. */
  max?: number | string;
  /** Lets it fold away, by a clear pull past its smallest, or by Enter on its edge. Default false. */
  collapsible?: boolean;
  /** Whether it's folded away, if you keep track of it yourself. */
  collapsed?: boolean;
  /** Called when it has been folded away or opened. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Sizes, in percent, where its edge holds a little. The size it started with is one already. */
  snap?: readonly number[];
}

type Pane = ReactElement<ResizablePanelProps> | boolean | null | undefined;
/** Two or more `ResizablePanel`s. */
export type ResizablePanels = readonly (Pane | readonly Pane[])[];

export interface ResizableProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  /** `ResizablePanel`s, straight inside. One that's false or null isn't there. */
  children: ResizablePanels;
  /** Side by side, or one above the other. Default "row". */
  direction?: "row" | "column";
  /** Keeps the sizes in the visitor's browser (localStorage), under this name. */
  remember?: string;
  /** Called with every pane's size in percent once an edge comes to rest. 0 is folded away. */
  onLayout?: (sizes: number[]) => void;
  /** Your own words. Each one you leave out keeps its default. */
  labels?: Partial<ResizableLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
