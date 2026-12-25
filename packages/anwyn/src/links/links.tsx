import { createContext, use, useCallback, useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { warnOnce } from "../internal/dev";
import { useHydrated } from "../internal/hydrated";
import { useReducedMotion } from "../internal/media";
import { useIsoLayoutEffect, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { runLinks, type Engine } from "./engine";
import { makePullable } from "./pull";
import type { LinksLabels, LinksProps, NodeLink, NodeProps } from "./types";

const ENGLISH: LinksLabels = {
  list: "How these are connected",
  link: (from, to) => `${from} to ${to}`,
  busy: "working",
  failed: "not getting through",
};

interface Board {
  /** Says where a node is. Returns a way to take it back. */
  add: (id: string, el: HTMLElement, name: string) => () => void;
}
const Within = createContext<Board | null>(null);

/** Two links between the same two are told apart by their order. */
function keyed(links: readonly NodeLink[]): (NodeLink & { key: string })[] {
  const count = new Map<string, number>();
  return links.map((link) => {
    const pair = JSON.stringify([link.from, link.to]);
    const n = count.get(pair) ?? 0;
    count.set(pair, n + 1);
    return { ...link, key: `${pair}${n}` };
  });
}

/** Threads between things on the page. They follow the things wherever they go, and sway when you move them. */
export function Links({
  links,
  shape = "thread",
  labels,
  theme = "auto",
  children,
  className,
  ref,
  ...rest
}: LinksProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const knots = useRef<SVGSVGElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const rootRef = useMergedRefs(root, ref);
  const calm = useReducedMotion();
  const says = { ...ENGLISH, ...labels };
  const all = keyed(links);

  const [nodes] = useState(() => new Map<string, HTMLElement>());
  const [names, setNames] = useState<ReadonlyMap<string, string>>(new Map());
  const add = useCallback<Board["add"]>(
    (id, el, name) => {
      if (nodes.has(id)) warnOnce(`links-${id}`, `Two nodes in Links have the id "${id}". Only the last is linked.`);
      nodes.set(id, el);
      setNames((was) => (was.get(id) === name ? was : new Map(was).set(id, name)));
      return () => {
        if (nodes.get(id) !== el) return;
        nodes.delete(id);
        setNames((was) => new Map([...was].filter(([other]) => other !== id)));
      };
    },
    [nodes],
  );
  const [board] = useState<Board>({ add });

  useIsoLayoutEffect(() => {
    if (!root.current || !lines.current || !knots.current || !tags.current) return;
    const parts = { root: root.current, lines: lines.current, knots: knots.current, tags: tags.current };
    const running = runLinks(parts, nodes, calm);
    engine.current = running;
    return () => {
      engine.current = null;
      running.dispose();
    };
  }, [nodes, calm]);

  // The server can't know which nodes there are: it says all of them.
  const hydrated = useHydrated();
  const spoken = hydrated ? all.filter(({ from, to }) => names.has(from) && names.has(to)) : all;

  const told = JSON.stringify(all);
  useIsoLayoutEffect(() => {
    engine.current?.set(JSON.parse(told) as typeof all, shape);
    // The names say when a node comes or goes: they change with it.
  }, [told, shape, names, calm]);

  return (
    <div {...rest} ref={rootRef} className={cx("anwyn-links", className)} data-anwyn-theme={theme}>
      <svg ref={lines} className="anwyn-links-lines" data-anwyn-shape={shape} aria-hidden="true" focusable="false">
        {all.map(({ key, state = "idle" }) => (
          <g key={key} data-anwyn-state={state}>
            <path className="anwyn-links-shade" />
            <path className="anwyn-links-line" />
            <path className="anwyn-links-twist" />
            <path className="anwyn-links-tail" />
            <path className="anwyn-links-drop" />
            <path className="anwyn-links-halo" />
            <path className="anwyn-links-head" />
          </g>
        ))}
      </svg>
      <Within value={board}>{children}</Within>
      <svg ref={knots} className="anwyn-links-knots" aria-hidden="true" focusable="false">
        {all.map(({ key, state = "idle" }) => (
          <g key={key} data-anwyn-state={state}>
            <path />
            <path />
          </g>
        ))}
      </svg>
      <div ref={tags} className="anwyn-links-tags" aria-hidden="true">
        {all.map(({ key, label, state = "idle" }) => (
          <span key={key} data-anwyn-state={state}>
            {label}
          </span>
        ))}
      </div>
      {spoken.length > 0 ? (
        <ul style={srOnly} aria-label={says.list}>
          {spoken.map(({ key, from, to, flow, label, state }) => {
            const [a, b] = [from, to].map((id) => names.get(id) ?? id);
            const more = [label, state === "busy" ? says.busy : state === "failed" ? says.failed : ""];
            const said = more.filter(Boolean).join(", ");
            return (
              <li key={key}>
                {flow === "back" ? says.link(b, a) : says.link(a, b)}
                {said ? `: ${said}` : ""}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** A thing that can be linked. */
export function Node({ id, name = id, pull = false, className, ref, ...rest }: NodeProps): ReactElement {
  const el = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(el, ref);
  const board = use(Within);
  if (!board) warnOnce("links-node", "A Node has to be inside Links.");
  useIsoLayoutEffect(() => (el.current && board ? board.add(id, el.current, name) : undefined), [board, id, name]);
  useIsoLayoutEffect(() => (el.current && pull ? makePullable(el.current) : undefined), [pull]);
  return (
    <div {...rest} ref={merged} className={cx("anwyn-links-node", className)} data-anwyn-pull={pull || undefined} />
  );
}
