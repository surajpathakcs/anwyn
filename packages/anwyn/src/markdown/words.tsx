import { Fragment, memo, type ReactElement, type ReactNode } from "react";
import { isAway } from "./address";
import { readInline, type Inline, type Targets } from "./inline";
import type { MarkdownLabels, MarkdownProps } from "./types";

/** What every part needs to know. */
export interface Ways extends Pick<MarkdownProps, "renderCode" | "renderLink"> {
  images: NonNullable<MarkdownProps["images"]>;
  top: number;
  says: MarkdownLabels;
  targets: Targets;
}

// Kept as they are once shown, so a word fades in only once.
const Word = memo(function Word({ text }: { text: string }): ReactElement {
  return <span className="anwyn-markdown-word">{text}</span>;
});

const inWords = (text: string): ReactNode =>
  (text.match(/\s*\S+\s*|\s+/g) ?? []).map((word, i) => <Word key={i} text={word} />);

function Link({ href, title, children, ways }: { href: string; title?: string; children: ReactNode; ways: Ways }) {
  const own = ways.renderLink?.({ href, title, children });
  if (own !== undefined) return <>{own}</>;
  // An answer is no reason to lose the page you asked on.
  const away = isAway(href) ? { target: "_blank", rel: "noopener noreferrer nofollow" } : undefined;
  return (
    <a href={href} title={title} {...away}>
      {children}
    </a>
  );
}

function draw(list: readonly Inline[], ways: Ways, fresh: boolean): ReactNode {
  return list.map((part, i) => {
    if (typeof part === "string") return <Fragment key={i}>{fresh ? inWords(part) : part}</Fragment>;
    switch (part.t) {
      case "br":
        return <br key={i} />;
      case "code":
        return (
          <code key={i} className="anwyn-markdown-code">
            {part.v}
          </code>
        );
      case "a":
        return (
          <Link key={i} href={part.href} title={part.title} ways={ways}>
            {draw(part.c, ways, fresh)}
          </Link>
        );
      case "img": {
        const { src, alt, title } = part;
        const may = typeof ways.images === "function" ? ways.images(src) : ways.images;
        if (may) return <img key={i} src={src} alt={alt} title={title} loading="lazy" decoding="async" />;
        return (
          <Link key={i} href={src} title={title} ways={ways}>
            {alt || src}
          </Link>
        );
      }
      default: {
        const Tag = part.t;
        return <Tag key={i}>{draw(part.c, ways, fresh)}</Tag>;
      }
    }
  });
}

interface WordsProps {
  text: string;
  ways: Ways;
  /** More of it is coming. */
  live?: boolean;
  /** It came while you watched, so its words fade in. */
  fresh?: boolean;
}

export function Words({ text, ways, live = false, fresh = false }: WordsProps): ReactElement {
  return <>{draw(readInline(text, ways.targets, live), ways, fresh)}</>;
}
