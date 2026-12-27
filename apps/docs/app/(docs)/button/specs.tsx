import { useState, type ComponentProps } from "react";
import {
  Button,
  ExpandButton,
  GlassButton,
  HoldButton,
  LikeButton,
  LiquidButton,
  MagneticButton,
  MorphButton,
  PourButton,
  RollButton,
  SlideButton,
} from "anwyn/button";
import "anwyn/button.css";
import {
  choice,
  range,
  source,
  text,
  words,
  type Controls,
  type Palette,
  type PlaygroundSpec,
} from "@/components/playground";

const define = <C extends Controls>(spec: PlaygroundSpec<C>): PlaygroundSpec<C> => spec;

/** Does what a request would: takes its time, and may fail. */
const request = (ms: number, fails = false): Promise<void> =>
  new Promise((resolve, reject) => {
    setTimeout(() => (fails ? reject(new Error("The playground's request failed, as you asked")) : resolve()), ms);
  });

// The words and the looks aren't props: words go between the tags, and looks are classes.
const say = (value: string) => text(value, 28, { label: "Words", prop: false });
const size = choice(["small", "medium", "large", "huge"], { label: "Size", prop: false, initial: "large" });
const corners = choice(["soft", "round", "square"], { label: "Corners", prop: false });
const took = range(600, 0, 4000, 100, { label: "Request", prop: false, unit: " ms" });
const variant = choice(["solid", "soft", "plain"], { label: "Variant" });

const SIZES = { small: "text-sm", medium: "", large: "text-lg", huge: "text-2xl" };
const CORNERS = { soft: "", round: "rounded-full", square: "rounded-none" };

const looks = (values: {
  size: keyof typeof SIZES;
  corners?: keyof typeof CORNERS;
}): { className: string | undefined } => ({
  className: [SIZES[values.size], CORNERS[values.corners ?? "soft"]].filter(Boolean).join(" ") || undefined,
});

const colours = {
  "--anwyn-button-color": { label: "Colour", default: "#171717" },
  "--anwyn-button-ink": { label: "Ink", default: "#ffffff" },
} as const;
const pair = (name: string, colour: string, ink: string): Palette => ({
  name,
  colours: { "--anwyn-button-color": colour, "--anwyn-button-ink": ink },
});
const palettes = [
  pair("Pine", "#2f4a3c", "#f6f2e7"),
  pair("Clay", "#c4502e", "#fff6ec"),
  pair("Loch", "#27506e", "#f1f7fa"),
  pair("Gorse", "#e9bd4a", "#2b2410"),
];
const coloured = { entry: "button", colours, palettes };

export const button = define({
  ...coloured,
  component: "Button",
  controls: {
    words: say("Save changes"),
    variant,
    size,
    corners,
    took,
    ends: choice(["well", "badly"], { label: "It ends", prop: false }),
  },
  fixed: (values) => ({ onClick: source("() => save()"), ...looks(values) }),
  children: (values) => words(values.words),
  render: (values, style) => (
    <Button
      {...looks(values)}
      variant={values.variant}
      style={style}
      onClick={() => request(values.took, values.ends === "badly")}
    >
      {values.words}
    </Button>
  ),
});

export const roll = define({
  ...coloured,
  component: "RollButton",
  controls: { words: say("Start a project"), size },
  fixed: looks,
  children: (values) => words(values.words),
  render: (values, style) => (
    <RollButton {...looks(values)} style={style}>
      {values.words}
    </RollButton>
  ),
});

export const liquid = define({
  ...coloured,
  component: "LiquidButton",
  controls: { words: say("Come on in"), size },
  fixed: looks,
  children: (values) => words(values.words),
  render: (values, style) => (
    <LiquidButton {...looks(values)} style={style}>
      {values.words}
    </LiquidButton>
  ),
});

export const pour = define({
  ...coloured,
  component: "PourButton",
  controls: { words: say("Start a project"), size },
  fixed: looks,
  children: (values) => words(values.words),
  render: (values, style) => (
    <PourButton {...looks(values)} style={style}>
      {values.words}
    </PourButton>
  ),
});

