/** The photographs of the world: a small one that's there at once, and the sharp ones, fetched when they're wanted. */
import { PALETTE, PIXELS } from "./photo/small";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** A map from pole to pole, 180 W at its left edge: four bytes a pixel, the last for its lights by night. */
export interface GroundMap {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}

let small: GroundMap | undefined;
export function smallMap(): GroundMap {
  if (small) return small;
  const data = new Uint8Array(PIXELS.length * 4);
  for (let i = 0; i < PIXELS.length; i++) {
    const at = LETTERS.indexOf(PIXELS[i]) * 6;
    for (let c = 0; c < 3; c++) data[i * 4 + c] = parseInt(PALETTE.slice(at + c * 2, at + c * 2 + 2), 16);
  }
  return (small = { width: 128, height: 64, data });
}

/**
 * Imagery: NASA Earth Observatory (Blue Marble Next Generation, The Blue Marble, Black Marble 2016), changed for this
 * use. NASA doesn't endorse it. Keep this credit with the files in ./photo.
 */
export const PHOTOS = ["day", "clouds", "lights", "height"] as const;
export type Photos = Record<(typeof PHOTOS)[number], ImageBitmap>;

const read = async ({ default: packed }: { default: string }): Promise<ImageBitmap> => {
  // Not by fetch: a page may allow no data: addresses.
  const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
  return createImageBitmap(new Blob([bytes], { type: "image/avif" }), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
};

/** The sharp photographs, each in a chunk of its own. Rejects where they can't be fetched or read. */
export async function loadPhotos(): Promise<Photos> {
  const got = await Promise.allSettled([
    import("./photo/day").then(read),
    import("./photo/clouds").then(read),
    import("./photo/lights").then(read),
    import("./photo/height").then(read),
  ]);
  const all = got.flatMap((one) => (one.status === "fulfilled" ? [one.value] : []));
  if (all.length < got.length) {
    for (const one of all) one.close();
    throw new Error("Globe: the photographs of the world can't be read.");
  }
  const [day, clouds, lights, height] = all;
  return { day, clouds, lights, height };
}

/** The sharp photographs as one map, for a world that's painted without WebGL. */
export function flatten({ day, clouds, lights }: Photos, width = 1024): GroundMap | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = width / 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const [data, cloud, light] = [day, clouds, lights].map((photo) => {
    ctx.drawImage(photo, 0, 0, width, width / 2);
    return ctx.getImageData(0, 0, width, width / 2).data;
  });
  canvas.width = 0;
  for (let i = 0; i < data.length; i += 4) {
    const cover = (cloud[i] / 255) ** 1.1 * 0.96;
    for (let c = 0; c < 3; c++) data[i + c] += (233 - data[i + c]) * cover;
    data[i + 3] = light[i] * (1 - cover);
  }
  return { width, height: width / 2, data };
}
