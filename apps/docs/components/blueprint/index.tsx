import type { ReactElement } from "react";
import type { Slug } from "@/content/pieces";
import { AnatomyBlueprint } from "./anatomy";
import { BentoBlueprint } from "./bento";
import { ButtonBlueprint } from "./button";
import { CommandMenuBlueprint } from "./command-menu";
import { CounterBlueprint } from "./counter";
import { DevelopBlueprint } from "./develop";
import { DialogBlueprint } from "./dialog";
import { DustBlueprint } from "./dust";
import { HoloCardBlueprint } from "./holo-card";
import { LetterBlueprint } from "./letter";
import { LiquidBlueprint } from "./liquid";
import { LitTextBlueprint } from "./lit-text";
import { SceneBlueprint } from "./scene";
import { CompareBlueprint } from "./compare";
import { CarouselBlueprint } from "./carousel";
import { ProgressBlueprint } from "./progress";
import { NavbarBlueprint } from "./navbar";
import { AccordionBlueprint } from "./accordion";
import { LightboxBlueprint } from "./lightbox";
import { TooltipBlueprint } from "./tooltip";
import { DatePickerBlueprint } from "./date-picker";
import { MenuBlueprint } from "./menu";
import { TableBlueprint } from "./table";
import { ChartBlueprint } from "./chart";
import { UploadBlueprint } from "./upload";
import { ChatBlueprint } from "./chat";
import { SliderBlueprint } from "./slider";
import { ChoiceBlueprint } from "./choice";
import { DockBlueprint } from "./dock";
import { MarqueeBlueprint } from "./marquee";
import { StackBlueprint } from "./stack";
import { SwipeRowBlueprint } from "./swipe-row";
import { PageTransitionBlueprint } from "./page-transition";
import { PondBlueprint } from "./pond";
import { ReadingLineBlueprint } from "./reading-line";
import { RoseBlueprint } from "./rose";
import { SortableBlueprint } from "./sortable";
import { SundialBlueprint } from "./sundial";
import { CodeBlueprint } from "./code";
import { VideoBlueprint } from "./video";
import { PanelsBlueprint } from "./panels";
import { ComboboxBlueprint } from "./combobox";
import { TimelineBlueprint } from "./timeline";
import { BookingBlueprint } from "./booking";
import { CropBlueprint } from "./crop";
import { FieldsBlueprint } from "./fields";
import { FormBlueprint } from "./form";
import { HeadlineBlueprint } from "./headline";
import { PeekBlueprint } from "./peek";
import { GalleryBlueprint } from "./gallery";
import { BoardBlueprint } from "./board";
import { TourBlueprint } from "./tour";
import { SignatureBlueprint } from "./signature";
import { PopoverBlueprint } from "./popover";
import { ColorPickerBlueprint } from "./color-picker";
import { AvatarBlueprint } from "./avatar";
import { BadgeBlueprint } from "./badge";
import { AlertBlueprint } from "./alert";
import { BreadcrumbsBlueprint } from "./breadcrumbs";
import { PaginationBlueprint } from "./pagination";
import { ResizableBlueprint } from "./resizable";
import { EventCalendarBlueprint } from "./event-calendar";
import { WordsBlueprint } from "./words";
import { EdgeBlueprint } from "./edge";
import { LinksBlueprint } from "./links";
import { FramesBlueprint } from "./frames";
import { TerminalBlueprint } from "./terminal";
import { TraceBlueprint } from "./trace";
import { SourcesBlueprint } from "./sources";
import { QuestionsBlueprint } from "./questions";
import { TimePickerBlueprint } from "./time-picker";
import { ConfirmBlueprint } from "./confirm";
import { CopyBlueprint } from "./copy";
import { EmptyBlueprint } from "./empty";
import { LoaderBlueprint } from "./loader";
import { StatBlueprint } from "./stat";
import { QrBlueprint } from "./qr";
import { GlassCarouselBlueprint } from "./glass-carousel";
import { GlobeBlueprint } from "./globe";
import { BackdropBlueprint } from "./backdrop";
import { DataGridBlueprint } from "./data-grid";
import { EditorBlueprint } from "./editor";
import { DataTableBlueprint } from "./data-table";
import { FlowBlueprint } from "./flow";
import { SheetImportBlueprint } from "./sheet-import";
import { PieBlueprint } from "./pie";
import { MarkdownBlueprint } from "./markdown";
import { FiltersBlueprint } from "./filters";
import { NotificationsBlueprint } from "./notifications";
import { TagFieldBlueprint } from "./tag-field";
import { MentionFieldBlueprint } from "./mention-field";
import { PhoneFieldBlueprint } from "./phone-field";
import { MaskedFieldBlueprint } from "./masked-field";
import { RatingBlueprint } from "./rating";
import { ToggleGroupBlueprint } from "./toggle-group";
import { ScrollAreaBlueprint } from "./scroll-area";
import { SidebarBlueprint } from "./sidebar";
import { ApproachBlueprint } from "./approach";
import { SidewaysBlueprint } from "./sideways";
import { ActivityBlueprint } from "./activity";
import { TreeBlueprint } from "./tree";
import { EmbedBlueprint } from "./embed";
import { TabsBlueprint } from "./tabs";
import { InputBlueprint } from "./input";
import { SelectBlueprint } from "./select";
import { ThemeSwitchBlueprint } from "./theme-switch";
import { SkeletonBlueprint } from "./skeleton";
import { SelectionBlueprint } from "./selection";
import { ToastBlueprint } from "./toast";

