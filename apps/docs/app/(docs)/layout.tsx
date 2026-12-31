import { Shell } from "@/components/shell";
import { SiteSearch } from "@/components/site-search";

export default function DocsLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteSearch>
      <span data-docs="" hidden />
      <Shell>{children}</Shell>
    </SiteSearch>
  );
}