export const magnetic = define({
  ...coloured,
  component: "MagneticButton",
  controls: {
    words: say("Get in touch"),
    variant,
    size,
    corners,
    strength: range(0.25, 0, 1, 0.05, { label: "Strength" }),
    reach: range(48, 0, 160, 8, { label: "Reach", unit: " px" }),
  },
  fixed: looks,
  children: (values) => words(values.words),
  render: ({ strength, reach, ...values }, style) => (
    <MagneticButton {...looks(values)} variant={values.variant} strength={strength} reach={reach} style={style}>
      {values.words}
    </MagneticButton>
  ),
});

export const hold = define({
  ...coloured,
  component: "HoldButton",
  controls: {
    words: say("Hold to delete"),
    nudge: text("Keep holding", 28, { label: "Let go" }),
    size,
    corners,
    hold: range(1200, 400, 3000, 100, { label: "Hold", unit: " ms" }),
    took,
  },
  fixed: (values) => ({ onConfirm: source("() => remove()"), ...looks(values) }),
  children: (values) => words(values.words),
  render: (values, style) => (
    <HoldButton
      {...looks(values)}
      hold={values.hold}
      nudge={values.nudge}
      style={style}
      onConfirm={() => request(values.took)}
    >
      {values.words}
    </HoldButton>
  ),
});

export const slide = define({
  ...coloured,
  component: "SlideButton",
  controls: { words: say("Slide to pay"), size, took },
  fixed: (values) => ({ onConfirm: source("() => pay()"), ...looks(values) }),
  children: (values) => words(values.words),
  render: (values, style) => (
    <SlideButton {...looks(values)} style={style} onConfirm={() => request(values.took)}>
      {values.words}
    </SlideButton>
  ),
});

export const glass = define({
  component: "GlassButton",
  entry: "button",
  controls: {
    words: say("Book a stay"),
    size,
    corners: choice(["round", "soft", "square"], { label: "Corners", prop: false }),
  },
  fixed: looks,
  children: (values) => words(values.words),
  render: (values) => <GlassButton {...looks(values)}>{values.words}</GlassButton>,
});

function LiveMorph(props: Omit<ComponentProps<typeof MorphButton>, "pressed" | "label">) {
  const [pressed, setPressed] = useState(false);
  return <MorphButton {...props} label="Try it" pressed={pressed} onClick={() => setPressed(!pressed)} />;
}

export const morph = define({
  ...coloured,
  component: "MorphButton",
  controls: {
    icon: choice(["menu", "play", "copy", "plus"], { label: "Icon", prop: false }),
    variant: choice(["soft", "solid", "plain"], { label: "Variant" }),
    size,
  },
  fixed: (values) => ({
    icon: values.icon,
    label: { menu: "Menu", play: "Play", copy: "Copy", plus: "Add" }[values.icon],
    pressed: source("on"),
    onClick: source("() => setOn(!on)"),
    ...looks(values),
  }),
  render: (values, style) => <LiveMorph {...looks(values)} icon={values.icon} variant={values.variant} style={style} />,
});

function LiveLike({
  count,
  ...props
}: Omit<ComponentProps<typeof LikeButton>, "liked" | "onLikedChange"> & { count: number }) {
  const [liked, setLiked] = useState(false);
  return <LikeButton {...props} liked={liked} onLikedChange={setLiked} count={liked ? count + 1 : count} />;
}

export const like = define({
  component: "LikeButton",
  entry: "button",
  colours: { "--anwyn-button-like": { label: "Heart", default: "#cf4a36" } },
  controls: {
    variant: choice(["soft", "solid", "plain"], { label: "Variant" }),
    size,
    count: range(128, 0, 999, 1, { label: "Count", prop: false }),
  },
  fixed: (values) => ({
    liked: source("liked"),
    onLikedChange: source("setLiked"),
    count: source(`liked ? ${values.count + 1} : ${values.count}`),
    ...looks(values),
  }),
  render: (values, style) => (
    <LiveLike {...looks(values)} variant={values.variant} count={values.count} style={style} />
  ),
});

const Bookmark = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
    <path d="M7 4.5h10v15l-5-3.8-5 3.8z" />
  </svg>
);

export const expand = define({
  ...coloured,
  component: "ExpandButton",
  controls: { words: say("Save for later"), variant, size },
  fixed: (values) => ({ icon: source("<BookmarkIcon />"), ...looks(values) }),
  children: (values) => words(values.words),
  render: (values, style) => (
    <ExpandButton {...looks(values)} variant={values.variant} icon={<Bookmark />} style={style}>
      {values.words}
    </ExpandButton>
  ),
});
