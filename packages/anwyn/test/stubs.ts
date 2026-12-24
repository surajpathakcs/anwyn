import * as nodeTimers from "node:timers";
// Controllable fakes for the browser APIs the pieces use, for jsdom tests.

type Cb = (...args: never[]) => unknown;

let clock = 0;
let rafId = 0;
let rafQueue = new Map<number, FrameRequestCallback>();
let mediaState = new Map<string, boolean>();
let mediaLists = new Map<string, Set<FakeMediaList>>();
let observers = new Set<unknown>();
let ioList = new Set<FakeIO>();
let roList = new Set<FakeRO>();
let sizes = new WeakMap<Element, { width: number; height: number }>();
let timers = new Set<unknown>();
let listeners = new Map<string, number>();
let hiddenValue = false;
let installed = false;

const real: {
  setTimeout?: typeof setTimeout;
  clearTimeout?: typeof clearTimeout;
  setInterval?: typeof setInterval;
  clearInterval?: typeof clearInterval;
} = {};

class FakeMediaList {
  readonly media: string;
  private subs = new Set<EventListenerOrEventListenerObject>();
  onchange = null;
  constructor(media: string) {
    this.media = media;
    let set = mediaLists.get(media);
    if (!set) mediaLists.set(media, (set = new Set()));
    set.add(this);
  }
  get matches(): boolean {
    return mediaState.get(this.media) ?? false;
  }
  addEventListener(type: string, fn: EventListenerOrEventListenerObject): void {
    if (type === "change") this.subs.add(fn);
  }
  removeEventListener(type: string, fn: EventListenerOrEventListenerObject): void {
    if (type === "change") this.subs.delete(fn);
  }
  addListener(fn: EventListenerOrEventListenerObject): void {
    this.subs.add(fn);
  }
  removeListener(fn: EventListenerOrEventListenerObject): void {
    this.subs.delete(fn);
  }
  dispatchEvent(): boolean {
    return true;
  }
  fire(): void {
    const event = { matches: this.matches, media: this.media } as MediaQueryListEvent;
    for (const fn of [...this.subs]) {
      if (typeof fn === "function") fn.call(this, event);
      else fn.handleEvent(event);
    }
  }
}

