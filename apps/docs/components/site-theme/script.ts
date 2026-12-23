export const KEY = "anwyn-docs-theme";

/**
 * Runs before the page is painted, so that a page you left dark never flashes light. A page in a frame has it too, and
 * hears about changes made outside it.
 */
export const themeScript = `(() => {
  const set = (theme) => {
    if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
  };
  try { set(localStorage.getItem("${KEY}")); } catch {}
  addEventListener("storage", (event) => event.key === "${KEY}" && set(event.newValue));
})()`;
