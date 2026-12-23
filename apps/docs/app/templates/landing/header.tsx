"use client";

import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Navbar } from "anwyn/navbar";
import "anwyn/navbar.css";
import { house, links } from "./content";

export function Header() {
  return (
    <Navbar
      brand={
        <a href="#top" className="text-xl font-medium tracking-[-0.03em] no-underline">
          {house.name}
        </a>
      }
      items={links}
      labels={{ open: "Open menu", close: "Close menu" }}
      end={<Button href="#book">Book</Button>}
    />
  );
}
