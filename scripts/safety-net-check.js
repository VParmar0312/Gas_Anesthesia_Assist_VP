#!/usr/bin/env node
/**
 * U2.5 (S-079): drive a real render error through the safety net (expo/features/SafetyNet.tsx) on a web
 * export made for the check, and check that the fallback's ways out land on a screen that draws, not back on the
 * fallback.
 *
 *   cd expo && EXPO_PUBLIC_GAS_CRASH_PROBE=1 npx expo export --platform web --output-dir /tmp/gas-probe-web
 *   cd .. && node scripts/safety-net-check.js /tmp/gas-probe-web [--port 0]
 *
 * The crash comes from expo/features/dev/crashProbe.ts: the script sets globalThis.__GAS_CRASH__ to a site name before
 * the app loads, and that screen throws while it draws. Only an export made with EXPO_PUBLIC_GAS_CRASH_PROBE=1 (or a
 * development build) has the probe switched on, so an ordinary export fails the first crash check with a hint.
 *
 * Checks, each in a fresh browser context (synthetic data only, no network beyond the local server):
 *   control         no crash asked for: the OR tab draws and the fallback is absent
 *   or-home         the OR tab's home throws: Crisis opens the crisis list, which draws first in its stack (the failing
 *                   home is not under it), and a protocol opens from it
 *   today-home      Today's home throws: "Open storage recovery" opens Preferences, whose Storage recovery opens
 *                   (the fallback says "open another tab": the tab bar is still there)
 *   today-crisis    Today's home throws: Crisis opens the crisis list
 *   today-about     the storage recovery screen itself (/today/about) throws, opened by link: storage recovery is on
 *                   the fallback itself and unfolds, with no "Open storage recovery" button (it would open the same
 *                   failing screen), and Crisis opens the crisis list (S-116)
 *   tool-link       a root-stack screen opened by link (/tool/percent) throws: Crisis opens the crisis list; the
 *                   fallback does not say "open another tab" (no tab bar there)
 *   tool-tab        the same screen opened from the OR tab's Tools (4-2-1 arithmetic) throws: the fallback or Today is
 *                   left on screen (never a blank one) and its Crisis opens the crisis list
 *   tabs-layout     the tabs' layout throws (root net): Crisis opens the v1.0.0 crisis protocols on the root stack, and
 *                   storage recovery is on the fallback itself; the fallback does not say "open another tab"
 *   tabs-start      the same on an ordinary start, at "/" (S-874): the failure drops the path back to "/", which leads
 *                   into the tabs again; the fallback stays on screen, with the same ways out
 *   or-crisis       the crisis list itself (/or/crisis) throws, opened by link: the fallback offers the root Crisis
 *                   instead of the chip (which would open the same failing list), and it opens the v1.0.0 crisis
 *                   protocols, which draw. Opened from Today's Crisis chip: the fallback (as above) or the OR home is
 *                   left on screen, never a blank one, and a protocol opens from there
 * "Draws" means the screen's own text is on top at its centre point (document.elementFromPoint), and the fallback's
 * title is not on top for 1.5 s after; a hidden tab keeps its fallback mounted behind the shown one, so a plain
 * visibility test would not do. Exit code 1 when any check fails.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const takePort = require("./port-arg");

const port = takePort(0);
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));

const dist = path.resolve(process.argv[2] || "expo/dist");
if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error(`No web export at ${dist}. Run: cd expo && EXPO_PUBLIC_GAS_CRASH_PROBE=1 npx expo export --platform web --output-dir <dir>`);
  process.exit(2);
}
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f + ".html";
    f = f.startsWith(dist) && fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

/** features/safetyNetModel.ts FALLBACK_TITLE and OPEN_RECOVERY; features/CrisisChip.tsx's spoken name. */
const FALLBACK = "This screen stopped working";
const RECOVERY_BUTTON = "Open storage recovery";
const CRISIS_CHIP = "Crisis scenarios";
/** features/safetyNetModel.ts ROOT_CRISIS_LABEL: the root fallback's Crisis when the tabs' layout failed. */
const ROOT_CRISIS_LABEL = "Crisis protocols";
/**
 * features/safetyNetModel.ts FALLBACK_TEXT and FALLBACK_TEXT_ROOT (S-116): a tab's own fallback names another tab; a
 * fallback with no tab bar under it (a root-stack screen, or the tabs' layout itself failed) does not.
 * tests/safety-net.test.ts pins both strings to the model's.
 */
