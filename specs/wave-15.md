# Wave 15: more to look at, and the last big tools

Read `BUILD.md`. Then only your own section. For the showpieces, the four points at the top of `wave-13.md` hold too: calm and natural, it has a job, it costs little, and reduced motion is a composed still.

# Words
**The one idea: a word that changes as print, weather or a hand would change it.** `anwyn/words`
`Words { children: string | readonly string[] /* several: one after another */; effect?: "type" | "flip" | "ink" | "sand" | "mark" | "scramble" /* flip */; every?: number /* s between, 2.6 */; when?: "view" | "mount" | "hover"; loop?: boolean; as? }`
- `flip`: a station board, letter by letter, with real hinges and shade. `ink`: bleeds into paper and dries. `sand`: blown away, and settles as the next. `type`: at a person's pace, with a caret. `mark`: a hand's marker drawn under or around the words. `scramble`: letters looked for, and found.
- The line's width moves softly from word to word and the text round it never jumps to another line. Screen readers get the words once, not the letters. Selectable. One small engine, each effect its own file, loaded only when used. We have Headline (arrives) and Lit text (by scroll): this is for words that change.
Demo: "A room for ... writers, walkers, two, the dog", and each effect on its own line.

# Edge
**The one idea: light that runs along an edge as it would on real metal or glass, and says something.** `anwyn/edge`
`Edge { children /* one element; its own radius is read */; kind?: "glint" | "ember" | "tide" | "pointer" /* glint */; when?: "always" | "hover" | "busy" | "once"; colour?; width?; pace? }`
- For the card that is chosen, the field an assistant is filling in, the job that's running. `pointer`: the edge nearest the mouse is lit. Drawn with one masked pseudo element, no canvas; the light keeps its speed round corners of any radius, on any size. Never on more than a few things at once: say so.
Demo: a card being worked on, which settles when it's done.

# Links
**The one idea: threads between things on the page, which sway when you move them.** `anwyn/links`
`Links { children; links: readonly { from: string; to: string; flow?: boolean | "back"; label?; state?: "idle" | "busy" | "failed" }[]; shape?: "curve" | "step" | "thread" }`, with `Node { id }`
- Follows its nodes wherever layout, scrolling or dragging takes them, without a frame of lag. Flow is drops of light that run along it. Said in words as a list. For how an app talks to its services, or how a booking comes about.

# Frames
**The one idea: your page in a real phone, laptop or browser, sharp at any size, with the page alive in it.** `anwyn/frames`
`Phone`, `Browser`, `Tablet { children | src /* picture, video or address */; colour?: "graphite" | "silver" | "sand"; address? /* Browser */; tilt?: boolean; scroll?: boolean /* the page inside moves as yours is scrolled */ }`
- Drawn in CSS and SVG, no maker's marks. What's inside is laid out at the device's own width and scaled. `Scene` (a photograph) is its big sister: link to it.

# Terminal
**The one idea: a command that types itself, and can be tried.** `anwyn/terminal`
`Terminal { steps: readonly ({ run: string } | { out: ReactNode; after?: number } | { ask: string; answer: string })[]; title?; when?: "view" | "mount"; prompt?; copy?: boolean }`
- Types at a person's pace, prints at a machine's; skippable by a press; its height is that of the end from the start. Everything is in the page for search and screen readers. Copy takes only the commands.

# Notification centre
As in `wave-12.md`, "Notification centre". Slug `notifications`; its shell is there.

# Rich text editor
As in `wave-12.md`, "Rich text editor". Slug `editor`; its shell is there.
