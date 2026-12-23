/** The count to show beside the hint, such as "21/24", and whether it's near enough to the end to matter. */
export function countOf(used: number, max: number): { text: string; near: boolean } {
  return { text: `${used}/${max}`, near: used > 0 && used >= max * 0.8 };
}