class FakeIO {
  private targets = new Set<Element>();
  constructor(readonly callback: IntersectionObserverCallback) {
    observers.add(this);
    ioList.add(this);
  }
  observe(el: Element): void {
    this.targets.add(el);
  }
  unobserve(el: Element): void {
    this.targets.delete(el);
  }
  disconnect(): void {
    this.targets.clear();
    observers.delete(this);
    ioList.delete(this);
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  has(el: Element): boolean {
    return this.targets.has(el);
  }
  emit(el: Element, isIntersecting: boolean, ratio: number): void {
    const entry = { target: el, isIntersecting, intersectionRatio: ratio, time: clock } as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }
}

class FakeRO {
  private targets = new Set<Element>();
  constructor(readonly callback: ResizeObserverCallback) {
    observers.add(this);
    roList.add(this);
  }
  observe(el: Element): void {
    this.targets.add(el);
  }
  unobserve(el: Element): void {
    this.targets.delete(el);
  }
  disconnect(): void {
    this.targets.clear();
    observers.delete(this);
    roList.delete(this);
  }
  has(el: Element): boolean {
    return this.targets.has(el);
  }
  emit(el: Element, width: number, height: number): void {
    const entry = {
      target: el,
      contentRect: { width, height, x: 0, y: 0, top: 0, left: 0, right: width, bottom: height },
    } as ResizeObserverEntry;
    this.callback([entry], this as unknown as ResizeObserver);
  }
}

const listenerKey = (target: string, type: string, fn: unknown, options: unknown): string => {
  const capture =
    typeof options === "boolean" ? options : Boolean((options as { capture?: boolean } | undefined)?.capture);
  const ids = wrapId as WeakMap<object, number>;
  let id = 0;
  if (fn && (typeof fn === "object" || typeof fn === "function")) {
    id = ids.get(fn as object) ?? 0;
    if (!id) {
      id = ++fnCounter;
      ids.set(fn as object, id);
    }
  }
  return `${target}|${type}|${id}|${capture ? 1 : 0}`;
};
const wrapId = new WeakMap<object, number>();
let fnCounter = 0;

// React DOM installs this one on the document once, for the life of the page, and never removes it.
const REACT_OWN = new Set(["document|selectionchange"]);

function trackListeners(target: EventTarget, name: string): void {
  const add = target.addEventListener.bind(target);
  const remove = target.removeEventListener.bind(target);
  target.addEventListener = ((
    type: string,
    fn: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) => {
    const key = listenerKey(name, type, fn, options);
    if (!listeners.has(key) && !REACT_OWN.has(`${name}|${type}`)) {
      listeners.set(key, 1);
      const once = typeof options === "object" && options.once;
      if (once && fn) {
        const inner = fn;
        fn = (e: Event) => {
          listeners.delete(key);
          if (typeof inner === "function") inner.call(target, e);
          else inner.handleEvent(e);
        };
      }
    }
    add(type, fn, options);
  }) as typeof target.addEventListener;
  target.removeEventListener = ((
    type: string,
    fn: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ) => {
    listeners.delete(listenerKey(name, type, fn, options));
    remove(type, fn, options);
  }) as typeof target.removeEventListener;
}

/** Installs every stub below onto the jsdom window. Called once by setup-dom.ts. */
export function installStubs(): void {
  if (installed) return;
  installed = true;
  const w = window as unknown as Record<string, unknown>;

  w.matchMedia = (query: string) => new FakeMediaList(query);
  w.IntersectionObserver = FakeIO;
  w.ResizeObserver = FakeRO;
  w.requestAnimationFrame = (cb: FrameRequestCallback): number => {
    rafQueue.set(++rafId, cb);
    return rafId;
  };
  w.cancelAnimationFrame = (id: number): void => {
    rafQueue.delete(id);
  };
  globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
  globalThis.IntersectionObserver = FakeIO as unknown as typeof IntersectionObserver;
  globalThis.ResizeObserver = FakeRO as unknown as typeof ResizeObserver;

  performance.now = () => clock;
  // jsdom loads no typefaces, so they are always ready.
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready: Promise.resolve() } });
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hiddenValue });

  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  HTMLImageElement.prototype.decode = () => Promise.resolve();
  Element.prototype.animate = (() =>
    ({
      finished: Promise.resolve(),
      cancel() {},
      finish() {},
    }) as unknown as Animation) as typeof Element.prototype.animate;
  if (typeof (window as unknown as { PointerEvent?: unknown }).PointerEvent === "undefined") {
    class FakePointerEvent extends MouseEvent {
      pointerId: number;
      pointerType: string;
      isPrimary: boolean;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 1;
        this.pointerType = init.pointerType ?? "mouse";
        this.isPrimary = init.isPrimary ?? true;
      }
    }
    w.PointerEvent = FakePointerEvent;
    (globalThis as Record<string, unknown>).PointerEvent = FakePointerEvent;
  }
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.hasPointerCapture = () => false;
  window.scrollTo = ((x?: number | ScrollToOptions, y?: number) => {
    const top = typeof x === "object" ? (x.top ?? 0) : (y ?? 0);
    Object.defineProperty(window, "scrollY", { configurable: true, value: top });
    Object.defineProperty(window, "pageYOffset", { configurable: true, value: top });
  }) as typeof window.scrollTo;

  // Sizes set by resize().
  const sizeOf = (el: Element) => sizes.get(el);
  const defineSize = (name: string, key: "width" | "height") => {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get() {
        return sizeOf(this as Element)?.[key] ?? 0;
      },
    });
  };
  defineSize("clientWidth", "width");
  defineSize("clientHeight", "height");
  defineSize("offsetWidth", "width");
  defineSize("offsetHeight", "height");
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const s = sizeOf(this) ?? { width: 0, height: 0 };
    return {
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: s.width,
      bottom: s.height,
      width: s.width,
      height: s.height,
      toJSON() {
        return this;
      },
    } as DOMRect;
  };

  // Timer tracking.
  // Node's own timers, not jsdom's: jsdom's timers call the global setTimeout internally, which is
  // the wrapper below, so wrapping them recursed forever (e.g. on element.focus()).
  real.setTimeout = nodeTimers.setTimeout as unknown as typeof setTimeout;
  real.clearTimeout = nodeTimers.clearTimeout as unknown as typeof clearTimeout;
  real.setInterval = nodeTimers.setInterval as unknown as typeof setInterval;
  real.clearInterval = nodeTimers.clearInterval as unknown as typeof clearInterval;
  w.setTimeout = ((fn: Cb, ms?: number, ...args: never[]) => {
    const id: unknown = real.setTimeout?.(() => {
      timers.delete(id);
      return fn(...args);
    }, ms);
    timers.add(id);
    return id;
  }) as unknown as typeof setTimeout;
  w.clearTimeout = ((id: never) => {
    timers.delete(id);
    real.clearTimeout?.(id);
  }) as typeof clearTimeout;
  w.setInterval = ((fn: Cb, ms?: number, ...args: never[]) => {
    const id: unknown = real.setInterval?.(() => fn(...args), ms);
    timers.add(id);
    return id;
  }) as unknown as typeof setInterval;
  w.clearInterval = ((id: never) => {
    timers.delete(id);
    real.clearInterval?.(id);
  }) as typeof clearInterval;
  globalThis.setTimeout = window.setTimeout;
  globalThis.clearTimeout = window.clearTimeout;
  globalThis.setInterval = window.setInterval;
  globalThis.clearInterval = window.clearInterval;

  trackListeners(window, "window");
  trackListeners(document, "document");
}

