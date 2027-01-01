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
  metadataBase: new URL("https://anwyn.surajpathak.com"),
  title: { default: "Anwyn: React components for real products", template: "%s · Anwyn" },
  description:
    "React components for real products, with loading, errors and empty states already designed. By Suraj Pathak.",
  // Each page's own title and description are filled in, and the picture is app/opengraph-image.jpg.
  openGraph: { siteName: "Anwyn", type: "website" },
  twitter: { card: "summary_large_image" },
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
