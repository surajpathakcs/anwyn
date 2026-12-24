import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { StepContext, type FormShared } from "./context";
import { FormStep } from "./step";
import { Summary } from "./summary";

const flat = (node: ReactNode): ReactNode[] =>
  Children.toArray(node).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? flat(child.props.children) : [child],
  );

const isStep = (node: ReactNode): node is ReactElement => isValidElement(node) && node.type === FormStep;

/** The steps among the children. One alone is only a group of fields. */
export function stepsIn(children: ReactNode): ReactElement[] {
  const found = flat(children).filter(isStep);
  return found.length > 1 ? found : [];
}

interface LayoutProps {
  children: ReactNode;
  steps: readonly ReactElement[];
  at: number;
  shared: FormShared;
  /** No FormButton is showing the line, so it goes at the end. */
  alone: boolean;
  next: () => void;
}

/** The fields as they were given, or the count, the steps and the way between them. */
export function Layout({ children, steps, at, shared, alone, next }: LayoutProps): ReactElement {
  const { labels } = shared;
  const line = <Summary status={shared.status} labels={labels} items={shared.items} go={shared.go} />;
  if (!steps.length) {
    return (
      <>
        {children}
        {alone ? line : null}
      </>
    );
  }

  const all = flat(children);
  const start = all.findIndex(isStep);
  const last = at === steps.length - 1;
  return (
    <>
      {all.slice(0, start)}
      <div className="anwyn-form-count">
        <span aria-live="polite">{labels.step(at + 1, steps.length)}</span>
        <span className="anwyn-form-line" aria-hidden="true">
          <span style={{ scale: `${(at + 1) / steps.length} 1` }} />
        </span>
      </div>
      <div className="anwyn-form-steps">
        {steps.map((step, i) => (
          <StepContext key={step.key} value={{ shown: i === at, first: i === 0 }}>
            {step}
          </StepContext>
        ))}
      </div>
      {all.slice(start).filter((child) => !isStep(child))}
      {!last || alone ? line : null}
      {!last ? (
        <div className="anwyn-form-row">
          {at > 0 ? (
            <button type="button" className="anwyn-form-back" onClick={shared.back}>
              {labels.back}
            </button>
          ) : null}
          <button type="button" className="anwyn-form-button" onClick={next}>
            {labels.next}
          </button>
        </div>
      ) : null}
    </>
  );
}
