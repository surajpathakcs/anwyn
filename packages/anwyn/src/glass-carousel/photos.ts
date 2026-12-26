// Fetches the pictures' pixels as they're wanted, each cropped and made the size it's shown at.
import { coverCrop, drawCrop, whenImageReady } from "../internal/image";
import type { Painter } from "./gl";

export interface Photo {
  texture: WebGLTexture | null;
  /** How far it has faded in, 0 to 1. */
  shown: number;
}

export interface Photos {
  readonly all: readonly Photo[];
  /** Asks for picture `i`, `width` by `height` device px. Safe to call every frame. */
  want: (i: number, width: number, height: number) => void;
  /** Resolves once every picture that has loaded so far can be drawn. */
  settled: () => Promise<unknown>;
  dispose: () => void;
}

/** Its pixels at the size asked for, or its own if that's smaller. */
async function crop(image: HTMLImageElement, width: number, height: number): Promise<TexImageSource | null> {
  const part = coverCrop(image.naturalWidth, image.naturalHeight, width, height);
  const scale = Math.min(1, part.sw / width);
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  try {
    // Off the main thread, so a strip in motion doesn't stumble over a large photograph.
    return await createImageBitmap(image, part.sx, part.sy, part.sw, part.sh, {
      resizeWidth: w,
      resizeHeight: h,
      resizeQuality: "high",
    });
  } catch {
    return drawCrop(image, part, w, h);
  }
}

export function createPhotos(
  painter: Painter,
  images: readonly HTMLImageElement[],
  on: { ready: () => void; refused: () => void },
): Photos {
  const all: Photo[] = images.map(() => ({ texture: null, shown: 0 }));
  const asked = images.map(() => 0); // the height it was last asked for at
  const jobs = new Set<Promise<void>>();
  const gone = new window.AbortController();

  const fetch = async (i: number, width: number, height: number): Promise<void> => {
    const image = images[i];
    try {
      await whenImageReady(image, gone.signal);
    } catch {
      if (!gone.signal.aborted) image.setAttribute("data-failed", ""); // its alt text shows instead
      return;
    }
    const pixels = await crop(image, width, height);
    if (gone.signal.aborted || asked[i] !== height || !pixels) return;
    const texture = painter.load(pixels);
    if ("close" in pixels) (pixels as ImageBitmap).close();
    if (!texture) {
      on.refused();
      return;
    }
    const photo = all[i];
    if (photo.texture) painter.drop(photo.texture);
    photo.texture = texture;
    on.ready();
  };

  return {
    all,
    want(i, width, height) {
      // A little larger is no reason to fetch it again: a window being dragged wider would ask at every step.
      if (asked[i] && height < asked[i] * 1.15) return;
      asked[i] = height;
      const loaded = images[i].complete;
      const job = fetch(i, width, height);
      if (!loaded) return void job;
      jobs.add(job);
      void job.finally(() => jobs.delete(job));
    },
    settled: () => Promise.all(jobs),
    dispose() {
      gone.abort();
      for (const { texture } of all) if (texture) painter.drop(texture);
      for (const image of images) image.removeAttribute("data-failed");
    },
  };
}
