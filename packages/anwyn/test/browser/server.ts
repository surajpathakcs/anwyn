import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AddressInfo } from "node:net";

const here = dirname(fileURLToPath(import.meta.url));
const pkgDist = join(here, "..", "..", "dist");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".vtt": "text/vtt; charset=utf-8",
};

// A 900 x 1100 landscape, served without CORS headers so tests can check cross-origin behaviour.
const FIXTURE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100" viewBox="0 0 900 1100">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb8c9"/><stop offset="1" stop-color="#e9eef0"/></linearGradient></defs>
<rect width="900" height="1100" fill="url(#s)"/>
<circle cx="650" cy="380" r="70" fill="#f5ecd2"/>
<path d="M0 760 Q 200 640 420 740 T 900 700 V1100 H0 Z" fill="#7d8f86"/>
<path d="M0 880 Q 260 780 500 870 T 900 840 V1100 H0 Z" fill="#4f6259"/>
</svg>`;

/** Starts a static server on an ephemeral port. Another call is another port, so another origin. */
export function startServer(): Promise<{ url: string; close(): Promise<void> }> {
  const server = createServer((req, res) => {
    void (async () => {
      const path = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/");
      if (path.includes("..")) {
        res.writeHead(400).end();
        return;
      }
      if (path === "/favicon.ico") {
        res.writeHead(204).end();
        return;
      }
      let file: string | null = null;
      if (path === "/") file = join(here, "index.html");
      else if (path.startsWith("/dist/")) file = join(here, "dist", path.slice(6));
      else if (path.startsWith("/pkg/")) file = join(pkgDist, path.slice(5));
      else if (/^\/film\.\w+$/.test(path)) file = join(here, path);
      else if (path === "/fixture.svg") {
        res.writeHead(200, { "content-type": TYPES[".svg"] }).end(FIXTURE_SVG);
        return;
      }
      if (!file) {
        res.writeHead(404).end();
        return;
      }
      try {
        const body = await readFile(file);
        const ext = file.slice(file.lastIndexOf("."));
        const type = { "content-type": TYPES[ext] ?? "application/octet-stream" };
        // A film is asked for in parts, and can only be moved about in if they're given.
        const [, from, to] = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "") ?? [];
        if (!from) {
          res.writeHead(200, { ...type, "accept-ranges": "bytes" }).end(body);
          return;
        }
        const end = to ? Math.min(Number(to), body.length - 1) : body.length - 1;
        res
          .writeHead(206, { ...type, "content-range": `bytes ${from}-${String(end)}/${String(body.length)}` })
          .end(body.subarray(Number(from), end + 1));
      } catch {
        res.writeHead(404).end();
      }
    })();
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        url: `http://127.0.0.1:${port}`,
        close: () =>
          new Promise<void>((done) => {
            server.closeAllConnections();
            server.close(() => done());
          }),
      });
    });
  });
}
