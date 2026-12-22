import globalJsdom from "global-jsdom";
import { installStubs } from "./stubs";

globalJsdom(undefined, { url: "http://localhost/", pretendToBeVisual: true });
// jsdom's elements only take jsdom's own of these, not Node's.
globalThis.FormData = window.FormData;
globalThis.AbortController = window.AbortController;
installStubs();
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
