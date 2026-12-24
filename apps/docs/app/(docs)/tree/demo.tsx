"use client";

import Image from "next/image";
import { useState, type ReactElement } from "react";
import { Tree, type TreeItem } from "anwyn/tree";
import "anwyn/tree.css";
import { photos, site, texts } from "./site";

/** An item, and the names of the folders it's in. */
function findIn(
  items: readonly TreeItem[],
  id: string,
  path: string[] = [],
): { item: TreeItem; path: string[] } | null {
  for (const item of items) {
    if (item.id === id) return { item, path };
    const inside = findIn(item.items ?? [], id, [...path, item.name]);
    if (inside) return inside;
  }
  return null;
}

function Contents({ item }: { item: TreeItem }): ReactElement {
  if (item.items) {
    const count = item.items.length;
    return (
      <p className="text-muted">
        {count === 0 ? "Nothing in here yet." : `${count} ${count === 1 ? "file" : "files"} in this folder.`}
      </p>
    );
  }
  const photo = photos[item.id];
  if (photo) {
    return (
      <Image src={photo} alt="" width={640} height={440} className="aspect-[16/11] w-full rounded-xl object-cover" />
    );
  }
  return <pre className="overflow-x-auto font-mono text-[13px] leading-6 text-foreground/80">{texts[item.id]}</pre>;
}

export function TreeDemo(): ReactElement {
  const [items, setItems] = useState(site);
  const [chosen, setChosen] = useState("sea");
  const found = findIn(items, chosen);

  return (
    <div className="mt-12 grid overflow-hidden rounded-3xl border border-rule sm:grid-cols-[5fr_6fr]">
      <div className="p-3 max-sm:border-b sm:min-h-[24rem] sm:border-r border-rule">
        <Tree
          label="The guest house's website"
          items={items}
          onMove={setItems}
          defaultOpen={["rooms"]}
          selected={chosen}
          onSelect={(item) => setChosen(item.id)}
        />
      </div>
      {found ? (
        <div className="min-w-0 p-5 text-sm max-sm:min-h-[19rem] sm:p-6">
          <p className="mb-5 text-muted [overflow-wrap:anywhere]">
            {found.path.map((folder) => `${folder} / `)}
            <span className="font-medium text-foreground">{found.item.name}</span>
          </p>
          <Contents item={found.item} />
        </div>
      ) : null}
    </div>
  );
}
