import { Suspense } from "react";
import type { Metadata } from "next";
import { Customers } from "@/dashboard/customers";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    // It reads the address, which is only known once someone opens the page.
    <Suspense>
      <Customers />
    </Suspense>
  );
}
