import type { UploadRefusal } from "./types";

export interface Offered {
  name: string;
  type: string;
  size: number;
}

export interface Rules {
  accept?: string;
  maxSize?: number;
  /** How many more files there is room for. */
  room?: number;
}

const rulesOf = (accept: string): string[] =>
  accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);

const typeFits = (type: string, rule: string): boolean =>
  rule.endsWith("/*") ? type.startsWith(rule.slice(0, -1)) : type === rule;

export function accepts(file: Pick<Offered, "name" | "type">, accept = ""): boolean {
  const rules = rulesOf(accept);
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return (
    rules.length === 0 || rules.some((rule) => (rule.startsWith(".") ? name.endsWith(rule) : typeFits(type, rule)))
  );
}

/** While dragging, only types are known. False only when a file is certain to be refused. */
export function mightAccept(types: readonly string[], accept = ""): boolean {
  const rules = rulesOf(accept);
  if (rules.length === 0 || rules.some((rule) => rule.startsWith("."))) return true;
  return types.every((type) => type === "" || rules.some((rule) => typeFits(type.toLowerCase(), rule)));
}

/** Parts the files into those to take and those to refuse, each with why. */
export function sift<T extends Offered>(
  files: readonly T[],
  { accept, maxSize = Infinity, room = Infinity }: Rules,
): { taken: T[]; refused: { file: T; why: UploadRefusal }[] } {
  const taken: T[] = [];
  const refused: { file: T; why: UploadRefusal }[] = [];
  for (const file of files) {
    if (!accepts(file, accept)) refused.push({ file, why: "type" });
    else if (file.size > maxSize) refused.push({ file, why: "size" });
    else if (taken.length >= room) refused.push({ file, why: "count" });
    else taken.push(file);
  }
  return { taken, refused };
}
