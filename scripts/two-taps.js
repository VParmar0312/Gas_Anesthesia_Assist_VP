/**
 * S-888 (41): taps of a finger, each at its own point ({ x, y }) and its own time in ms from the first, by the page's own clock. For
 * motion-check.js, second-tap-check.js and bug-bash-taps-check.js. A tap that waits for the answer to the last one is 20 to 60 ms
 * late, so these are sent without waiting. Gives the times the page saw, or null when one is more than 25 ms off: a busy Mac spreads them.
 */
const MISSED = 25;
async function taps(page, points, at, rest = 900) {
  await page.evaluate(() => { window.downs = []; window.sees ??= addEventListener("pointerdown", (e) => window.downs.push(e.timeStamp), true) ?? 1; });
  const cdp = await page.context().newCDPSession(page);
  const tap = ({ x, y }) => Promise.all([cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }), cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })]);
  await Promise.all(points.map((p, i) => new Promise((done) => setTimeout(done, at[i])).then(() => tap(p))));
  await page.waitForTimeout(rest);
  await cdp.detach();
  const seen = await page.evaluate(() => window.downs.map((t) => Math.round(t - window.downs[0])));
  return seen.length === at.length && seen.every((t, i) => Math.abs(t - at[i]) <= MISSED) ? seen : null;
}
/** Two of them, `gap` ms apart: the gap it had, or null. */
const twoTaps = async (page, one, two, gap, rest) => (await taps(page, [one, two], [0, gap], rest))?.[1] ?? null;
/** Thrown by a row whose two taps came too far apart; `again` runs the row anew, six times at most. */
class Missed extends Error {
  constructor(gap) {
    super(`two taps ${gap} ms apart: six tries missed`);
  }
}
async function again(run) {
  for (let i = 1; ; i++)
    try {
      return await run();
    } catch (e) {
      if (!(e instanceof Missed) || i === 6) throw e;
    }
}
module.exports = { taps, twoTaps, Missed, again };
