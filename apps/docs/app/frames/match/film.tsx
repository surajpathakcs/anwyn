"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button, ExpandButton, HoldButton, LiquidButton, PourButton, RollButton, SlideButton } from "anwyn/button";
import { Chat, Composer, type ChatMessage } from "anwyn/chat";
import { Switch } from "anwyn/choice";
import { ColorPicker } from "anwyn/color-picker";
import { Copy } from "anwyn/copy";
import { Calendar, DatePicker } from "anwyn/date-picker";
import { Globe } from "anwyn/globe";
import { Input } from "anwyn/input";
import { Pagination } from "anwyn/pagination";
import { Pie } from "anwyn/pie";
import { Slider } from "anwyn/slider";
import { Tabs } from "anwyn/tabs";
import "anwyn/button.css";
import "anwyn/chat.css";
import "anwyn/choice.css";
import "anwyn/color-picker.css";
import "anwyn/copy.css";
import "anwyn/date-picker.css";
import "anwyn/globe.css";
import "anwyn/input.css";
import "anwyn/pagination.css";
import "anwyn/pie.css";
import "anwyn/slider.css";
import "anwyn/tabs.css";
import far from "../launch/leaves-far.png";
import near from "../launch/leaves-near.png";
import { direct } from "./camera";
import { cuts } from "./cuts";
import "./film.css";

const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const guests = [
  { id: "uk", name: "United Kingdom", value: 214, color: "#3f6b4a" },
  { id: "de", name: "Germany", value: 96, color: "#6d9474" },
  { id: "fr", name: "France", value: 71, color: "#9bb79d" },
  { id: "us", name: "United States", value: 58, color: "#c1d2bf" },
  { id: "nl", name: "Netherlands", value: 34, color: "#8b8f86" },
];
const places = [
  { id: "house", label: "Skye", at: [57.28, -6.18] },
  { id: "boston", label: "Boston", at: [42.36, -71.06] },
  { id: "oslo", label: "Oslo", at: [59.91, 10.75] },
  { id: "lisbon", label: "Lisbon", at: [38.72, -9.14] },
  { id: "nairobi", label: "Nairobi", at: [-1.29, 36.82] },
] as const;
/** Midsummer, with the day over the Atlantic. */
const noon = new Date("2026-06-21T13:30:00Z");
const routes = places.slice(1).map(({ id }) => ({ from: id, to: "house" }));

const paints = [
  { color: "#a8452f", label: "Rust" },
  { color: "#7a5a7e", label: "Heather" },
  { color: "#48596a", label: "Slate" },
  { color: "#8f9a62", label: "Lichen" },
  { color: "#2c343b", label: "Wet slate" },
];
const asked: ChatMessage[] = [
  { id: "1", from: "them", content: "Hello from the guest house. What would you like to know?" },
  { id: "2", from: "me", content: "We may not get in until ten. Is that too late?" },
  { id: "3", from: "them", content: "Not at all. The porch light stays on." },
];

function Talk() {
  const [messages, setMessages] = useState(asked);
  const send = async (content: string) => {
    const says = (text: string, status?: "waiting"): ChatMessage => ({ id: "5", from: "them", content: text, status });
    const sent: ChatMessage[] = [...asked, { id: "4", from: "me", content }];
    setMessages([...sent, says("", "waiting")]);
    await after(330);
    setMessages([...sent, says("Please do.")]);
  };
  return (
    <div className="match-panel match-talk">
      <Chat label="Questions for the guest house" messages={messages} />
      <Composer label="Your question" defaultValue="Can we bring the dog?" onSend={(text) => void send(text)} />
    </div>
  );
}

