import { createRoot, type Root } from "react-dom/client";
import { createElement, useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  Button,
  ExpandButton,
  GlassButton,
  HoldButton,
  LiquidButton,
  MagneticButton,
  MorphButton,
  PourButton,
  RollButton,
  SlideButton,
} from "../../dist/button.js";
import { PageTransition } from "../../dist/page-transition.js";
import { Counter } from "../../dist/counter.js";
import { Tabs } from "../../dist/tabs.js";
import { Bento, BentoCard } from "../../dist/bento.js";
import { Dialog, type DialogSide } from "../../dist/dialog.js";
import { toast, Toaster } from "../../dist/toast.js";
import { CommandMenu } from "../../dist/command-menu.js";
import { Sortable } from "../../dist/sortable.js";
import { ReadingLine } from "../../dist/reading-line.js";
import { Rose } from "../../dist/rose.js";
import { HoloCard, HoloHand } from "../../dist/holo-card.js";
import { Dust } from "../../dist/dust.js";
import { Develop } from "../../dist/develop.js";
import { Liquid } from "../../dist/liquid.js";
import { Pond } from "../../dist/pond.js";
import { Letter } from "../../dist/letter.js";
import { Sundial } from "../../dist/sundial.js";
import { LitText } from "../../dist/lit-text.js";
import { Anatomy } from "../../dist/anatomy.js";

