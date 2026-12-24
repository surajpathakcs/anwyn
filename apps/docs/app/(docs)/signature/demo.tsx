"use client";

import { useState } from "react";
import { Signature, type SignatureValue } from "anwyn/signature";
import "anwyn/signature.css";

export function SignatureDemo() {
  const [signature, setSignature] = useState<SignatureValue | null>(null);
  return (
    <form
      className="border-rule mx-auto mt-12 grid max-w-md gap-4 rounded-3xl border p-5 sm:p-7"
      onSubmit={(event) => event.preventDefault()}
      onReset={() => setSignature(null)}
    >
      <p className="text-foreground text-xl font-medium text-balance">The guest book&apos;s rules</p>
      <p className="text-muted">Boots off at the door, gates shut behind you, and quiet after ten.</p>
      <Signature label="I will keep them" name="signature" required onChange={setSignature} />
      <div className="border-rule border-t pt-4 text-sm">
        <p className="text-muted">
          {signature ? `As it would be stored, ${signature.svg.length} characters` : "Sign to see what is stored"}
        </p>
        {signature ? (
          <div
            className="text-foreground mt-2 [&>svg]:max-h-16 [&>svg]:w-full"
            // The piece writes this itself, with anything typed escaped.
            dangerouslySetInnerHTML={{ __html: signature.svg }}
          />
        ) : null}
      </div>
    </form>
  );
}
