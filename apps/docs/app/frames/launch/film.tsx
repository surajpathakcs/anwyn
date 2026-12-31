"use client";

import { Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { demos, widths } from "@/components/live-piece/demos";
import far from "./leaves-far.png";
import near from "./leaves-near.png";
import { direct } from "./camera";
import { wall, wider } from "./wall";
import "./film.css";

const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The first try is lost on the way, the second arrives. */
function Hero() {
  const tries = useRef(0);
  return (
    <Button
      onClick={async () => {
        tries.current += 1;
        await after(tries.current === 1 ? 430 : 300);
        if (tries.current === 1) throw new Error("No connection");
      }}
    >
      Save changes
    </Button>
  );
}

export function LaunchFilm() {
  const [code, setCode] = useState("");
  useEffect(() => direct(setCode), []);
  return (
    <div className="film">
      <div className="film-world">
        <div className="film-wall">
          {wall.map((column, at) => (
            <div key={at} className="film-column" style={{ "--at": at } as CSSProperties}>
              {column.map((slug) => {
                if (slug === "hero")
                  return (
                    <div key={slug} id="film-hero" className="film-hero">
                      <Hero />
                    </div>
                  );
                const Demo = demos[slug];
                return (
                  <div
                    key={slug}
                    id={`film-${slug}`}
                    className="film-card"
                    style={{ width: wider[slug] ?? Math.min(widths[slug] ?? 520, 560) }}
                  >
                    <Suspense fallback={null}>{Demo ? <Demo /> : null}</Suspense>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="film-leaves" style={{ backgroundImage: `url(${far.src})` }} />
        <div className="film-leaves film-near" style={{ backgroundImage: `url(${near.src})` }} />
      </div>
      <div className="film-light" />
      <div className="film-words" />
      <div className="film-code">
        <code>{code}</code>
      </div>
      <div className="film-end">
        <p>Anwyn</p>
        <span>React components for real products</span>
        <code>npm i anwyn</code>
      </div>
    </div>
  );
}
