import { useRef, useState, type ReactElement } from "react";
import { both } from "../internal/both";
import { cx } from "../internal/cx";
import { useDomId } from "../internal/dom-id";
import { FieldMessage } from "../internal/field-message";
import { useMediaQuery } from "../internal/media";
import { useMergedRefs } from "../internal/ref";
import { useNudge } from "../internal/use-nudge";
import { Field } from "./field";
import { linkAt } from "./form";
import { words } from "./labels";
import { LinkPanel, type Linking } from "./link-panel";
import { isCaret, isSame, sizeOf, spanOf } from "./model";
import { Toolbar, type Stand } from "./toolbar";
import { traceSpan } from "./trace";
import type { EditorProps } from "./types";
import { useEditor, useFieldset } from "./use-editor";

/** A text with bold words, lists and links, that gives out the least HTML there can be. */
export function Editor({
  label,
  value,
  defaultValue,
  onValueChange,
  allow,
  placeholder,
  tools = "top",
  name,
  required = false,
  disabled = false,
  readOnly = false,
  maxLength,
  hint,
  error,
  labels: ownLabels,
  theme = "auto",
  id: ownId,
  className,
  ref,
  onFocus,
  onBlur,
  "aria-describedby": describedBy,
  ...rest
}: EditorProps): ReactElement {
  const madeId = useDomId("anwyn-editor");
  const id = ownId ?? madeId;
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const setRoot = useMergedRefs(ref, root);
  const labels = { ...words, ...ownLabels };
  const isFieldsetOff = useFieldset(root);
  const isOff = disabled || isFieldsetOff;
  const isLocked = isOff || readOnly;

  const [linking, setLinking] = useState<Linking | null>(null);
  /** The link whose panel was sent away, until the caret has left it. */
  const [sent, setSent] = useState<string | null>(null);
  /** Where the focus is, and whether a selection is still being drawn out. */
  const [focus, setFocus] = useState<"text" | "beside" | null>(null);
  const [isPressing, setPressing] = useState(false);

  const openLink = (): void => {
    const { doc, sel } = core.look();
    if (doc[sel.focus.block].kind === "code") return;
    const found = isCaret(sel) ? linkAt(doc, sel.focus) : null;
    const span = spanOf(sel);
    const inside = found ?? (isCaret(sel) ? null : linkAt(doc, { block: span.from.block, at: span.from.at + 1 }));
    setLinking({
      ...(found ?? { ...span, link: inside && !isSame(span.from, span.to) ? inside.link : null }),
      isEditing: true,
      doc,
    });
  };
  const { core, look, held, isMissing, setMissing, first } = useEditor({
    ...{ text, bar, value, defaultValue, onValueChange, allow, maxLength, isLocked },
    onLink: openLink,
  });
  const { doc, sel } = look;
  // It belongs to the words that were selected, wherever they've gone.
  if (linking && linking.doc !== doc)
    setLinking({ ...linking, ...traceSpan(linking, linking.doc, doc, sel.focus), doc });

  const under = isCaret(sel) && !isLocked ? linkAt(doc, sel.focus) : null;
  const key = under && `${under.from.block},${under.from.at},${under.link}`;
  if (sent !== null && sent !== key) setSent(null);
  const shown = linking ?? (under && focus !== null && sent !== key ? { ...under, isEditing: false, doc } : null);
  if (linking && isLocked) setLinking(null);

  const isTouch = useMediaQuery("(pointer: coarse)");
  const stand: Stand = isTouch && focus !== null && !isLocked ? "dock" : tools === "bubble" ? "bubble" : "row";
  const isBubbleOpen = !isTouch && focus !== null && !isCaret(sel) && !isPressing && !linking && !isLocked;
  const isOpen = stand === "dock" ? focus === "text" : stand === "row" || isBubbleOpen;

  const missing = required && look.html === "" ? labels.required : "";
  const fault = [error, isMissing ? missing : null].find(Boolean);
  const wrong = look.isFull ? labels.full : fault;
  useNudge(box, wrong);
  const isEmpty = doc.length === 1 && doc[0].kind === "p" && sizeOf(doc[0]) === 0;

  return (
    <div
      {...rest}
      ref={setRoot}
      id={id}
      className={cx("anwyn-editor", className)}
      data-anwyn-theme={theme}
      onFocus={both(onFocus, (event) => setFocus(event.target.id === `${id}-text` ? "text" : "beside"))}
      onBlur={both(onBlur, (event) => {
        // When the window loses the focus, the field will have it again.
        if (event.target === document.activeElement || event.currentTarget.contains(event.relatedTarget)) return;
        setFocus(null);
        setLinking(null);
      })}
    >
      <div
        ref={box}
        className="anwyn-editor-box"
        data-anwyn-invalid={wrong ? "" : undefined}
        data-anwyn-disabled={isOff ? "" : undefined}
      >
        <div
          id={`${id}-label`}
          className="anwyn-editor-label"
          onMouseDown={(event) => {
            event.preventDefault();
            if (!isOff) core.focus();
          }}
        >
          {label}
        </div>
        {tools === "none" || readOnly ? null : (
          <div className="anwyn-editor-seat" data-anwyn-stand={tools}>
            <Toolbar {...{ id, core, look, labels, label, stand, isOpen, isOff, bar, text }} onLink={openLink} />
          </div>
        )}
        <div
          ref={text}
          id={`${id}-text`}
          className="anwyn-editor-text"
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${id}-label`}
          aria-describedby={cx(describedBy, wrong ? `${id}-error` : hint ? `${id}-hint` : null) || undefined}
          aria-invalid={fault ? true : undefined}
          aria-required={required || undefined}
          aria-disabled={isOff || undefined}
          aria-readonly={readOnly || undefined}
          aria-placeholder={placeholder}
          data-anwyn-field={name}
          data-anwyn-placeholder={isEmpty ? placeholder : undefined}
          contentEditable={!isLocked}
          tabIndex={isOff ? undefined : 0}
          translate="no"
          suppressContentEditableWarning
          suppressHydrationWarning
          dangerouslySetInnerHTML={first}
          onPointerDown={() => {
            setPressing(true);
            const end = (): void => {
              setPressing(false);
              window.removeEventListener("pointerup", end);
              window.removeEventListener("pointercancel", end);
            };
            window.addEventListener("pointerup", end);
            window.addEventListener("pointercancel", end);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !shown) return;
            event.preventDefault();
            event.stopPropagation(); // a dialog around it stays open
            setSent(key);
            setLinking(null);
          }}
        />
        {shown ? (
          <LinkPanel
            key={shown.isEditing ? "edit" : "view"}
            {...{ core, labels, text }}
            linking={shown}
            onEdit={openLink}
            onClose={() => {
              setLinking(null);
              setSent(key);
            }}
          />
        ) : null}
        <span className="anwyn-editor-ring" aria-hidden="true" />
      </div>
      {name ? (
        <Field
          {...{ held, name, required, disabled, missing }}
          onMissing={(isFirst) => {
            setMissing(true);
            if (isFirst) core.focus();
          }}
        />
      ) : null}
      <FieldMessage prefix="anwyn-editor" id={id} hint={hint} error={wrong} />
    </div>
  );
}