import { Stage as CodeStage } from "./code.stage";
import { Stage as VideoStage } from "./video.stage";
import { Stage as PanelsStage } from "./panels.stage";
import { Stage as SceneStage } from "./scene.stage";
import { Stage as ComboboxStage } from "./combobox.stage";
import { Stage as TimelineStage } from "./timeline.stage";
import { Stage as BookingStage } from "./booking.stage";
import { Stage as CropStage } from "./crop.stage";
import { Stage as FieldsStage } from "./fields.stage";
import { Stage as ControlsInFormStage } from "./controls-in-form.stage";
import { Stage as FormStage } from "./form.stage";
import { Stage as HeadlineStage } from "./headline.stage";
import { Stage as PeekStage } from "./peek.stage";
import { Stage as GalleryStage } from "./gallery.stage";
import { Stage as BoardStage } from "./board.stage";
import { Stage as TourStage } from "./tour.stage";
import { Stage as SignatureStage } from "./signature.stage";
import { Stage as PopoverStage } from "./popover.stage";
import { Stage as ColorPickerStage } from "./color-picker.stage";
import { Stage as AvatarStage } from "./avatar.stage";
import { Stage as BadgeStage } from "./badge.stage";
import { Stage as AlertStage } from "./alert.stage";
import { Stage as BreadcrumbsStage } from "./breadcrumbs.stage";
import { Stage as PaginationStage } from "./pagination.stage";
import { Stage as ResizableStage } from "./resizable.stage";
import { Stage as EventCalendarStage } from "./event-calendar.stage";
import { Stage as WordsStage } from "./words.stage";
import { Stage as EdgeStage } from "./edge.stage";
import { Stage as LinksStage } from "./links.stage";
import { Stage as FramesStage } from "./frames.stage";
import { Stage as TerminalStage } from "./terminal.stage";
import { Stage as TraceStage } from "./trace.stage";
import { Stage as SourcesStage } from "./sources.stage";
import { Stage as QuestionsStage } from "./questions.stage";
import { Stage as TimePickerStage } from "./time-picker.stage";
import { Stage as ConfirmStage } from "./confirm.stage";
import { Stage as CopyStage } from "./copy.stage";
import { Stage as EmptyStage } from "./empty.stage";
import { Stage as LoaderStage } from "./loader.stage";
import { Stage as StatStage } from "./stat.stage";
import { Stage as QrStage } from "./qr.stage";
import { Stage as GlobeStage } from "./globe.stage";
import { Stage as BackdropStage } from "./backdrop.stage";
import { Stage as DataGridStage } from "./data-grid.stage";
import { Stage as SheetImportStage } from "./sheet-import.stage";
import { Stage as FlowStage } from "./flow.stage";
import { Stage as EditorStage } from "./editor.stage";
import { Stage as FiltersStage } from "./filters.stage";
import { Stage as DataTableStage } from "./data-table.stage";
import { Stage as NotificationsStage } from "./notifications.stage";
import { Stage as TagFieldStage } from "./tag-field.stage";
import { Stage as MentionFieldStage } from "./mention-field.stage";
import { Stage as PhoneFieldStage } from "./phone-field.stage";
import { Stage as MaskedFieldStage } from "./masked-field.stage";
import { Stage as RatingStage } from "./rating.stage";
import { Stage as ToggleGroupStage } from "./toggle-group.stage";
import { Stage as ScrollAreaStage } from "./scroll-area.stage";
import { Stage as SidebarStage } from "./sidebar.stage";
import { Stage as ApproachStage } from "./approach.stage";
import { Stage as SidewaysStage } from "./sideways.stage";
import { Stage as ActivityStage } from "./activity.stage";
import { Stage as TreeStage } from "./tree.stage";
import { Stage as EmbedStage } from "./embed.stage";
import { Stage as CompareStage } from "./compare.stage";
import { Stage as CarouselStage } from "./carousel.stage";
import { Stage as GlassCarouselStage } from "./glass-carousel.stage";
import { Stage as ProgressStage } from "./progress.stage";
import { Stage as NavbarStage } from "./navbar.stage";
import { Stage as AccordionStage } from "./accordion.stage";
import { Stage as LightboxStage } from "./lightbox.stage";
import { Stage as TooltipStage } from "./tooltip.stage";
import { Stage as DatePickerStage } from "./date-picker.stage";
import { Stage as MenuStage } from "./menu.stage";
import { Stage as TableStage } from "./table.stage";
import { Stage as ChartStage } from "./chart.stage";
import { Stage as PieStage } from "./pie.stage";
import { Stage as UploadStage } from "./upload.stage";
import { Stage as ChatStage } from "./chat.stage";
import { Stage as MarkdownStage } from "./markdown.stage";
import { Stage as SliderStage } from "./slider.stage";
import { Stage as ChoiceStage } from "./choice.stage";
import { Stage as DockStage } from "./dock.stage";
import { Stage as MarqueeStage } from "./marquee.stage";
import { Stage as StackStage } from "./stack.stage";
import { Stage as SwipeRowStage } from "./swipe-row.stage";
import { Stage as InputStage } from "./input.stage";
import { Stage as SelectStage } from "./select.stage";
import { Stage as ThemeSwitchStage } from "./theme-switch.stage";
import { Stage as SkeletonStage } from "./skeleton.stage";
import { Stage as SelectionStage } from "./selection.stage";

/** A site of two pages with a router of one line. */
function TwoPages({ kind }: { kind: "rise" | "cover" }): ReactNode {
  const [path, setPath] = useState("/one");
  const next = path === "/one" ? "/two" : "/one";
  return (
    <PageTransition path={path} navigate={setPath} kind={kind}>
      <h1>{path}</h1>
      <a href={next}>go</a>
    </PageTransition>
  );
}

function Cards(): ReactNode {
  return (
    <Bento>
      <BentoCard size="large" title="Skye" detail="One road.">
        <div style={{ height: "100%", background: "#567" }} />
      </BentoCard>
      <BentoCard title="Wind" />
    </Bento>
  );
}

function Asks({ side }: { side?: DialogSide }): ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Leave
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} side={side} title="Leave Skye?">
        <p style={{ height: 160 }}>The ferry goes at four.</p>
      </Dialog>
    </>
  );
}

