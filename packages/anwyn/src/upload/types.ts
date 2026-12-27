import type { ComponentPropsWithRef } from "react";
import type { Theme } from "../internal/media";

export type UploadStatus = "waiting" | "uploading" | "done" | "failed";
export type UploadRefusal = "type" | "size" | "count";

export interface UploadItem {
  id: string;
  file: File;
  status: UploadStatus;
  /** From 0 to 1. */
  progress: number;
}

export interface UploadTools {
  /** Aborted when the file is cancelled or removed, or the component goes. */
  signal: AbortSignal;
  /** Say how far along it is, from 0 to 1. */
  progress: (fraction: number) => void;
}

export interface UploadLabels {
  /** On the button. Default "Choose files", or "Choose a file" when it takes one. */
  choose: string;
  list: string;
  waiting: string;
  uploading: string;
  done: string;
  failed: string;
  retry: string;
  cancel: string;
  remove: string;
  /** Why a file was refused. */
  type: string;
  size: string;
  count: string;
  added: (count: number) => string;
}

export interface UploadProps extends Omit<ComponentPropsWithRef<"div">, "children" | "onChange"> {
  /** Sends one file. Resolve when it has arrived, reject to offer another try. */
  onUpload: (file: File, tools: UploadTools) => Promise<void>;
  /** What the sheet says, and the file input's name for screen readers. */
  label: string;
  /** A quieter second line, such as what is taken. */
  hint?: string;
  /** As on a file input, such as "image/*,.pdf". */
  accept?: string;
  /** Default true. When false, a new file takes the old one's place. */
  multiple?: boolean;
  /** In bytes, per file. */
  maxSize?: number;
  maxFiles?: number;
  /** Called with the files it holds whenever they or their progress change. */
  onItemsChange?: (items: readonly UploadItem[]) => void;
  /** The file input's name, so the files go with a form. */
  name?: string;
  labels?: Partial<UploadLabels>;
  /** Which palette it uses. "auto" follows your site's own switch, or else the visitor's system setting. Default "auto". */
  theme?: Theme;
}
