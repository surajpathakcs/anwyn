"use client";

import Link from "next/link";
import { Button } from "anwyn/button";
import { Navbar } from "anwyn/navbar";
import "anwyn/button.css";
import "anwyn/navbar.css";
import { nav, person } from "./content";

export function Header() {
  return (
    <Navbar
      className="[--anwyn-navbar-frost:color-mix(in_srgb,var(--paper)_80%,transparent)] [--anwyn-navbar-ground:var(--paper)]"
      brand={
        <a href="#top" className="text-lg font-medium tracking-tight">
          {person.name}
        </a>
      }
      items={nav}
      as={Link}
      labels={{ open: "Open menu", close: "Close menu" }}
      end={
        <Button href="#contact" variant="soft">
          Contact
        </Button>
      }
    />
  );
}
