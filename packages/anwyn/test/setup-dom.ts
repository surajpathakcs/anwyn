import globalJsdom from "global-jsdom";
import { installStubs } from "./stubs";

globalJsdom(undefined, { url: "http://localhost/", pretendToBeVisual: true });
installStubs();
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
