import type { ReactElement } from "react";

/** Facts about a page in the form search engines read, as https://schema.org has them. */
export function FactsForSearch({ facts }: { facts: object }): ReactElement {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", ...facts }).replaceAll("<", "\\u003c"),
      }}
    />
  );
}
