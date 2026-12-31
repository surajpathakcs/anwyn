import { Suspense } from "react";
import type { Metadata } from "next";
import { Pay } from "@/account/pay";

export const metadata: Metadata = { title: "Payment" };

export default function PayPage() {
  return (
    <Suspense>
      <Pay />
    </Suspense>
  );
}
