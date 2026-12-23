/** How far across the thumb is, 0 off to 1 on, after a finger has moved `dx` pixels towards "on". */
export function dragged(on: boolean, dx: number, travel: number): number {
  const from = on ? 1 : 0;
  return travel > 0 ? Math.min(1, Math.max(0, from + dx / travel)) : from;
}

/** Which side it settles on when let go. Exactly half way stays where it started. */
export function lands(at: number, was: boolean): boolean {
  return at === 0.5 ? was : at > 0.5;
}
