/**
 * Remembers where `el` is, and says later whether it has moved. For a list that hangs from a button: much on a page can
 * scroll, and only what takes the button along matters. The middle counts, since a button may shrink while it's pressed.
 */
export function watchPlace(el: Element): () => boolean {
  const middle = (): [number, number] => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return [left + width / 2, top + height / 2];
  };
  const [x, y] = middle();
  return () => {
    const [nowX, nowY] = middle();
    return Math.abs(nowX - x) > 1 || Math.abs(nowY - y) > 1;
  };
}