function Says(): ReactNode {
  const [managing, setManaging] = useState(false);
  const remove = (): void => {
    const undo = { label: "Undo", onPress: () => (document.body.dataset.undone = "yes") };
    toast("Deleted", { action: undo, time: 60_000 });
  };
  return (
    <>
      <button type="button" onClick={() => toast("Plain")}>
        Say
      </button>
      <button
        type="button"
        onClick={() => {
          const work = new Promise((resolve) => setTimeout(resolve, 300));
          void toast.follow(work, { busy: "Saving", done: "Saved", failed: "Failed" }, { time: 700 });
        }}
      >
        Save
      </button>
      <button type="button" onClick={() => setManaging(true)}>
        Manage
      </button>
      <Dialog open={managing} onClose={() => setManaging(false)} title="Skye">
        <button type="button" onClick={remove}>
          Delete
        </button>
      </Dialog>
      <Toaster />
    </>
  );
}

const commands = Array.from({ length: 30 }, (_, i) => ({
  id: String(i),
  label: `Place ${i + 1}`,
  group: i < 15 ? "Near" : "Far",
  onSelect: () => {
    document.title = `Place ${i + 1}`;
  },
}));
function Finds(): ReactNode {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Find
      </button>
      <CommandMenu commands={commands} open={open} onOpenChange={setOpen} />
    </>
  );
}

function Places(): ReactNode {
  const [items, setItems] = useState(["Skye", "Khumbu", "Yosemite"]);
  return (
    <Sortable label="Places" items={items} onItemsChange={setItems} keyOf={String} nameOf={String} removable>
      {(place) => place}
    </Sortable>
  );
}

function Hand(): ReactNode {
  return (
    <HoloHand>
      {["Ember", "Tide", "Moss"].map((name) => (
        <HoloCard key={name} label={name}>
          {name}
        </HoloCard>
      ))}
    </HoloHand>
  );
}

