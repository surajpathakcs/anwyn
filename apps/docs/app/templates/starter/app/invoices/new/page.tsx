import { Suspense } from "react";
import type { Metadata } from "next";
import { Inside } from "@/starter/inside";
import { NewInvoice } from "@/starter/new-invoice";

export const metadata: Metadata = { title: "New invoice" };

export default function NewInvoicePage() {
  return (
    <Inside>
      {/* It reads the address, which is only known once someone opens the page. */}
      <Suspense>
        <NewInvoice />
      </Suspense>
    </Inside>
  );
}
