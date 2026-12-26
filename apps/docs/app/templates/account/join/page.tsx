import type { Metadata } from "next";
import { Suspense } from "react";
import { Join } from "@/account/join";

export const metadata: Metadata = { title: "Your invite" };

export default function JoinPage() {
  return (
    <Suspense>
      <Join />
    </Suspense>
  );
}
