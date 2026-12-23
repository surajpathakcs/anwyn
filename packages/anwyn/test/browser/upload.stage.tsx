import type { ReactElement } from "react";
import { Upload, type UploadTools } from "../../dist/upload.js";

const send = (_: File, { progress }: UploadTools): Promise<void> => {
  progress(1);
  return Promise.resolve();
};

export function Stage(): ReactElement {
  return <Upload label="Send photos" accept=".txt" onUpload={send} />;
}
