"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { groups, pieceOf } from "@/content/groups";

const item = "block rounded-md px-3 py-1.5 leading-5 transition-colors";
const plain = "text-muted hover:text-foreground";
const current = "bg-accent/10 font-medium text-foreground";

const guides = [
  { href: "/start", name: "Get started" },
  { href: "/connect", name: "Connect it" },
  { href: "/dashboard", name: "Dashboard" },
  { href: "/account", name: "Sign-up to paid" },
  { href: "/templates", name: "Templates" },
  { href: "/quality", name: "How it's checked" },
  { href: "/components", name: "All components" },
];

/** Every page about the library: the guides, then every piece under the job it does. */
export function PieceNav({ onGo }: { onGo?: () => void }) {
  const path = usePathname();
  const here = useRef<HTMLAnchorElement>(null);
  // Arriving from a search or a link, the menu is at its top and the page's own line may be far below.
  useEffect(() => {
    const line = here.current;
    const box = line?.closest("[data-nav-scroll]");
    if (!line || !box) return;
    const { top, bottom } = line.getBoundingClientRect();
    const frame = box.getBoundingClientRect();
    if (top < frame.top || bottom > frame.bottom) box.scrollTop += top - frame.top - frame.height / 3;
  }, [path]);

  const line = (href: string, name: string) => (
    <li key={href}>
      <Link
        ref={path === href ? here : undefined}
        href={href}
        onClick={onGo}
        aria-current={path === href ? "page" : undefined}
        className={`${item} ${path === href ? current : plain}`}
      >
        {name}
      </Link>
    </li>
  );

  return (
    <nav aria-label="Components" className="text-sm">
      <ul>{guides.map(({ href, name }) => line(href, name))}</ul>
      {groups.map((group) => (
        <div key={group.slug} className="mt-7">
          <h2 className="px-3 pb-1.5 font-medium">{group.name}</h2>
          <ul>{group.pieces.map((slug) => line(`/${slug}`, pieceOf(slug).name))}</ul>
        </div>
      ))}
    </nav>
  );
}
