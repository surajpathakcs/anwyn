import { memo, useRef, useState, type ReactElement } from "react";
import { useEdges } from "../internal/use-edges";
import type { Block as Made, Entry } from "./blocks";
import { CodeBlock } from "./code-block";
import { useScrolls } from "./use-scrolls";
import { Words, type Ways } from "./words";

interface PartProps<Part = Made> {
  block: Part;
  ways: Ways;
  live: boolean;
  fresh: boolean;
}
type Of<T extends Made["t"]> = PartProps<Extract<Made, { t: T }>>;

function Table({ block, ways, live, fresh }: Of<"table">): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const scrolls = useScrolls(scroller, block.source);
  useEdges(scroller, block.head.length);
  const cell = (text: string, last: boolean): ReactElement => (
    <Words text={text} ways={ways} live={live && last} fresh={fresh} />
  );
  return (
    <div
      ref={scroller}
      className="anwyn-markdown-table"
      tabIndex={scrolls ? 0 : undefined}
      role={scrolls ? "region" : undefined}
      aria-label={scrolls ? ways.says.table : undefined}
    >
      <table>
        <thead>
          <tr>
            {block.head.map((text, n) => (
              <th key={n} scope="col" data-align={block.align[n]}>
                {cell(text, false)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, i) => (
            <tr key={i}>
              {row.map((text, n) => (
                <td key={n} data-align={block.align[n]}>
                  {cell(text, i === block.rows.length - 1)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function List({ block, ways, live, fresh }: Of<"list">): ReactElement {
  const Tag = block.start === null ? "ul" : "ol";
  const item = ({ task, blocks }: Entry, i: number): ReactElement => {
    const last = live && i === block.items.length - 1;
    return (
      <li key={i} data-task={task === undefined ? undefined : ""}>
        {task === undefined ? null : (
          <input type="checkbox" checked={task} disabled aria-label={task ? ways.says.done : ways.says.todo} />
        )}
        {task === undefined ? inside(blocks, last) : <div>{inside(blocks, last)}</div>}
      </li>
    );
  };
  const inside = (blocks: readonly Made[], last: boolean): ReactElement[] =>
    blocks.map((each, n) => {
      const props = { ways, live: last && n === blocks.length - 1, fresh };
      return each.t === "p" && !block.loose ? (
        <Words key={n} text={each.text} {...props} />
      ) : (
        <Part key={n} block={each} {...props} />
      );
    });
  return <Tag start={block.start === null || block.start === 1 ? undefined : block.start}>{block.items.map(item)}</Tag>;
}

function Part({ block, ways, live, fresh }: PartProps): ReactElement | null {
  const words = { ways, live, fresh };
  switch (block.t) {
    case "p":
      return (
        <p dir="auto">
          <Words text={block.text} {...words} />
        </p>
      );
    case "h": {
      const Tag = `h${String(Math.min(6, ways.top + block.level - 1))}` as "h1";
      return (
        <Tag dir="auto" data-level={block.level}>
          <Words text={block.text} {...words} />
        </Tag>
      );
    }
    case "hr":
      return <hr />;
    case "code": {
      const { code, lang } = block;
      const own = ways.renderCode?.({ code, lang, done: block.done || !live });
      return own === undefined ? <CodeBlock code={code} lang={lang} says={ways.says} /> : <>{own}</>;
    }
    case "quote":
      return (
        <blockquote>
          {block.blocks.map((each, i) => (
            <Part key={i} block={each} ways={ways} live={live && i === block.blocks.length - 1} fresh={fresh} />
          ))}
        </blockquote>
      );
    case "table":
      return <Table block={block} {...words} />;
    case "list":
      return <List block={block} {...words} />;
  }
}

/** A part of the text. What's above the end doesn't change, so it isn't drawn again while the rest arrives. */
export const Block = memo(
  function Block({ block, ways, live }: Omit<PartProps, "fresh">): ReactElement {
    // Once its words came one by one they stay so, or they would all be new again.
    const [fresh, setFresh] = useState(live);
    if (live && !fresh) setFresh(true);
    return <Part block={block} ways={ways} live={live} fresh={fresh} />;
  },
  (was, is) => was.live === is.live && was.ways === is.ways && was.block.source === is.block.source,
);
