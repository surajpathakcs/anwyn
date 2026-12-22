import globalJsdom from "global-jsdom";
import { installStubs } from "./stubs";

globalJsdom(undefined, { url: "http://localhost/", pretendToBeVisual: true });
// React hands a form to FormData, and Node's own refuses a jsdom form.
globalThis.FormData = window.FormData;
installStubs();
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
