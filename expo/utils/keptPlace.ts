/**
 * S-668: where a page stands after its content changed size. Same width: where it was (an accordion that opens or closes
 * leaves the scroll to iOS, as before). A new width, as when an iPhone Duo is opened or closed: the same part of the page
 * in proportion, with something still on the screen. `view` is the height of the scroll view as last laid out. Read at the
 * very end, the page may stand past its content by the room iOS adds for the tab bar and the home bar: it keeps that room.
 * `steady` is a page whose first lines iOS holds in place itself: it is only kept from standing past its end.
 * C2.5: `over` is how much of the top of the scroll view a clear bar stands over (utils/barOffset.ts), so the page's first
 * line is at `y` = -over and the part read is measured from there.
 */
export function keptPlace(
  before: { y: number; view: number; width: number; height: number },
  now: { width: number; height: number },
  steady = false,
  over = 0,
): number {
  const { y, view, width, height } = before;
  if (!width || !height || y + over <= 0 || Math.abs(now.width - width) < 1) return y;
  const bars = height > view ? Math.max(0, y - (height - view)) : 0;
  const same = steady ? y : bars ? Infinity : ((y + over) * now.height) / height - over;
  return Math.max(0 - over, Math.min(same, now.height - view + bars));
}