export function MatchFilm() {
  const [colour, setColour] = useState("#dbe8dd");
  const [turn, setTurn] = useState(false);
  useEffect(() => {
    const stop = direct();
    // The globe starts to turn when it's seen, so that the same side of it always is.
    const globe = document.getElementById("match-globe")!;
    const seen = new MutationObserver(() => setTurn(globe.hasAttribute("data-on")));
    seen.observe(globe, { attributes: true, attributeFilter: ["data-on"] });
    return () => {
      stop();
      seen.disconnect();
    };
  }, []);

  const shots: Record<string, ReactNode> = {
    button: <Button onClick={() => after(140)}>Save changes</Button>,
    roll: <RollButton>Start a project</RollButton>,
    slide: <SlideButton onConfirm={() => after(20)}>Slide to book</SlideButton>,
    pour: <PourButton>See the rooms</PourButton>,
    liquid: <LiquidButton>Get in touch</LiquidButton>,
    hold: (
      <HoldButton hold={520} onConfirm={() => undefined}>
        Delete project
      </HoldButton>
    ),
    tabs: (
      <div className="match-panel" style={{ width: "25em" }}>
        <Tabs
          label="Plan"
          tabs={[
            {
              id: "month",
              label: "Monthly",
              content: <Plan price="£12" note="Billed every month. Stop when you like." />,
            },
            {
              id: "year",
              label: "Yearly",
              content: <Plan price="£96" note="Billed once a year. Four months are free." />,
            },
            { id: "life", label: "Lifetime", content: <Plan price="£240" note="Paid once, and yours to keep." /> },
          ]}
        />
      </div>
    ),
    switch: (
      <div className="match-panel" style={{ width: "19em" }}>
        <Switch label="Porch light" hint="On from dusk until ten" />
      </div>
    ),
    slider: (
      <div className="match-panel" style={{ width: "24em" }}>
        <Slider
          label="The stove"
          min={10}
          max={26}
          step={0.5}
          defaultValue={15}
          format={(value) => `${Math.round(value)}°`}
          marks={[
            { value: 12, label: "Banked" },
            { value: 18, label: "Cosy" },
            { value: 24, label: "Roaring" },
          ]}
        />
      </div>
    ),
    color: (
      <div className="match-panel">
        <ColorPicker label="Colour of the door" value={colour} onValueChange={setColour} swatches={paints} />
      </div>
    ),
    pages: <Pagination label="Guests" pages={9} defaultPage={4} around={2} compact={false} />,
    calendar: (
      <div className="match-panel">
        <Calendar defaultValue="2027-04-14" />
      </div>
    ),
    chat: <Talk />,
    pie: (
      <div className="match-panel" style={{ width: "42em" }}>
        <Pie label="Guests by country" data={guests} total="Guests" />
      </div>
    ),
    globe: (
      <div style={{ width: "44em" }}>
        <Globe label="Where our guests come from" places={places} routes={routes} turn={turn} sun={noon} />
      </div>
    ),
    expand: <ExpandButton icon={<Arrow />}>Book your stay</ExpandButton>,
    input: (
      <div style={{ width: "17em" }}>
        <Input label="Email" defaultValue="isla@house.example" />
      </div>
    ),
    date: (
      <div style={{ width: "17em" }}>
        <DatePicker label="Arriving" defaultValue="2027-04-16" />
      </div>
    ),
    copy: <Copy value="npm i anwyn">npm i anwyn</Copy>,
  };

  return (
    <div className="match">
      {[far, near].map((leaf) => (
        <div key={leaf.src} className="match-leaves" style={{ backgroundImage: `url(${leaf.src})` }} />
      ))}
      {cuts.map(({ id }) => (
        <div key={id} id={`match-${id}`} className="match-shot">
          {shots[id]}
        </div>
      ))}
      <p className="match-name" />
      <div className="match-end">
        <p>Anwyn</p>
        <span>React components for real products</span>
      </div>
    </div>
  );
}

function Plan({ price, note }: { price: string; note: string }) {
  return (
    <div className="match-plan">
      <strong>{price}</strong>
      <p>{note}</p>
    </div>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 8h10M9 4l4 4-4 4" strokeLinejoin="round" />
    </svg>
  );
}
