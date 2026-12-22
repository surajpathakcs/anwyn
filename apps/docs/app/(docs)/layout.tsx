import Link from "next/link";

export default function DocsLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-[52rem] items-center justify-between px-6 py-8">
        <Link href="/" className="text-[15px] font-medium tracking-tight">
          Anwyn
        </Link>
        <nav className="flex gap-6 text-sm text-muted">
          <Link href="/" className="transition-colors hover:text-foreground">
            Components
          </Link>
          <a href="https://github.com/surajpathakcs/anwyn" className="transition-colors hover:text-foreground">
            GitHub
          </a>
        </nav>
      </header>
      {children}
    </>
  );
}