/** matchMedia: every query starts false. setMedia flips one and fires its change listeners. */
export function setMedia(query: string, matches: boolean): void {
  mediaState.set(query, matches);
  for (const list of [...(mediaLists.get(query) ?? [])]) list.fire();
}

/** rAF: callbacks queue until you step. frames.step(ms = 16.667) runs one frame at now += ms. */
export const frames = {
  step(ms = 16.667): void {
    clock += ms;
    const batch = [...rafQueue];
    rafQueue = new Map();
    for (const [, cb] of batch) cb(clock);
  },
  run(count: number, ms = 16.667): void {
    for (let i = 0; i < count; i++) frames.step(ms);
  },
  pending(): number {
    return rafQueue.size;
  },
  now(): number {
    return clock;
  },
};

/** IntersectionObserver: nothing is in view until you say so. */
export function intersect(el: Element, isIntersecting: boolean, ratio = isIntersecting ? 1 : 0): void {
  for (const io of [...ioList]) if (io.has(el)) io.emit(el, isIntersecting, ratio);
}

/**
 * ResizeObserver: no sizes until you say so. Fires the element's observers with that size, and makes
 * el.getBoundingClientRect (at x 0, y 0 unless the test overrides it), clientWidth/clientHeight and
 * offsetWidth/offsetHeight return it.
 */
export function resize(el: Element, width: number, height: number): void {
  sizes.set(el, { width, height });
  for (const ro of [...roList]) if (ro.has(el)) ro.emit(el, width, height);
}

/** document.hidden control; fires visibilitychange. */
export function setHidden(hidden: boolean): void {
  hiddenValue = hidden;
  document.dispatchEvent(new window.Event("visibilitychange"));
}

/** How many setTimeout/setInterval timers created since the last resetStubs() are still pending. */
export const pendingTimers = (): number => timers.size;

/**
 * Throws if anything is still live: queued rAF callbacks, active observers (observe without disconnect),
 * pending setTimeout/setInterval created after the last resetStubs(), or window/document listeners added
 * after resetStubs() and not removed (tracked by wrapping addEventListener/removeEventListener).
 */
export function assertClean(): void {
  const problems: string[] = [];
  if (rafQueue.size) problems.push(`${rafQueue.size} queued animation frame(s)`);
  if (observers.size) problems.push(`${observers.size} live observer(s)`);
  if (timers.size) problems.push(`${timers.size} pending timer(s)`);
  if (listeners.size)
    problems.push(`${listeners.size} window/document listener(s): ${[...listeners.keys()].join(", ")}`);
  if (problems.length) throw new Error(`Not clean: ${problems.join("; ")}`);
}

/** Clears queues, observers, listener tracking and media state. Call in beforeEach. */
export function resetStubs(): void {
  rafQueue = new Map();
  mediaState = new Map();
  mediaLists = new Map();
  observers = new Set();
  ioList = new Set();
  roList = new Set();
  sizes = new WeakMap();
  for (const id of timers) {
    real.clearTimeout?.(id as never);
    real.clearInterval?.(id as never);
  }
  timers = new Set();
  listeners = new Map();
  hiddenValue = false;
}

/** jsdom can't show a dialog. Like a browser, this says it closed a moment later, when it may be open again. */
export function fakeDialogs(): void {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.show = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return;
    this.open = false;
    queueMicrotask(() => this.dispatchEvent(new window.Event("close")));
  };
}