// The harness passes loosely typed fixture props to every piece, so the typed components are
// cast once here. The tests, not the compiler, check that the props are right.
const pieces = {
  dialog: Asks,
  code: CodeStage,
  video: VideoStage,
  panels: PanelsStage,
  scene: SceneStage,
  combobox: ComboboxStage,
  timeline: TimelineStage,
  booking: BookingStage,
  crop: CropStage,
  fields: FieldsStage,
  "controls-in-form": ControlsInFormStage,
  form: FormStage,
  headline: HeadlineStage,
  peek: PeekStage,
  gallery: GalleryStage,
  board: BoardStage,
  tour: TourStage,
  signature: SignatureStage,
  popover: PopoverStage,
  "color-picker": ColorPickerStage,
  avatar: AvatarStage,
  badge: BadgeStage,
  alert: AlertStage,
  breadcrumbs: BreadcrumbsStage,
  pagination: PaginationStage,
  resizable: ResizableStage,
  "event-calendar": EventCalendarStage,
  words: WordsStage,
  edge: EdgeStage,
  links: LinksStage,
  frames: FramesStage,
  terminal: TerminalStage,
  trace: TraceStage,
  sources: SourcesStage,
  questions: QuestionsStage,
  "time-picker": TimePickerStage,
  confirm: ConfirmStage,
  copy: CopyStage,
  empty: EmptyStage,
  loader: LoaderStage,
  stat: StatStage,
  qr: QrStage,
  globe: GlobeStage,
  backdrop: BackdropStage,
  "data-grid": DataGridStage,
  "sheet-import": SheetImportStage,
  flow: FlowStage,
  editor: EditorStage,
  filters: FiltersStage,
  "data-table": DataTableStage,
  notifications: NotificationsStage,
  "tag-field": TagFieldStage,
  "mention-field": MentionFieldStage,
  "phone-field": PhoneFieldStage,
  "masked-field": MaskedFieldStage,
  rating: RatingStage,
  "toggle-group": ToggleGroupStage,
  "scroll-area": ScrollAreaStage,
  sidebar: SidebarStage,
  approach: ApproachStage,
  sideways: SidewaysStage,
  activity: ActivityStage,
  tree: TreeStage,
  embed: EmbedStage,
  compare: CompareStage,
  carousel: CarouselStage,
  "glass-carousel": GlassCarouselStage,
  progress: ProgressStage,
  navbar: NavbarStage,
  accordion: AccordionStage,
  lightbox: LightboxStage,
  tooltip: TooltipStage,
  "date-picker": DatePickerStage,
  menu: MenuStage,
  table: TableStage,
  chart: ChartStage,
  pie: PieStage,
  upload: UploadStage,
  chat: ChatStage,
  markdown: MarkdownStage,
  slider: SliderStage,
  choice: ChoiceStage,
  dock: DockStage,
  marquee: MarqueeStage,
  stack: StackStage,
  "swipe-row": SwipeRowStage,

  input: InputStage,
  select: SelectStage,
  "theme-switch": ThemeSwitchStage,
  skeleton: SkeletonStage,
  selection: SelectionStage,

  toast: Says,
  "command-menu": Finds,
  bento: Cards,
  sortable: Places,
  button: Button,
  counter: Counter,
  tabs: Tabs,
  "page-transition": TwoPages,
  "expand-button": ExpandButton,
  "hold-button": HoldButton,
  "glass-button": GlassButton,
  "liquid-button": LiquidButton,
  "magnetic-button": MagneticButton,
  "morph-button": MorphButton,
  "pour-button": PourButton,
  "roll-button": RollButton,
  "slide-button": SlideButton,
  "reading-line": ReadingLine,
  rose: Rose,
  "holo-card": HoloCard,
  "holo-hand": Hand,
  dust: Dust,
  develop: Develop,
  liquid: Liquid,
  pond: Pond,
  letter: Letter,
  sundial: Sundial,
  "lit-text": LitText,
  anatomy: Anatomy,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;

// A copy of mulberry32 (the harness can't import internal/).
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const photoCache = new Map<number, Promise<string>>();
function photo(i: number): Promise<string> {
  let p = photoCache.get(i);
  if (!p) {
    p = new Promise<string>((resolve, reject) => {
      const portrait = i % 2 === 0;
      const w = portrait ? 900 : 1100;
      const h = portrait ? 1100 : 900;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no 2d context"));
      const hue = (200 + i * 23) % 360;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, `hsl(${hue} 40% 78%)`);
      sky.addColorStop(1, `hsl(${hue} 40% 92%)`);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = `hsl(${hue} 30% ${55 - layer * 14}%)`;
        ctx.beginPath();
        ctx.moveTo(0, h);
        const base = h * (0.55 + layer * 0.14);
        for (let x = 0; x <= w; x += 20) {
          ctx.lineTo(x, base + Math.sin(x * 0.012 + layer * 2 + i) * 40 + Math.sin(x * 0.031 + layer) * 14);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }
      const rnd = mulberry32(i + 1);
      for (let k = 0; k < 400; k++) {
        const g = Math.floor(rnd() * 255);
        ctx.fillStyle = `rgb(${g} ${g} ${g} / 0.5)`;
        ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
      }
      canvas.toBlob(
        (blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("toBlob failed"))),
        "image/jpeg",
        0.9,
      );
    });
    photoCache.set(i, p);
  }
  return p;
}

const SENTENCE =
  "Thank you for coming all this way down the page. I make small, careful things for the web, and I would love to hear what you are making. Write any time; I read every letter.";

const box: ReactNode = (
  <div
    id="box"
    style={{
      display: "flex",
      gap: 16,
      padding: "24px 32px",
      width: 320,
      boxSizing: "border-box",
      background: "#e8e6e0",
    }}
  >
    <div id="box-a" style={{ width: 64, height: 48, background: "#c9c5bb" }} />
    <div id="box-b" style={{ width: 64, height: 48, background: "#c9c5bb" }} />
    <div id="box-c" data-anwyn-measure="third" style={{ width: 64, height: 48, background: "#c9c5bb" }} />
  </div>
);

