import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { themeScript } from "@/components/site-theme/script";
import "./globals.css";
import "@/components/blueprint/blueprint.css";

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
  description:
    "React components for real products, with loading, errors and empty states already designed. By Suraj Pathak.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below may have put a theme on <html> before React arrives.
    <html
      lang="en-GB"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
