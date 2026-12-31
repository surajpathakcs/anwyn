import type { ReactNode } from "react";
import { app, invoices, settings } from "./base";

const icon = (d: string): ReactNode => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d={d} strokeLinejoin="round" />
  </svg>
);
export const searchIcon = icon("M7 11.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9ZM10.500 10.500l3 3");

export interface Page {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
}
/** The menu at the side. The command menu lists the same pages. */
export const work: Page[] = [
  {
    id: "overview",
    label: "Overview",
    href: app,
    icon: icon("M2.500 7.500 8 3l5.500 4.500V13h-11ZM6.500 13V9.500h3V13"),
  },
  {
    id: "invoices",
    label: "Invoices",
    href: invoices,
    icon: icon("M4 2.500h8v11l-2-1.200-2 1.200-2-1.200-2 1.200ZM6.500 6h3M6.500 8.500h3"),
  },
];
export const setup: Page[] = [
  {
    id: "profile",
    label: "Profile",
    href: settings,
    icon: icon(
      "M8 8a2.750 2.750 0 1 0 0-5.500A2.750 2.750 0 0 0 8 8ZM3 13.500c.5-2.500 2.500-3.500 5-3.500s4.500 1 5 3.500",
    ),
  },
  {
    id: "team",
    label: "Team",
    href: `${settings}/team`,
    icon: icon(
      "M6 7.500a2.250 2.250 0 1 0 0-4.500 2.250 2.250 0 0 0 0 4.500ZM1.800 13c.3-2.300 1.900-3.300 4.200-3.300s3.900 1 4.200 3.300M10.500 3.300a2.100 2.100 0 0 1 0 4M12 10c1.300.4 2 1.400 2.200 3",
    ),
  },
  {
    id: "billing",
    label: "Billing",
    href: `${settings}/billing`,
    icon: icon(
      "M2 4.500A1.500 1.500 0 0 1 3.500 3h9A1.500 1.500 0 0 1 14 4.500v7a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 2 11.500ZM2 6.500h12M4.500 10H7",
    ),
  },
  {
    id: "keys",
    label: "API keys",
    href: `${settings}/keys`,
    icon: icon("M5.500 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM7.700 7.800 13 2.500M10.500 5l2 2"),
  },
];
