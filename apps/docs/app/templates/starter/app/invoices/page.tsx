import { Suspense } from "react";
import type { Metadata } from "next";
import { Inside } from "@/starter/inside";
import { Invoices } from "@/starter/invoices";

export const metadata: Metadata = { title: "Invoices" };

export default function InvoicesPage() {
  return (
    <Inside>
      {/* It reads the address, which is only known once someone opens the page. */}
      <Suspense>
        <Invoices />
      </Suspense>
    </Inside>
  );
}
