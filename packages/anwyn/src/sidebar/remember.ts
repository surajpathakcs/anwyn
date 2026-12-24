// The folding kept in localStorage, which may be shut to us.

export function recall(key: string): boolean | null {
  try {
    const kept = localStorage.getItem(key);
    return kept === null ? null : kept === "1";
  } catch {
    return null;
  }
}

export function keep(key: string, folded: boolean): void {
  try {
    localStorage.setItem(key, folded ? "1" : "0");
  } catch {
    // Private windows and full storage: it just isn't kept.
  }
}

/** Run by the server's HTML before the first paint: folds the script's parent as it was left. */
export function earlyScript(key: string): string {
  const name = JSON.stringify(key).replace(/</g, "\\u003c");
  return `try{var v=localStorage.getItem(${name});if(v!==null)document.currentScript.parentNode.toggleAttribute("data-anwyn-folded",v==="1")}catch(e){}`;
}
