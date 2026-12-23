// Where the messages stand in the page: in the body, or in the modal dialog on top. No React.
// All that is outside a modal dialog is inert, so a message out there can be seen and not pressed.

/** What text takes from around it. In a dialog the host hands these on as the body has them. */
const INHERITED = [
  "font-family",
  "font-style",
  "font-weight",
  "font-stretch",
  "font-variant",
  "line-height",
  "letter-spacing",
  "word-spacing",
  "text-transform",
  "text-indent",
  "text-shadow",
  "white-space",
  "direction",
  "cursor",
];

/** An element of our own, so that moving it moves nothing React knows the place of. */
export function createHost(): HTMLDivElement {
  const host = document.createElement("div");
  host.style.display = "contents";
  document.body.append(host);
  return host;
}

function isModal(el: Element): boolean {
  try {
    return el.matches(":modal");
  } catch {
    return false; // a browser that doesn't know the word
  }
}

const modals = (): Element[] => Array.from(document.querySelectorAll("dialog[open]")).filter(isModal);

/**
 * Keeps the host in the modal dialog that opened last, until the returned function sends it home.
 * `moved` is called around every move after the first placing, and has to call `go`.
 */
export function followDialogs(host: HTMLElement, moved: (go: () => void) => void): () => void {
  // Oldest first. Those open already are taken as they stand in the page, but only the one on top can hold the focus.
  let open = modals();
  const focused = open.find((dialog) => dialog.contains(document.activeElement));
  if (focused) open = [...open.filter((dialog) => dialog !== focused), focused];

  const put = (into: Element): void => {
    const body = into === document.body ? null : getComputedStyle(document.body);
    for (const name of INHERITED) {
      if (body) host.style.setProperty(name, body.getPropertyValue(name));
      else host.style.removeProperty(name);
    }
    into.append(host);
  };
  const place = (): void => {
    const into = open.at(-1) ?? document.body;
    if (host.parentElement !== into) moved(() => put(into));
  };
  const first = open.at(-1) ?? document.body;
  if (host.parentElement !== first) put(first);

  const watch = new MutationObserver((records) => {
    for (const { type, target } of records) {
      // Opened or closed: if it's still open it goes on top.
      if (type === "attributes") open = open.filter((dialog) => dialog !== target);
    }
    const now = modals();
    const kept = open.filter((dialog) => now.includes(dialog));
    open = [...kept, ...now.filter((dialog) => !kept.includes(dialog))];
    place();
  });
  watch.observe(document.documentElement, { subtree: true, childList: true, attributeFilter: ["open"] });

  return () => {
    watch.disconnect();
    open = [];
    if (host.isConnected) place(); // not once the Toaster has taken it out
  };
}
