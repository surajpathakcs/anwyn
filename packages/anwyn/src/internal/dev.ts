// Only what is read here. A project without Node's types, as Vite makes them, has none for it.
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function isDev(): boolean {
  try {
    // Bundlers replace this expression; without one, `process` may not exist.
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/** Logs a warning once per key, in development only. */
export function warnOnce(key: string, message: string): void {
  if (!isDev() || warned.has(key)) return;
  warned.add(key);
  console.warn(`[anwyn] ${message}`);
}
