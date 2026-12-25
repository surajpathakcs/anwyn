import { Shell } from "@/components/shell";
import { SiteSearch } from "@/components/site-search";

export default function DocsLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteSearch>
      <Shell>{children}</Shell>
    </SiteSearch>
  );
}
