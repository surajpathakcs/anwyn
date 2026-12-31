// A link, made with whatever the app uses for them: a component, or a finished element such as <Link href="/" />.
import {
  cloneElement,
  createElement,
  Fragment,
  isValidElement,
  use,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ElementType,
  type ReactElement,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from "react";
import { both } from "./both";
import { cx } from "./cx";
import { warnOnce } from "./dev";
import { useMergedRefs } from "./ref";

type Props = Record<string, unknown>;
type Handler = (event: SyntheticEvent) => void;

/** What makes the links. An element is a value, so unlike a component it can come from a server component. */
export type LinkWith = ElementType | ReactElement;

const LAZY = Symbol.for("react.lazy");

/** An element from the server can arrive wrapped, when it was still on its way. */
function useUnwrapped(given: unknown): unknown {
  const wrapped = given as { $$typeof?: symbol; _payload?: PromiseLike<unknown> } | null;
  if (typeof given !== "object" || wrapped?.$$typeof !== LAZY || typeof wrapped._payload?.then !== "function")
    return given;
  return use(wrapped._payload as Promise<unknown>);
}

type ByState<T> = (...state: unknown[]) => T;
/** React Router's NavLink takes a function of its state for its class and style. Ours is added to what it answers. */
const joined = <T,>(own: unknown, join: (own: T | undefined) => T): T | ByState<T> =>
  typeof own === "function"
    ? (...state) => join((own as ByState<T | undefined>)(...state))
    : join(own as T | undefined);

/** Lays our props over the element's own. Classes and styles join, handlers both run, theirs first. */
export function mergeProps(theirs: Props, ours: Props): Props {
  const merged: Props = { ...theirs };
  for (const [name, value] of Object.entries(ours)) {
    const own = theirs[name];
    if (value === undefined) continue;
    if (name === "className") merged[name] = joined<string>(own, (was) => cx(was, value as string));
    else if (name === "style") merged[name] = joined<CSSProperties>(own, (was) => ({ ...was, ...value }));
    else if (/^on[A-Z]/.test(name) && typeof own === "function" && typeof value === "function")
      merged[name] = both(own as Handler, value as Handler);
    else merged[name] = value;
  }
  return merged;
}

function Rendered({
  element,
  ours,
  again,
}: {
  element: ReactElement<Props>;
  ours: Props;
  again: boolean;
}): ReactElement {
  const { ref, children, ...rest } = ours;
  const theirs = again ? undefined : (element.props.ref as Ref<unknown> | undefined);
  const merged = useMergedRefs(theirs, ref as Ref<unknown> | undefined);
  const props = mergeProps(element.props, rest);
  if (theirs || ref) props.ref = merged;
  else if (again) props.ref = null;
  if (again) props.id = ours.id;
  return cloneElement(element, props, children as ReactNode);
}

type LinkedProps = ComponentPropsWithRef<"a"> & {
  with: LinkWith;
  /** The same element is on the page already, and keeps its `ref` and `id` for itself. */
  again?: boolean;
  [data: `data-${string}`]: string | undefined;
};

/** One link. Its `href`, when left out, is the element's own. */
export function Linked({ with: given, again = false, ...ours }: LinkedProps): ReactElement {
  const made = useUnwrapped(given);
  if (isValidElement<Props>(made) && made.type !== Fragment)
    return <Rendered element={made} ours={ours} again={again} />;
  if (typeof made === "string" || typeof made === "function" || isComponent(made))
    return createElement(made as ElementType, ours);
  warnOnce("render", '`render` takes one element, such as <Link href="/pricing" />. A plain link was used instead.');
  return createElement("a", ours);
}

/** Memoised components and those that forward a ref are objects, but not elements. */
const isComponent = (made: unknown): boolean =>
  typeof made === "object" && made !== null && "$$typeof" in made && !isValidElement(made);
