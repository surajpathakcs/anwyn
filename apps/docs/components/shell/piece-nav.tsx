"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { groups, pieceOf } from "@/content/groups";

const guides = [
  {
    name: "Start here",
    pages: [
      { href: "/start", name: "Get started" },
      { href: "/skills", name: "AI skills" },
      { href: "/connect", name: "Connect it" },
      { href: "/quality", name: "How it's checked" },
    ],
  },
  {
    name: "Ready-made",
    pages: [
      { href: "/sections", name: "Sections" },
      { href: "/templates", name: "Templates" },
      { href: "/starter", name: "SaaS starter" },
      { href: "/dashboard", name: "Dashboard" },
      { href: "/account", name: "Sign-up to paid" },
    ],
  },
];

const heading = "px-3 pb-1.5 font-medium";
const row = "block rounded-md px-3 py-1.5 leading-5 transition-colors";
const plain = "text-muted hover:text-foreground";

/** Every page about the library: the guides, then every piece under the job it does. Only the group you're in is open. */
export function PieceNav({ onGo }: { onGo?: () => void }) {
  const path = usePathname();
  const here = useRef<HTMLAnchorElement>(null);
  const own = groups.find((group) => group.pieces.some((slug) => path === `/${slug}`))?.slug;

  // Those you opened stay open while you look around, and the one you arrive in opens.
  const [opened, setOpened] = useState<readonly string[]>(own ? [own] : []);
  const [seen, setSeen] = useState(path);
  if (path !== seen) {
    setSeen(path);
    if (own && !opened.includes(own)) setOpened([...opened, own]);
  }
  const toggle = (slug: string) =>
    setOpened(opened.includes(slug) ? opened.filter((each) => each !== slug) : [...opened, slug]);

  // Arriving from a search or a link, the page's own line may be out of sight.
  useEffect(() => {
    const line = here.current;
    const box = line?.closest("[data-nav-scroll]");
    if (!line || !box) return;
    const { top, bottom } = line.getBoundingClientRect();
    const frame = box.getBoundingClientRect();
    if (top < frame.top || bottom > frame.bottom) box.scrollTop += top - frame.top - frame.height / 3;
  }, [path]);

  const line = (href: string, name: string, look: string) => (
    <li key={href}>
      <Link
        ref={path === href ? here : undefined}
        href={href}
        onClick={onGo}
        aria-current={path === href ? "page" : undefined}
        className={look}
      >
        {name}
      </Link>
    </li>
  );
  const page = (href: string, name: string) =>
    line(href, name, `${row} ${path === href ? "bg-accent/10 font-medium text-foreground" : plain}`);

  return (
    <nav aria-label="Docs" className="text-sm">
      {guides.map(({ name, pages }) => (
        <div key={name} className="mb-6">
          <h2 className={heading}>{name}</h2>
          <ul>{pages.map(({ href, name }) => page(href, name))}</ul>
        </div>
      ))}
      <h2 className={heading}>Components</h2>
      <ul>
        {page("/components", "All components")}
        {groups.map(({ slug, name, pieces }) => {
          const isOpen = opened.includes(slug);
          return (
            <li key={slug}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`menu-${slug}`}
                onClick={() => toggle(slug)}
                className={`${row} flex w-full cursor-pointer items-center justify-between text-left ${
                  isOpen || slug === own ? "text-foreground" : plain
                }`}
              >
                {name}
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  className={`size-3.5 fill-none stroke-current opacity-60 transition-transform duration-200 motion-reduce:transition-none ${
                    isOpen ? "rotate-90" : ""
                  }`}
                >
                  <path d="m6 3.5 4.5 4.5L6 12.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div
                id={`menu-${slug}`}
                className={`grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none ${
                  isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
                }`}
              >
                <ul className="ml-3 min-h-0 overflow-hidden border-l border-rule">
                  {pieces.map((piece) =>
                    line(
                      `/${piece}`,
                      pieceOf(piece).name,
                      `block border-l py-1.5 pl-3 leading-5 transition-colors ${
                        path === `/${piece}`
                          ? "border-accent font-medium text-foreground"
                          : `border-transparent ${plain}`
                      }`,
                    ),
                  )}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
