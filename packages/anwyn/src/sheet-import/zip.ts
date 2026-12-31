// Opens the few files we need from a .xlsx, which is a zip. The browser does the unpacking.

/** More than this unpacked, and it isn't a list of rows, or it's meant to fill the memory. */
const MOST = 200 * 1024 * 1024;

/** Throws when it isn't one. */
export function unzip(bytes: ArrayBuffer): (name: string) => Promise<string | null> {
  const view = new DataView(bytes);
  // The list of files is at the end, before a comment of at most 65,535 bytes.
  let end = bytes.byteLength - 22;
  const least = Math.max(0, end - 65_535);
  while (end >= least && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < least) throw new Error("Not a zip");
  const files = new Map<string, { at: number; size: number; packed: boolean }>();
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left--) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error("A broken zip");
    const length = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(bytes, at + 46, length));
    files.set(name.replace(/^\//, ""), {
      at: view.getUint32(at + 42, true),
      size: view.getUint32(at + 20, true),
      packed: view.getUint16(at + 10, true) === 8,
    });
    at += 46 + length + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  let used = 0;
  return async (name) => {
    const file = files.get(name);
    if (!file) return null;
    const start = file.at + 30 + view.getUint16(file.at + 26, true) + view.getUint16(file.at + 28, true);
    const packed = new Blob([new Uint8Array(bytes, start, file.size)]).stream();
    const reader = (file.packed ? packed.pipeThrough(new DecompressionStream("deflate-raw")) : packed).getReader();
    const decoder = new TextDecoder();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      used += value.byteLength;
      if (used > MOST) {
        await reader.cancel();
        throw new Error("Too large");
      }
      text += decoder.decode(value, { stream: true });
    }
  };
}
