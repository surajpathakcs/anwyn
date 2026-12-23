import Link from "next/link";
import { SiteThemeSwitch } from "@/components/site-theme";
import { SearchButton, SiteSearch } from "@/components/site-search";

export default function DocsLayout({ children }: LayoutProps<"/">) {
  return (
    <SiteSearch>
      {/* As wide as the page beneath it. */}
      <header className="mx-auto flex w-full max-w-[52rem] items-center gap-4 has-[~main[data-wide]]:max-w-6xl justify-between px-6 py-8">
        <Link href="/" className="text-[15px] font-medium tracking-tight">
          Anwyn
        </Link>
        <nav className="flex items-center gap-4 text-sm text-muted sm:gap-6">
          <SearchButton className="cursor-pointer transition-colors hover:text-foreground">Search</SearchButton>
          <Link href="/" className="transition-colors hover:text-foreground max-sm:hidden">
            Components
          </Link>
          <Link href="/sections" className="transition-colors hover:text-foreground">
            Sections
          </Link>
          <a
            href="https://github.com/surajpathakcs/anwyn"
            className="max-sm:hidden transition-colors hover:text-foreground"
          >
            GitHub
          </a>
          <SiteThemeSwitch />
        </nav>
      </header>
      {children}
    </SiteSearch>
  );
}
