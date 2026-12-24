import type { ReactNode } from "react";
import { Signature } from "../../dist/signature.js";

export function Stage(): ReactNode {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Signature label="Guest signature" name="signature" required />
      <button type="reset">Start again</button>
    </form>
  );
}
