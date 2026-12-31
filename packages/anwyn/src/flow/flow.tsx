import { useId, useMemo, useRef, useState, type ReactElement } from "react";
import { cx } from "../internal/cx";
import { useIsoLayoutEffect, useLatest, useMergedRefs } from "../internal/ref";
import { srOnly } from "../internal/sr-only";
import { labelsOf } from "./labels";
import { lineId, type Point } from "./layout";
import { around, curve, endOf, startOf } from "./line";
import { LineMiddle, LinePath } from "./line-view";
import { StepView, type StepActs } from "./step";
import type { FlowLine, FlowProps } from "./types";
import { useJoining } from "./use-joining";
import { usePlaces } from "./use-places";
import { createSight, type SightTools } from "./sight";

/** Narrower than this, in pixels, steps go below each other. */
const NARROW = 560;

/** Steps joined by lines, laid out for you. They can be moved, joined and taken away, by hand or by keyboard. */
export function Flow({
  steps,
  lines,
  label,
  direction = "auto",
  onMove,
  onJoin,
  canJoin,
  onRemoveStep,
  onRemoveLine,
  onStepPress,
  renderStep,
  labels: own,
  theme = "auto",
  className,
  ref,
  ...rest
}: FlowProps): ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const arrow = useId();
  const labels = labelsOf(own);
  // Not known on the server, where it's laid out as in a wide place.
  const [isNarrow, setNarrow] = useState(false);
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = (): void => {
      if (el.clientWidth) setNarrow(el.clientWidth < NARROW);
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const way = direction === "auto" ? (isNarrow ? "down" : "right") : direction;
  const isRight = way === "right";
  const [said, setSaid] = useState("");

  const { boxes, measure, move } = usePlaces(steps, lines, way);
  const all = around([...boxes.values()]);
  const seen = useLatest({ all, isRight });
  const sight = useRef<SightTools | null>(null);
  const toSheet = (x: number, y: number): Point => sight.current?.toSheet(x, y) ?? { x, y };
  useIsoLayoutEffect(() => {
    if (!stage.current || !layer.current) return;
    const made = createSight(stage.current, layer.current, () => seen.current);
    sight.current = made;
    return () => made.dispose();
  }, [seen]);
  // As steps come, or turn out larger than thought, it goes on showing all of them. Not while one is carried.
  const [isCarried, setCarried] = useState(false);
  const extent = all && !isCarried ? [all.x, all.y, all.width, all.height].join(" ") : null;
  useIsoLayoutEffect(() => {
    if (extent !== null) sight.current?.refresh();
  }, [extent]);

  const titles = useMemo(() => new Map(steps.map((step) => [step.id, step.title])), [steps]);
  const titleOf = (id: string): string => titles.get(id) ?? id;
  const leads = useMemo(() => {
    const all = new Map<string, string[]>();
    for (const { from, to } of lines) all.set(from, [...(all.get(from) ?? []), titles.get(to) ?? to]);
    return all;
  }, [lines, titles]);
  const can = (from: string, to: string): boolean =>
    from !== to && (canJoin?.(from, to) ?? !lines.some((line) => line.from === from && line.to === to));
  const { joining, start, end } = useJoining({
    toSheet,
    can,
    root,
    join: (from, to) => {
      onJoin?.(from, to);
      setSaid(labels.joined(titleOf(from), titleOf(to)));
    },
  });

  const steppers = (): HTMLElement[] => [
    ...(root.current?.querySelectorAll<HTMLElement>("[data-anwyn-flow-step]") ?? []),
  ];
  const stepOf = (id: string): HTMLElement | undefined => steppers().find((el) => el.dataset.anwynFlowStep === id);

  const leave = (id: string): void => {
    // The focus goes to a neighbour, not to the top of the page.
    const all = steppers();
    const at = all.findIndex((el) => el.dataset.anwynFlowStep === id);
    if (at >= 0 && all[at].contains(document.activeElement))
      all.at(at + 1 < all.length ? at + 1 : at - 1)?.focus({ preventScroll: true });
    onRemoveStep?.(id);
  };

  const now = useLatest({
    toSheet,
    carry: (id: string, place: Point) => {
      setCarried(true);
      move(id, place);
    },
    drop: (id: string, place: Point) => {
      setCarried(false);
      move(id, place);
      onMove?.(id, place);
    },
    cancel: (id: string, place: Point) => {
      setCarried(false);
      move(id, place);
    },
    press: (id: string) => {
      if (joining?.to === null) {
        if (!can(joining.from, id)) return;
        end();
        onJoin?.(joining.from, id);
        setSaid(labels.joined(titleOf(joining.from), titleOf(id)));
      } else onStepPress?.(id);
    },
    focus: (id: string) => {
      const box = boxes.get(id);
      if (box) sight.current?.show(box);
    },
    remove: leave,
    startLine: (id: string, event: Parameters<StepActs["startLine"]>[1]) => {
      if (!event) setSaid(labels.joining);
      start(id, event);
    },
  });
  const [acts] = useState<StepActs>(() => ({
    measure,
    toSheet: (x, y) => now.current.toSheet(x, y),
    carry: (id, place) => now.current.carry(id, place),
    drop: (id, place) => now.current.drop(id, place),
    cancel: (id, place) => now.current.cancel(id, place),
    press: (id) => now.current.press(id),
    focus: (id) => now.current.focus(id),
    remove: (id) => now.current.remove(id),
    startLine: (id, event) => now.current.startLine(id, event),
  }));

  const latestCut = useLatest((line: FlowLine) => {
    // Its button goes with it, so the focus goes to the step it came from.
    if (document.activeElement?.matches(".anwyn-flow-cut")) stepOf(line.from)?.focus({ preventScroll: true });
    onRemoveLine?.(line);
  });
  const [cut] = useState(() => (line: FlowLine) => latestCut.current(line));

  const drawn = lines.flatMap((line) => {
    const [from, to] = [boxes.get(line.from), boxes.get(line.to)];
    return from && to
      ? [{ line, key: lineId(line), ...curve(startOf(from, isRight), endOf(to, isRight), isRight) }]
      : [];
  });
  const loose = joining?.to ? boxes.get(joining.from) : undefined;

  return (
    <div
      {...rest}
      ref={merged}
      role="group"
      aria-label={label}
      className={cx("anwyn-flow", className)}
      data-anwyn-theme={theme}
      data-anwyn-direction={way}
      data-anwyn-narrow={isNarrow ? "" : undefined}
      data-anwyn-joining={joining ? "" : undefined}
    >
      <div ref={stage} className="anwyn-flow-stage">
        <div ref={layer} className="anwyn-flow-layer">
          <svg className="anwyn-flow-lines" aria-hidden="true">
            <defs>
              <marker
                id={arrow}
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="8"
                markerHeight="8"
                orient="auto-start-reverse"
              >
                <path
                  d="M1.500 1 7 4 1.500 7"
                  fill="none"
                  stroke="context-stroke"
                  strokeWidth="1.300"
                  strokeLinecap="round"
                />
              </marker>
            </defs>
            {drawn.map(({ key, d, line }) => (
              <LinePath key={key} d={d} arrow={arrow} isActive={line.active === true} />
            ))}
            {loose && joining?.to ? (
              <path
                className="anwyn-flow-loose"
                d={curve(startOf(loose, isRight), joining.to, isRight).d}
                markerEnd={`url(#${arrow})`}
              />
            ) : null}
          </svg>
          {steps.map((step) => {
            const { x, y } = boxes.get(step.id) ?? { x: 0, y: 0 };
            const next = leads.get(step.id) ?? [];
            return (
              <StepView
                key={step.id}
                step={step}
                x={x}
                y={y}
                acts={acts}
                name={step.status ? `${step.title}, ${labels.status[step.status]}` : step.title}
                about={next.length ? labels.goesTo(next.join(", ")) : ""}
                joinLabel={onJoin ? labels.join(step.title) : null}
                removeLabel={onRemoveStep ? labels.remove(step.title) : null}
                isMovable={onMove !== undefined}
                isPressable={onStepPress !== undefined}
                isTarget={joining !== null && can(joining.from, step.id)}
                renderStep={renderStep}
              />
            );
          })}
          {drawn.map(({ key, middle, line }) =>
            line.label || onRemoveLine ? (
              <LineMiddle
                key={key}
                line={line}
                x={middle.x}
                y={middle.y}
                removeLabel={onRemoveLine ? labels.removeLine(titleOf(line.from), titleOf(line.to)) : null}
                remove={cut}
              />
            ) : null,
          )}
        </div>
      </div>
      <div className="anwyn-flow-tools">
        <button type="button" aria-label={labels.zoomOut} onClick={() => sight.current?.zoomBy(1 / 1.3)}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3.500 8h9" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" aria-label={labels.zoomIn} onClick={() => sight.current?.zoomBy(1.3)}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3.500 8h9M8 3.500v9" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" aria-label={labels.fit} onClick={() => sight.current?.showAll()}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <p role="status" style={srOnly}>
        {said}
      </p>
    </div>
  );
}
