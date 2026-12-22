import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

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
            <Link href="/reading-line" className="transition-colors hover:text-foreground">
              Reading line
            </Link>
            <Link href="/rose" className="transition-colors hover:text-foreground">
              Rose
            </Link>
            <Link href="/holo-card" className="transition-colors hover:text-foreground">
              Holo card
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
