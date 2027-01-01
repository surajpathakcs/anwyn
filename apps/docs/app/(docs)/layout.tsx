import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { SiteSearch } from "@/components/site-search";

/** The same pages answer at other addresses too. This one is theirs. */
export const metadata: Metadata = { alternates: { canonical: "./" } };

export default function DocsLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteSearch>
      <span data-docs="" hidden />
      <Shell>{children}</Shell>
    </SiteSearch>
  );
}
