import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./_site/blueprint/blueprint.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Anwyn", template: "%s · Anwyn" },
  description: "A tiny UI library of quiet, crafted effects for React, by Suraj Pathak.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="mx-auto flex w-full max-w-[52rem] items-center justify-between px-6 py-8">
          <Link href="/" className="text-[15px] font-medium tracking-tight">
            Anwyn
          </Link>
          <nav className="flex gap-6 text-sm text-muted">
            <Link href="/" className="transition-colors hover:text-foreground">
              Components
            </Link>
            <Link href="/lab" className="transition-colors hover:text-foreground">
              Lab
            </Link>
            <a href="https://github.com/surajpathakcs/anwyn" className="transition-colors hover:text-foreground">
              GitHub
            </a>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
