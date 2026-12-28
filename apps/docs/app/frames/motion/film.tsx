"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SlideButton } from "anwyn/button";
import "anwyn/button.css";
import { Carousel } from "anwyn/carousel";
import "anwyn/carousel.css";
import { Switch } from "anwyn/choice";
import "anwyn/choice.css";
import { Compare } from "anwyn/compare";
import "anwyn/compare.css";
import { Counter } from "anwyn/counter";
import "anwyn/counter.css";
import { Globe } from "anwyn/globe";
import "anwyn/globe.css";
import { Signature } from "anwyn/signature";
import "anwyn/signature.css";
import { Slider } from "anwyn/slider";
import "anwyn/slider.css";
import { Sortable } from "anwyn/sortable";
import "anwyn/sortable.css";
import { SwipeRow } from "anwyn/swipe-row";
import "anwyn/swipe-row.css";
import { direct } from "./camera";
import "./film.css";

const rooms = ["p1018", "p1043", "p28", "p1015", "p29", "p1039", "p15", "p1050"];
const post = [
  { id: "ailsa", from: "Ailsa", line: "The ferry is late. Keep our supper warm?", time: "18:40" },
  { id: "tom", from: "Tom and Bea", line: "We left a blue scarf in the Loft.", time: "16:05" },
  { id: "ines", from: "Inès", line: "Is the Garden Room free in May?", time: "11:58" },
];
const trip = [
  { id: "p1018", name: "Skye", country: "Scotland" },
  { id: "p1015", name: "Lysefjord", country: "Norway" },
  { id: "p1043", name: "Yosemite", country: "California" },
  { id: "p29", name: "Khumbu", country: "Nepal" },
];
const night = new Date("2026-12-28T19:30:00Z");

function Shot({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={`motion-${id}`} className="motion-shot">
      {children}
    </section>
  );
}

function Word({ children }: { children: ReactNode }) {
  return <p className="motion-word">{children}</p>;
}

function Lamp() {
  const [on, setOn] = useState(false);
  return (
    <>
      <div className="motion-lamp" data-on={on || undefined} />
      <Switch label="Porch light" checked={on} onChange={(event) => setOn(event.target.checked)} />
    </>
  );
}

function Stove() {
  const [heat, setHeat] = useState(11);
  return (
    <>
      <div className="motion-heat" style={{ opacity: (heat - 11) / 15 }} />
      <Slider label="The stove" min={10} max={26} value={heat} onValueChange={setHeat} format={(v) => `${v}°`} />
    </>
  );
}

function Post() {
  const [letters, setLetters] = useState(post);
  return (
    <ul>
      {letters.map((letter) => (
        <li key={letter.id} data-id={letter.id}>
          <SwipeRow
            end={[
              {
                id: "done",
                label: "Done",
                color: "danger",
                onSelect: () => setLetters((all) => all.filter(({ id }) => id !== letter.id)),
              },
            ]}
          >
            <div className="motion-letter">
              <b>{letter.from}</b>
              <time>{letter.time}</time>
              <span>{letter.line}</span>
            </div>
          </SwipeRow>
        </li>
      ))}
    </ul>
  );
}

function Trip() {
  const [stops, setStops] = useState(trip);
  return (
    <Sortable label="Places" items={stops} onItemsChange={setStops} keyOf={({ id }) => id} nameOf={({ name }) => name}>
      {({ id, name, country }) => (
        <div className="motion-stop">
          {/* eslint-disable-next-line @next/next/no-img-element -- filmed, so it must be there at once */}
          <img src={`/samples/${id}.jpg`} alt="" draggable={false} />
          <b>{name}</b>
          <span>{country}</span>
        </div>
      )}
    </Sortable>
  );
}

const picture = (faded: boolean) => (
  <div
    className="motion-photo"
    data-faded={faded || undefined}
    style={{ backgroundImage: "url(/samples/p1015-wide.jpg)" }}
  />
);

export function MotionFilm() {
  const [metres, setMetres] = useState(0);
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    return direct(() => setMetres(8849));
  }, []);
  return (
    <div className="motion">
      <svg width="0" height="0" aria-hidden="true">
        <filter id="motion-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="0 0" />
        </filter>
      </svg>
      <div className="motion-lens">
        <Shot id="slide">
          <SlideButton onConfirm={() => new Promise((done) => setTimeout(done, 60))}>Slide to start</SlideButton>
        </Shot>
        <Shot id="switch">
          <Lamp />
        </Shot>
        <Shot id="slider">
          <Stove />
        </Shot>
        <Shot id="compare">
          <Compare label="Then and now" defaultValue={86} before={picture(true)} after={picture(false)} />
          <Word>Drag it.</Word>
        </Shot>
        <Shot id="carousel">
          <Word>Throw it.</Word>
          <Carousel label="Rooms" size="800px" gap="36px">
            {rooms.map((room) => (
              <div key={room} className="motion-room" style={{ backgroundImage: `url(/samples/${room}.jpg)` }} />
            ))}
          </Carousel>
        </Shot>
        <Shot id="swipe">
          <Post />
        </Shot>
        <Shot id="sort">
          <Word>Lift it.</Word>
          <Trip />
        </Shot>
        <Shot id="count">
          <Counter value={metres} />
          <p className="motion-small">metres above the sea</p>
        </Shot>
        <Shot id="globe">
          <Globe label="The world tonight" sun={night} places={[]} />
          <Word>Spin it.</Word>
        </Shot>
        <Shot id="sign">
          <Signature label="Sign here" />
          <div className="motion-end">
            <p>React components for real products</p>
            <code>npm i anwyn</code>
          </div>
        </Shot>
      </div>
    </div>
  );
}
