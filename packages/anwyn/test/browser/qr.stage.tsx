import type { ReactNode } from "react";
import { QR, type QRProps } from "../../dist/qr.js";

/** One code, as large as it's asked to be, on a page of its own. */
export function Stage({ size = 360, ...props }: Partial<QRProps> & { size?: number }): ReactNode {
  return (
    <div style={{ padding: 24 }}>
      <QR value="https://example.com" {...props} style={{ width: size }} />
    </div>
  );
}