export const drawings: Record<Slug, () => ReactElement> = {
  button: ButtonBlueprint,
  liquid: LiquidBlueprint,
  dialog: DialogBlueprint,
  input: InputBlueprint,
  select: SelectBlueprint,
  "theme-switch": ThemeSwitchBlueprint,
  skeleton: SkeletonBlueprint,
  selection: SelectionBlueprint,
  toast: ToastBlueprint,
  "command-menu": CommandMenuBlueprint,
  scene: SceneBlueprint,
  compare: CompareBlueprint,
  carousel: CarouselBlueprint,
  "glass-carousel": GlassCarouselBlueprint,
  progress: ProgressBlueprint,
  navbar: NavbarBlueprint,
  accordion: AccordionBlueprint,
  lightbox: LightboxBlueprint,
  tooltip: TooltipBlueprint,
  "date-picker": DatePickerBlueprint,
  menu: MenuBlueprint,
  table: TableBlueprint,
  chart: ChartBlueprint,
  upload: UploadBlueprint,
  chat: ChatBlueprint,
  slider: SliderBlueprint,
  choice: ChoiceBlueprint,
  dock: DockBlueprint,
  marquee: MarqueeBlueprint,
  stack: StackBlueprint,
  "swipe-row": SwipeRowBlueprint,
  "page-transition": PageTransitionBlueprint,
  code: CodeBlueprint,
  video: VideoBlueprint,
  panels: PanelsBlueprint,
  combobox: ComboboxBlueprint,
  timeline: TimelineBlueprint,
  booking: BookingBlueprint,
  crop: CropBlueprint,
  fields: FieldsBlueprint,
  form: FormBlueprint,
  headline: HeadlineBlueprint,
  peek: PeekBlueprint,
  gallery: GalleryBlueprint,
  board: BoardBlueprint,
  tour: TourBlueprint,
  signature: SignatureBlueprint,
  sidebar: SidebarBlueprint,
  approach: ApproachBlueprint,
  sideways: SidewaysBlueprint,
  activity: ActivityBlueprint,
  tree: TreeBlueprint,
  embed: EmbedBlueprint,
  tabs: TabsBlueprint,
  counter: CounterBlueprint,
  bento: BentoBlueprint,
  sortable: SortableBlueprint,
  rose: RoseBlueprint,
  pond: PondBlueprint,
  dust: DustBlueprint,
  develop: DevelopBlueprint,
  letter: LetterBlueprint,
  "holo-card": HoloCardBlueprint,
  sundial: SundialBlueprint,
  "reading-line": ReadingLineBlueprint,
  "lit-text": LitTextBlueprint,
  anatomy: AnatomyBlueprint,
  popover: PopoverBlueprint,
  "color-picker": ColorPickerBlueprint,
  avatar: AvatarBlueprint,
  badge: BadgeBlueprint,
  alert: AlertBlueprint,
  breadcrumbs: BreadcrumbsBlueprint,
  pagination: PaginationBlueprint,
  resizable: ResizableBlueprint,
  "event-calendar": EventCalendarBlueprint,
  words: WordsBlueprint,
  edge: EdgeBlueprint,
  links: LinksBlueprint,
  frames: FramesBlueprint,
  terminal: TerminalBlueprint,
  trace: TraceBlueprint,
  sources: SourcesBlueprint,
  questions: QuestionsBlueprint,
  "time-picker": TimePickerBlueprint,
  confirm: ConfirmBlueprint,
  copy: CopyBlueprint,
  empty: EmptyBlueprint,
  loader: LoaderBlueprint,
  stat: StatBlueprint,
  qr: QrBlueprint,
  globe: GlobeBlueprint,
  backdrop: BackdropBlueprint,
  "data-grid": DataGridBlueprint,
  editor: EditorBlueprint,
  "data-table": DataTableBlueprint,
  flow: FlowBlueprint,
  "sheet-import": SheetImportBlueprint,
  pie: PieBlueprint,
  markdown: MarkdownBlueprint,
  filters: FiltersBlueprint,
  notifications: NotificationsBlueprint,
  "tag-field": TagFieldBlueprint,
  "mention-field": MentionFieldBlueprint,
  "phone-field": PhoneFieldBlueprint,
  "masked-field": MaskedFieldBlueprint,
  rating: RatingBlueprint,
  "toggle-group": ToggleGroupBlueprint,
  "scroll-area": ScrollAreaBlueprint,
};

export function Drawing({ slug }: { slug: Slug }) {
  const D = drawings[slug];
  return <D />;
}
