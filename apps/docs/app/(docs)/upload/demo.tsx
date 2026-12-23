"use client";

import { useRef, type ReactElement } from "react";
import { Upload, type UploadTools } from "anwyn/upload";
import "anwyn/upload.css";

/** A pretend upload. The first file of the visit fails once, to show the way back. */
function usePretendUpload() {
  const stumbled = useRef<File | null>(null);
  return (file: File, { signal, progress }: UploadTools): Promise<void> =>
    new Promise((resolve, reject) => {
      const fails = stumbled.current === null;
      if (fails) stumbled.current = file;
      const pace = 0.04 + Math.random() * 0.06;
      let at = 0;
      const timer = window.setInterval(() => {
        at += pace;
        progress(at);
        if (at < (fails ? 0.6 : 1)) return;
        window.clearInterval(timer);
        if (fails) reject(new Error("The line dropped"));
        else resolve();
      }, 160);
      signal.addEventListener("abort", () => window.clearInterval(timer));
    });
}

export function UploadDemo(): ReactElement {
  const onUpload = usePretendUpload();
  return (
    <div style={{ maxWidth: "36rem", marginInline: "auto" }}>
      <Upload
        label="Send us your holiday photos"
        hint="Drop, paste or choose. Pictures up to 20 MB each."
        accept="image/*"
        maxSize={20_000_000}
        maxFiles={12}
        onUpload={onUpload}
      />
    </div>
  );
}