async function substitute(value: unknown): Promise<unknown> {
  if (typeof value === "string") {
    const ph = /^\$photo:(\d+)$/.exec(value);
    if (ph) return photo(Number(ph[1]));
    const tx = /^\$text:(\d+)$/.exec(value);
    if (tx) {
      return Array.from({ length: Number(tx[1]) }, (_, k) => createElement("p", { key: k }, SENTENCE));
    }
    if (value === "$box") return box;
    return value;
  }
  if (Array.isArray(value)) return Promise.all(value.map(substitute));
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = await substitute(v);
    return out;
  }
  return value;
}

const range = [0, 1, 2, 3, 4];
const defaults: Record<string, Record<string, unknown>> = {
  dust: { src: "$photo:0", alt: "Fixture" },
  develop: { photos: range.map((i) => ({ src: "$photo:" + i, alt: "Fixture " + i, caption: "caption " + i })) },
  pond: { src: "$photo:1", alt: "Fixture" },
  letter: { children: "$text:3", seal: "A" },
  sundial: { latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu", place: "Kathmandu" },
  "lit-text": { children: "The difference between something good and something great is attention to detail." },
  anatomy: { show: "always", children: "$box" },
  button: { children: "Save changes" },
  rose: {},
  "holo-card": { label: "Fixture", children: "Card" },
  "reading-line": {},
};

interface MountOptions {
  width?: number;
  scrollIntoView?: boolean;
}

let root: Root | null = null;
let articleRoot: Root | null = null;

function unmount(): void {
  root?.unmount();
  articleRoot?.unmount();
  root = null;
  articleRoot = null;
  document.getElementById("article-host")?.remove();
}

/** Says when the piece's own effects have run: a parent's come after its children's. */
function Started({ then, children }: { then: () => void; children: ReactNode }): ReactNode {
  useEffect(then, [then]);
  return children;
}

async function mount(name: string, props?: Record<string, unknown>, options: MountOptions = {}): Promise<void> {
  unmount();
  const stage = document.getElementById("stage");
  const Piece = pieces[name];
  if (!stage || !Piece) throw new Error(`unknown piece ${name}`);
  stage.style.width = `${options.width ?? 480}px`;
  const resolved = (await substitute(props ?? defaults[name] ?? {})) as Record<string, unknown>;
  // Functions can't cross from the test into the page, so the confirming buttons get theirs here.
  if (name === "slide-button" || name === "hold-button") resolved.onConfirm = () => undefined;
  root = createRoot(stage);
  const own = root;
  const started = new Promise<void>((then) =>
    own.render(<Started then={then}>{createElement(Piece, resolved)}</Started>),
  );
  if (name === "reading-line") {
    const host = document.createElement("div");
    host.id = "article-host";
    document.body.insertBefore(host, document.getElementById("spacer-bottom"));
    articleRoot = createRoot(host);
    articleRoot.render(
      <article>
        {["One", "Two", "Three"].map((t) => (
          <section key={t}>
            <h2>{t}</h2>
            <p>{SENTENCE}</p>
            <p>{SENTENCE}</p>
          </section>
        ))}
      </article>,
    );
  }
  // Until then a piece hears nothing, and on a busy machine that can take a while.
  await started;
  await new Promise<void>((r) => requestAnimationFrame(() => r()));
  if (options.scrollIntoView ?? true) {
    const rect = stage.getBoundingClientRect();
    window.scrollTo(0, window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2);
  }
}

window.__anwyn = {
  mount,
  unmount,
  resetFrames: () => {
    window.__frames = 0;
  },
  frames: () => window.__frames,
  ready: true,
};

declare global {
  interface Window {
    __frames: number;
    __anwyn: {
      mount(name: string, props?: Record<string, unknown>, options?: MountOptions): Promise<void>;
      unmount(): void;
      resetFrames(): void;
      frames(): number;
      ready: boolean;
    };
  }
}
