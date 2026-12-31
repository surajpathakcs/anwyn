"use client";

import dynamic from "next/dynamic";
import { Figures } from "./figures";
import type { Mode } from "./server";

// Fetched only once the server has been stopped.
const NoFigures = dynamic(() => import("./no-figures").then((file) => file.NoFigures));

/** A figure and its chart, from the pretend server. */
export const Revenue = ({ mode }: { mode: Mode }) => (mode === "working" ? <Figures /> : <NoFigures mode={mode} />);
