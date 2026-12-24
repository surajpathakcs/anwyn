import type { ReactNode } from "react";
import { Resizable, ResizablePanel } from "../../dist/resizable.js";

const words = "Four rooms, one long table and a stove that is never out. ".repeat(6);

/** Folders beside a letter over its reply, which is in an iframe, so two edges cross. */
export function Stage({ rtl = false, min = 15 }: { rtl?: boolean; min?: number | string }): ReactNode {
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ height: 320 }}>
      <Resizable>
        <ResizablePanel label="Folders" defaultSize={30} min={min} collapsible>
          {words}
        </ResizablePanel>
        <ResizablePanel label="Letters" min={min}>
          <Resizable direction="column">
            <ResizablePanel label="Letter">{words}</ResizablePanel>
            <ResizablePanel label="Reply">
              <iframe title="Reply" srcDoc="<p>Dear Morag</p>" style={{ width: "100%", height: "95%", border: 0 }} />
            </ResizablePanel>
          </Resizable>
        </ResizablePanel>
      </Resizable>
    </div>
  );
}
