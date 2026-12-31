import { demo } from "./demo";
import type { AccountApi } from "./types";

/**
 * The backend in use. This one is pretend and keeps everything in the visitor's browser. Put your own here: an object with
 * the functions in `AccountApi`. Then delete `demo.ts`, `demo-panel.tsx` and the `pay` page.
 */
export const api: AccountApi = demo;