const TEXT_TABS = "Nothing you saved has changed. Crisis protocols still open from here. Try again, or open another tab. If this keeps happening, storage recovery can restore the previous copy of your data.";
const TEXT_ROOT = "Nothing you saved has changed. Crisis protocols still open from here. Try again. If this keeps happening, storage recovery can restore the previous copy of your data.";
const OTHER_TAB = /open another tab/;
/** features/Recovery.tsx's accordion title ("+ Title" while folded) and its first kind of button. */
const RECOVERY_HERE = /^[+\u2212-]? ?Recover or reset a local store$/;

const results = [];
const check = (name, ok, got) => {
  results.push(ok);
  console.log(`${ok ? "OK  " : "FAIL"} ${name}${ok ? "" : ` (got ${got})`}`);
};

server.listen(port, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();

  /** True when an element whose text is `text` (string: exact; RegExp: test) is drawn on top at its centre. */
  const onTop = (page, text) =>
    page.evaluate(
      ([src, flags, exact]) => {
        const match = exact != null ? (t) => t === exact : (t) => new RegExp(src, flags).test(t);
        const els = [...document.querySelectorAll("body *")].filter(
          (e) => match((e.textContent || "").trim()) && ![...e.children].some((c) => match((c.textContent || "").trim())),
        );
        return els.some((e) => {
          const r = e.getBoundingClientRect();
          if (!r.width || !r.height) return false;
          const x = r.left + r.width / 2, y = r.top + r.height / 2;
          if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
          const hit = document.elementFromPoint(x, y);
          return !!hit && (e === hit || e.contains(hit) || hit.contains(e));
        });
      },
      text instanceof RegExp ? [text.source, text.flags, null] : [null, null, text],
    );
  const waitOnTop = async (page, text, timeout = 8000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await onTop(page, text)) return true;
      await page.waitForTimeout(150);
    }
    return false;
  };
  const waitOff = async (page, text, timeout = 4000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (!(await onTop(page, text))) return true;
      await page.waitForTimeout(150);
    }
    return false;
  };
  /** True when the text is not on top for the whole settle time (the fallback must not come back). */
  const staysAway = async (page, text, settle = 1500) => {
    const end = Date.now() + settle;
    while (Date.now() < end) {
      if (await onTop(page, text)) return false;
      await page.waitForTimeout(150);
    }
    return true;
  };

  async function open(site, route) {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce", serviceWorkers: "block" });
    if (site) await ctx.addInitScript((s) => { globalThis.__GAS_CRASH__ = s; }, site);
    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e.message || e)));
    await page.goto(base + route, { waitUntil: "networkidle" });
    return { ctx, page, errors };
  }
  const button = (page, name) => page.getByRole("button", { name, exact: true }).filter({ visible: true }).first();
  /** The button named `name` that is drawn on top, or null (a hidden tab's fallback has the same buttons behind). */
  async function buttonOnTop(page, name) {
    const all = page.getByRole("button", { name, exact: true });
    for (let i = 0; i < (await all.count()); i++) {
      const b = all.nth(i);
      if (!(await b.isVisible())) continue;
      await b.scrollIntoViewIfNeeded().catch(() => {});
      const box = await b.boundingBox();
      if (!box) continue;
      const top = await page.evaluate(
        ([x, y, n]) => {
          const hit = document.elementFromPoint(x, y);
          const owner = hit && hit.closest("[role=button],button");
          return !!owner && (owner.getAttribute("aria-label") || owner.textContent || "").trim().startsWith(n);
        },
        [box.x + box.width / 2, box.y + box.height / 2, name],
      );
      if (top) return b;
    }
    return null;
  }
  /** Taps the button that is on top. */
  async function tapOnTop(page, name) {
    const b = await buttonOnTop(page, name);
    if (!b) throw new Error(`no "${name}" button on top`);
    return b.click();
  }

  const FALLBACK_ON = (page, timeout) => waitOnTop(page, FALLBACK, timeout);
  /** The crisis list drew: its title and its source notice are on top, and the fallback stays away. */
  async function crisisListDrew(page) {
    const title = await waitOnTop(page, "Crisis scenarios");
    const notice = await onTop(page, /^These summaries are checked against their sources/);
    const away = await staysAway(page, FALLBACK);
    return { ok: title && notice && away, got: `title ${title}, notice ${notice}, fallback away ${away}, url ${page.url()}` };
  }

  try {
    {
      const { ctx, page, errors } = await open(null, "/or");
      const fell = await waitOnTop(page, FALLBACK, 3000);
      const chip = await button(page, CRISIS_CHIP).count();
      check("control: with no crash asked for, the OR tab draws without the fallback", !fell && chip > 0, `fallback ${fell}, chip ${chip}, errors ${errors.length}`);
      await ctx.close();
    }

    {
      const { ctx, page } = await open("or-home", "/or");
      const fell = await FALLBACK_ON(page);
      check("or-home: a render error on the OR tab's home shows the fallback", fell, `fallback ${fell}; an ordinary export never crashes: export with EXPO_PUBLIC_GAS_CRASH_PROBE=1`);
      if (fell) {
        await tapOnTop(page, CRISIS_CHIP);
        const r = await crisisListDrew(page);
        check("or-home: the fallback's Crisis opens the crisis list, which draws", r.ok, r.got);
        // The kit draws its own Back only on the first screen of a stack (components/ui/index.tsx ownBack), so a Back
        // here shows the failing OR home is not under the list (a stack draws every screen it holds).
        const first = await waitOnTop(page, "Back", 2000);
        check("or-home: the crisis list is first in its stack (the failing home was taken out)", first, `kit Back on top ${first}`);
        if (r.ok) {
          await page.getByText("Malignant hyperthermia", { exact: true }).filter({ visible: true }).first().click();
          const left = await waitOff(page, "Crisis scenarios");
          const away = await staysAway(page, FALLBACK);
          const heading = await waitOnTop(page, /hyperthermia/i, 4000);
          check("or-home: a protocol opens from that crisis list and draws", left && away && heading, `left list ${left}, fallback away ${away}, protocol text ${heading}, url ${page.url()}`);
        }
      }
      await ctx.close();
    }

    {
      const { ctx, page } = await open("today-home", "/today");
      const fell = await FALLBACK_ON(page);
      check("today-home: a render error on Today's home shows the fallback", fell, `fallback ${fell}`);
      if (fell) {
        const tabs = await onTop(page, TEXT_TABS);
        check("today-home: a tab's fallback says to try again or open another tab", tabs, `tab wording on top ${tabs}, root wording on top ${await onTop(page, TEXT_ROOT)}`);
        await tapOnTop(page, RECOVERY_BUTTON);
        const prefs = await waitOnTop(page, "Preferences & data");
        // S-416: a tap on the same spot this soon after the page opened is refused as a bounce (utils/tapGuard.ts).
        await page.waitForTimeout(600);
        // The section row reads "+ Data: export, backup, import, recovery" (the sign shows it is folded).
        await page.getByText(/Data: export, backup, import, recovery$/).filter({ visible: true }).first().click();
        // Accordion titles read "+ Title" while folded.
        const row = page.getByText(/^\+? ?Storage recovery$/).filter({ visible: true }).first();
        await row.waitFor({ timeout: 5000 }).catch(() => {});
        await row.scrollIntoViewIfNeeded().catch(() => {});
        const drew = await waitOnTop(page, /^\+? ?Storage recovery$/);
        const away = await staysAway(page, FALLBACK);
        check("today-home: Open storage recovery opens Preferences, and its Storage recovery opens", prefs && drew && away, `preferences ${prefs}, storage recovery ${drew}, fallback away ${away}, url ${page.url()}`);
      }
      await ctx.close();
    }

    {
      const { ctx, page } = await open("today-home", "/today");
      const fell = await FALLBACK_ON(page);
      if (fell) {
        await tapOnTop(page, CRISIS_CHIP);
        const r = await crisisListDrew(page);
        check("today-crisis: on a Today crash, the fallback's Crisis opens the crisis list", r.ok, r.got);
      } else check("today-crisis: on a Today crash, the fallback's Crisis opens the crisis list", false, "no fallback");
      await ctx.close();
    }

    {
      // S-116: the storage recovery screen itself throws. The Today tab's net catches it on /today/about, the very
      // path "Open storage recovery" pushes, so the button would be a dead end (same path, the net never clears):
      // recovery must be on the fallback itself. Opened by link only: reached from inside the app the crash clears the
      // Today stack's state and Today's home draws instead (the tool-tab mechanism below).
      const { ctx, page } = await open("today-about", "/today/about");
      const fell = await FALLBACK_ON(page);
      check("today-about: a render error on the storage recovery screen itself shows the fallback", fell, `fallback ${fell}, url ${page.url()}`);
      if (fell) {
        const recovery = await waitOnTop(page, RECOVERY_HERE, 2000);
        const dead = !!(await buttonOnTop(page, RECOVERY_BUTTON));
        check("today-about: storage recovery is on the fallback itself, with no button back to the failing screen", recovery && !dead, `recovery on top ${recovery}, Open storage recovery on top ${dead}`);
        if (recovery) {
          const fold = page.getByText(RECOVERY_HERE).filter({ visible: true }).first();
          await fold.scrollIntoViewIfNeeded().catch(() => {});
          await fold.click();
          const restore = page.getByRole("button", { name: /^Restore previous / }).filter({ visible: true }).first();
          await restore.waitFor({ timeout: 4000 }).catch(() => {});
          await restore.scrollIntoViewIfNeeded().catch(() => {});
          const opened = await waitOnTop(page, /^Restore previous /, 3000);
          // The page may have scrolled, so the title is looked for as drawn, not as on top at its centre.
          const still = (await page.getByText(FALLBACK, { exact: true }).filter({ visible: true }).count()) > 0;
          check("today-about: that storage recovery unfolds to its restore and reset buttons", opened && still, `restore buttons on top ${opened}, still the fallback ${still}`);
        }
        const tabs = await page.getByText(TEXT_TABS, { exact: true }).filter({ visible: true }).count();
        check("today-about: the tab bar is still there, so the fallback says to open another tab", tabs > 0, `tab wording drawn ${tabs}`);
        await page.evaluate(() => scrollTo(0, 0));
        await tapOnTop(page, CRISIS_CHIP);
        const r = await crisisListDrew(page);
        check("today-about: the fallback's Crisis opens the crisis list, which draws", r.ok, r.got);
      }
      await ctx.close();
    }

    {
      const { ctx, page } = await open("tool", "/tool/percent");
      const fell = await FALLBACK_ON(page);
      check("tool-link: a render error on a root-stack screen opened by link (/tool/percent) shows the fallback", fell, `fallback ${fell}`);
      if (fell) {
        const root = await onTop(page, TEXT_ROOT);
        const tab = await onTop(page, OTHER_TAB);
        check("tool-link: with no tab bar on screen, the fallback does not say to open another tab", root && !tab, `root wording on top ${root}, "open another tab" on top ${tab}`);
        await tapOnTop(page, CRISIS_CHIP);
        const r = await crisisListDrew(page);
        check("tool-link: the fallback's Crisis opens the crisis list, which draws", r.ok, r.got);
      }
      await ctx.close();
    }

    {
      const { ctx, page } = await open("tool", "/or/tools");
      // The first tool row on Tools; any /tool/[id] screen carries the probe.
      await page.getByText(/^4.2.1 arithmetic$/).filter({ visible: true }).first().click();
      // Measured 18 Dec 2026: here the root net unmounts the root stack, React Navigation clears its state, the path
      // falls back to "/" (which opens Today) and the net clears, so Today draws instead of the fallback. Either way
      // the Crisis chip must be on top and open the crisis list.
      const fell = await FALLBACK_ON(page);
      const today = !fell && (await waitOnTop(page, "Paste or type a case", 4000));
      check("tool-tab: the crash leaves the fallback or Today on screen, never a blank one", fell || today, `fallback ${fell}, today ${today}, url ${page.url()}`);
      console.log(`     tool-tab landed on ${fell ? "the fallback" : today ? "Today" : "neither"} (${new URL(page.url()).pathname})`);
      if (fell || today) {
        await tapOnTop(page, CRISIS_CHIP);
        const r = await crisisListDrew(page);
        check("tool-tab: Crisis from there opens the crisis list, which draws", r.ok, r.got);
      }
      await ctx.close();
    }

    // Opened by link, and on an ordinary start: S-874, "/" leads into the tabs, so a net that cleared there threw again,
    // over and over, with nothing on screen.
    for (const [label, start] of [["tabs-layout", "/today"], ["tabs-start", "/"]]) {
      const { ctx, page } = await open("tabs-layout", start);
      const fell = await FALLBACK_ON(page);
      check(`${label}: a render error in the tabs' layout shows the root fallback`, fell, `fallback ${fell}, url ${page.url()}`);
      if (fell) {
        // Still there after the time a loop would need to take it away.
        const left = await page.evaluate(async (title) => {
          const end = Date.now() + 1500;
          while (Date.now() < end) {
            if (!document.body.innerText.includes(title)) return true;
            await new Promise((r) => setTimeout(r, 25));
          }
          return false;
        }, FALLBACK);
        check(`${label}: the fallback stays on screen`, !left, `it left the screen within 1.5 s, url ${page.url()}`);
        const recovery = await waitOnTop(page, RECOVERY_HERE, 2000);
        check(`${label}: storage recovery is on the fallback itself`, recovery, `recovery on top ${recovery}`);
        const root = await onTop(page, TEXT_ROOT);
        const tab = await onTop(page, OTHER_TAB);
        check(`${label}: with the tab bar gone, the fallback does not say to open another tab`, root && !tab, `root wording on top ${root}, "open another tab" on top ${tab}`);
        await tapOnTop(page, ROOT_CRISIS_LABEL);
        const drew = await waitOnTop(page, "Malignant Hyperthermia");
        const away = await staysAway(page, FALLBACK);
        check(`${label}: the fallback's Crisis opens the v1.0.0 crisis protocols, which draw`, drew && away, `protocol list ${drew}, fallback away ${away}, url ${page.url()}`);
      }
      await ctx.close();
    }

    /**
     * The crisis list itself throws. The OR tab's net catches it on /or/crisis, the very path the Crisis chip opens,
     * so the chip would be a dead end (same path, net never clears, Try again throws again): the fallback must offer
     * the root Crisis instead, and it must open the v1.0.0 protocols on the root stack.
     */
    async function crisisListCrash(page, label) {
      const fell = await FALLBACK_ON(page);
      check(`${label}: a render error on the crisis list itself shows the fallback`, fell, `fallback ${fell}, url ${page.url()}`);
      if (!fell) return;
      const root = !!(await buttonOnTop(page, ROOT_CRISIS_LABEL));
      const chip = !!(await buttonOnTop(page, CRISIS_CHIP));
      check(`${label}: the fallback offers the root Crisis, not the chip that opens the same failing list`, root && !chip, `root Crisis on top ${root}, chip on top ${chip}`);
      if (!root) return;
      await tapOnTop(page, ROOT_CRISIS_LABEL);
      const drew = await waitOnTop(page, "Malignant Hyperthermia");
      const away = await staysAway(page, FALLBACK);
      check(`${label}: its Crisis opens the v1.0.0 crisis protocols, which draw`, drew && away, `protocol list ${drew}, fallback away ${away}, url ${page.url()}`);
    }

    {
      const { ctx, page } = await open("or-crisis", "/or/crisis");
      await crisisListCrash(page, "or-crisis");
      await ctx.close();
    }

    {
      const { ctx, page } = await open("or-crisis", "/today");
      // Today itself draws; its Crisis chip leads into the failing list. Measured 18 Dec 2026 (web export): the OR tab's
      // net unmounts the OR stack, React Navigation clears its state, the path falls back to /or and the net clears, so
      // the OR home draws instead of the fallback. Either way a protocol must open: from the fallback by the root
      // Crisis, or from the OR home's "All crisis protocols" fold (its chip would open the failing list again).
      const today = await waitOnTop(page, "Paste or type a case");
      if (today) {
        await tapOnTop(page, CRISIS_CHIP);
        const fell = await FALLBACK_ON(page, 4000);
        const fold = /^\+? ?All crisis protocols \(\d+\)$/;
        const orHome = !fell && (await waitOnTop(page, "In the OR", 4000));
        check("or-crisis from Today: the crash leaves the fallback or the OR home on screen, never a blank one", fell || orHome, `fallback ${fell}, OR home ${orHome}, url ${page.url()}`);
        console.log(`     or-crisis from Today landed on ${fell ? "the fallback" : orHome ? "the OR home" : "neither"} (${new URL(page.url()).pathname})`);
        if (fell) await crisisListCrash(page, "or-crisis from Today");
        else if (orHome) {
          const folded = page.getByText(fold).filter({ visible: true }).first();
          await folded.scrollIntoViewIfNeeded().catch(() => {});
          await folded.click();
          const row = page.getByText("Malignant hyperthermia", { exact: true }).filter({ visible: true }).first();
          await row.waitFor({ timeout: 5000 }).catch(() => {});
          await row.scrollIntoViewIfNeeded().catch(() => {});
          await row.click();
          const heading = await waitOnTop(page, /hyperthermia/i, 4000);
          const away = await staysAway(page, FALLBACK);
          const left = await waitOff(page, "In the OR", 4000);
          check("or-crisis from Today: a protocol opens from the OR home's crisis fold and draws", heading && away && left, `protocol text ${heading}, fallback away ${away}, left OR home ${left}, url ${page.url()}`);
        }
      } else check("or-crisis from Today: Today draws before its Crisis chip is tapped", false, `today ${today}`);
      await ctx.close();
    }
  } catch (e) {
    check("the check ran to the end", false, String(e && e.message ? e.message : e).split("\n")[0]);
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((ok) => !ok).length;
  console.log(`${results.length - failed}/${results.length} safety-net checks OK`);
  process.exit(failed ? 1 : 0);
});
