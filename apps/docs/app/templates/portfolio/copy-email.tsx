"use client";

import { Button } from "anwyn/button";
import "anwyn/button.css";

export function CopyEmail({ email }: { email: string }) {
  return (
    <Button
      variant="soft"
      onClick={() => navigator.clipboard.writeText(email)}
      labels={{ done: "Email address copied" }}
    >
      Copy address
    </Button>
  );
}
