/**
 * C2.5 (T-C2.5): a scroll offset under either bar. Below a solid bar the scroll view starts at the bar's foot, so the page
 * rests at 0. Below a clear one it starts at the top of the screen and iOS rests the page at minus the bar's height (-74 on
 * an iPhone SE, -116 on a 17 Pro: measured 26 Dec 2026). `bar` is where the bar ends (HeaderHeightContext) and `frameTop`
 * where the scroll view starts, both from the top of the screen.
 */

/** How much of the scroll view the bar stands over: 0 under a solid bar, and where there is no bar. */
export const barOver = (bar: number, frameTop: number): number => Math.max(0, bar - frameTop);

/** `y` as an offset to scroll to: never further up than where the page rests. */
export const scrollY = (y: number, bar: number, frameTop: number): number => Math.max(0 - barOver(bar, frameTop), y);

/**
 * Whether the page stands below the bar with its first line in view: false once it is scrolled, and before iOS has put it
 * there (S-352: until then the page is at the top of the screen and everything reads too high). Half a point is a rounding.
 */
export const restsBelowBar = (contentTop: number, bar: number, frameTop: number): boolean =>
  bar > 0 && contentTop >= Math.max(frameTop, bar) - 0.5;

/** How far the page is scrolled from its rest, by the offset iOS gives: 0 at rest under either bar. `over`: barOver, above. */
export const fromRest = (offset: number, over: number): number => offset + over;
