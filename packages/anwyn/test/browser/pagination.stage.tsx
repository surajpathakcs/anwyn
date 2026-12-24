import type { ReactNode } from "react";
import { Pagination } from "../../dist/pagination.js";

interface StageProps {
  pages?: number;
  rtl?: boolean;
  row?: boolean;
  links?: boolean;
  /** Every page takes this long (ms), and page 13 never comes. */
  slow?: number;
}

export function Stage({ pages = 40, rtl = false, row = false, links = false, slow }: StageProps): ReactNode {
  const load = (page: number): Promise<void> =>
    new Promise((done, fail) => setTimeout(() => (page === 13 ? fail(new Error("lost")) : done()), slow));
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ display: row ? "flex" : "block", justifyContent: "space-between" }}>
      {row ? <span>Guests</span> : null}
      <Pagination
        pages={pages}
        hrefFor={links ? (page) => `#page-${page}` : undefined}
        onPageChange={slow === undefined ? undefined : load}
      />
    </div>
  );
}
