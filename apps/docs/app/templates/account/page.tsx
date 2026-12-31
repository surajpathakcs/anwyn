import { Suspense } from "react";
import { Start } from "@/account/start";

export default function StartPage() {
  return (
    <Suspense>
      <Start />
    </Suspense>
  );
}
