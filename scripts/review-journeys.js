#!/usr/bin/env node
/**
 * Z-02: time the four journeys of ops/design/CASE-WORKSPACE.md §2 (Logger, Planner, Power user, Learner) on the web
 * export, offline, with synthetic text only (D-07). Feeds ops/review-pack/FLOWS.md and CASE-FLOW-TODAY.md.
 *
 *   node scripts/review-journeys.js expo/dist [--json out.json] [--only planner] [--dump] [--report-only]
 *        [--shots <dir>]
 *
 * Exit code (S-029): 1 when any journey stops, naming the journey and the step in the last line; --report-only keeps
 * the old behaviour (always 0) for the review pack, which records stops rather than failing on them.
 *
 * Each journey is a list of steps. `tap` counts one tap on the first visible control with that accessible name (or
 * text); `type` counts the characters typed; `go` and `wait` are not counted. Per journey it reports taps, characters,
 * the app's own time from the first tap to the end (CPU throttled 4x, like scripts/flow-audit.js) and a human estimate
 * from the keystroke-level model (Card, Moran and Newell 1980: tap 1.2 s, think 1.35 s per decision, 0.28 s per
 * character), the same constants flow-audit.js uses. --dump prints the visible controls after every step. A `shot`
 * step saves a screenshot named by its argument into --shots, when given (not counted).
 * Filing on ACGME itself needs the iPhone web view (D-13) and stops at the filing page here.
 */
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
const storage = require("./case-storage");

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const DUMP = args.includes("--dump");
const REPORT_ONLY = args.includes("--report-only");
const KLM = { tap: 1.2, think: 1.35, char: 0.28 };

const PLAN_TEXT =
  "Tomorrow: lap chole, Dr Attending A. ASA 2, adult. GA with ETT, RSI for reflux. Cefazolin 2 g, PONV prophylaxis dex and ondansetron. Ask about TAP block.";
const BOARD_TEXT = "OR 3 0730 Lap chole GA\nOR 3 0930 Inguinal hernia GA LMA\nOR 3 1130 TKA spinal + adductor canal block";

const JOURNEYS = {
  logger: [
    ["note", "Logger 1: a routine case from a template on the Log tab"],
    ["go", "/today"],
    ["tap", "Log"],
    ["tap", "Labor epidural"],
    ["type", "Site (as on your ACGME list)", "Main OR"],
    ["type", "Attending (as on your ACGME list)", "Attending A"],
    // S-436: a starter asks for the ASA class and age.
    ["tap", "ASA: 2"], ["tap", "Patient age: 12 to <65 years"],
    ["tap", "Save case"],
    ["see", /^Saved G-/],
    ["mark", "first case logged (site and attending typed once)"],
    ["note", "Logger 2: the next routine case with Repeat last on Today"],
    ["go", "/today"],
    ["tap", /^Repeat last/],
    ["tap", "Save case"],
    ["see", /^Saved G-/],
    ["mark", "second case logged"],
    ["note", "Logger 3: file the logged cases from the Log tab"],
    ["go", "/log"],
    ["tap", /^File/],
    ["wait", 1200],
    ["mark", "filing opened"],
    // S-075: "Just log it" logs today whatever the intake day says, so Logger 4 no longer picks the day first.
    ["note", "Logger 4: complete note with known staff, logged today without choosing the day"],
    ["go", "/plan"], ["tap", "Paste a plan"],
    ["clipboard", "45M for lap chole, ASA 2. General anesthesia with ETT. Dr Attending A."],
    ["tap", "Just log it"], ["url", /case\/case-/], ["see", "Log case"],
    ["todayOnCard"], ["tap", "Log case"], ["loggedToday", 3],
    ["mark", "logged today with saved staff and site"],
    ["note", "Logger 5: prepare a short case for today with the saved site"],
    ["go", "/case/new"], ["tap", "When: Today"], ["type", "Note or board", "Lap chole"],
    ["tap", "Start the case"], ["url", /case\/case-/], ["seeNamed", /^Checklist, \d+ of \d+ done$/], ["mark", "prepared"],
    ["note", "Logger 6: prepared case with three questions; the usual attending is already on it"],
    ["tap", /^(?:Case done · log it|Log: case done)/], ["see", "3 quick questions"],
    // S-039 (D-76): one technique is one tap with "Only this"; the Planner journey keeps the multi-select + Done path.
    ["tap", "Only this: General, Anesthesia type?"],
    ["tap", "Patient age band? 12 to <65 years"], ["tap", "ASA class? 2"],
    // S-093 (B07): a case typed in a few words takes the usual attending, as a note does, so it is not asked again.
    ["see", "Attending A"], ["todayOnCard"], ["tap", "Log case"],
    ["loggedToday", 4], ["mark", "three questions answered and logged"],
  ],
  planner: [
    ["note", "Planner: one detail tonight → case page → checklist → ACGME fields → done and logged → filing page"],
    ["go", "/today"],
    ["tap", "Paste or type a case"],
    ["type", "Note or board", "Lap chole"],
    // U3.2 (S-082): the third day chip ("When: Tomorrow" on a fresh sheet) opens the other days; Tomorrow is chosen
    // there, one tap more than the old two-chip row.
    ["tap", "When: Tomorrow"],
    ["tap", "Day: Tomorrow"],
    ["tap", "Start the case"],
    ["url", /case\/case-/],
    ["mark", "case page open"],
    ["tapCheck", 3],
    ["mark", "three checklist items ticked"],
    // S-005: the owed ACGME fields are asked in the log sheet, one tap each; typed names save on blur (Z-02b).
    ["tap", /^(?:Case done · log it|Log: case done)/],
    ["wait", 800],
    ["mark", "log sheet open"],
    // The multi-select path: choose a technique, then Done (S-039 keeps it for several techniques).
    ["tap", "Anesthesia type? General"],
    ["tap", "Done"],
    ["tap", "Patient age band? 12 to <65 years"],
    ["tap", "ASA class? 2"],
    ["type", "Attending, as on your ACGME list", "Attending A"],
    ["type", "Site, as on your ACGME list", "Main OR"],
    ["mark", "ACGME fields answered"],
    ["peek", /Ready to log|Your log entry/],
    ["tap", "Log case"],
    ["wait", 1200],
    ["peek", /Logged(?:\.| ·)[^.]*\.?/],
    ["mark", "case marked done"],
  ],
  power: [
    ["note", "Power user A: paste a texted plan → case with checklist and ACGME draft"],
    ["go", "/plan"],
    ["tap", "Paste a plan"],
    ["tap", "More options"],
    ["tap", "Detailed plan review"],
    ["paste", "Plan (as you would text it)", PLAN_TEXT],
    ["tap", "Check for identifiers"],
    ["wait", 1200],
    ["mark", "identifier check shown"],
    ["tap", "Use this text"],
    ["wait", 2500],
    ["peek", /not in the plan/i],
    ["mark", "plan read: ACGME fields and setup offered"],
    // S-026: the fixture says "adult", which is not an ACGME age band, and a first-use device has no site or
    // attending, so the screen asks for all three before it starts the case. The journey must reach the case page.
    ["tap", "Patient age band: 12 to <65 years"],
    ["type", "Site (as the ACGME form spells it)", "Main OR"],
    ["type", "Attending (as the ACGME form spells it)", "Attending A"],
    ["tap", "Start a case from this plan"],
    ["wait", 1500],
    ["url", /case\/case-/],
    ["peek", /Checklist: \d+ of \d+ done/],
    ["mark", "case page from the plan"],
    ["note", "Power user C: paste a complete note after the case → Just log it (S-005)"],
    ["go", "/plan"],
    ["tap", "Paste a plan"],
    ["tap", "More options"],
    ["tap", "Detailed plan review"],
    ["paste", "Plan (as you would text it)", PLAN_TEXT],
    ["tap", "Check for identifiers"],
    ["wait", 1200],
    ["tap", "Use this text"],
    ["wait", 2500],
    ["tap", "Just log it"],
    ["wait", 1500],
    ["url", /case\/case-/],
    ["peek", /\d quick questions?|Ready to log/],
    ["mark", "log sheet open from the pasted note"],
    // Runs after Power user A in the same storage, whose case gives this one its attending; the site is still
    // typed, because no case has been logged yet. On a first-use device both are typed: 10 taps, 18 characters.
    ["tap", "Patient age band? 12 to <65 years"],
    ["type", "Site, as on your ACGME list", "Main OR"],
    ["tap", "Log case"],
    ["wait", 1200],
    ["peek", /Logged(?:\.| ·)[^.]*\.?/],
    ["mark", "pasted note logged"],
    ["note", "Power user B: tonight's board, three lines → planned cases"],
    ["go", "/plan"],
    ["tap", "Tonight's board"],
    ["tap", "Manage board"],
    ["pasteAny", BOARD_TEXT],
    ["tap", "Read the board"],
    ["wait", 1200],
    ["mark", "board read"],
    ["tap", /^Looks clean · add/],
    ["wait", 1200],
    ["mark", "board cases added"],
    ["tap", "Move to Plan"],
    ["wait", 1200],
    ["peek", /plan|case|tomorrow/i],
    ["mark", "moved to Plan"],
  ],
  capture: [
    ["note", "Capture: clean note to case"],
    ["go", "/plan"], ["tap", "Paste a plan"],
    ["clipboard", "45M for lap chole, ASA 2. General anesthesia with ETT."],
    ["tap", "Build case"], ["url", /case\/case-/], ["seeNamed", /^Checklist, \d+ of \d+ done$/], ["mark", "case with checklist"],
    ["note", "Capture: name review to case"],
    ["go", "/plan"], ["tap", "Paste a plan"],
    ["clipboard", PLAN_TEXT], ["tap", "Build case"], ["see", /Removed before saving/],
    ["tap", "Looks right"], ["url", /case\/case-/], ["seeNamed", /^Checklist, \d+ of \d+ done$/], ["mark", "case after review"],
    ["note", "Capture: three words to case"],
    ["go", "/today"], ["tap", "Paste or type a case"],
    ["type", "Note or board", "Lap chole GA"], ["tap", "Start the case"],
    ["url", /case\/case-/], ["seeNamed", /^Checklist, \d+ of \d+ done$/], ["mark", "case from three words"],
    ["note", "Capture: three board lines to three cases"],
    ["go", "/plan"], ["tap", "Tonight's board"], ["clipboard", BOARD_TEXT], ["see", "3 cases found"],
    ["tap", "Build all"], ["url", /\/plan$/], ["workspace", 6], ["mark", "three more cases in Plan"],
    ["note", "Capture: first log with no saved staff or site"],
    ["go", "/plan"], ["tap", "Paste a plan"], ["tap", "When: Today"],
    ["clipboard", "45M for lap chole, ASA 2. General anesthesia with ETT."],
    ["tap", "Just log it"], ["url", /case\/case-/],
    ["type", "Attending, as on your ACGME list", "Attending A"],
    ["type", "Site, as on your ACGME list", "Main OR"], ["todayOnCard"],
    ["tap", "Log case"], ["loggedToday", 1], ["mark", "logged after entering staff and site"],
    // S-163 (owner item GAS2-S3-2): the demo scene's complete lap chole is dated tomorrow, so it can be logged but not
    // filed yet: no "Log and file now", and its filing screen says the day it can be filed, with no Submit. The scene
    // replaces the storage the segments above wrote.
    ["note", "Capture: complete demo case dated tomorrow, logged, filing screen says when (S-163)"],
    ["scene", "demo"], ["go", "/case/case-demo-lap-chole?log=1"], ["see", "Log case"],
    ["notSee", "Log and file now"], ["tap", "Log case"], ["see", /^Logged · can be filed from /],
    // S-186: the case page's subtitle names the day once ("Tue 22 Dec · Can be filed that day · …").
    ["see", "Can be filed that day"], ["shot", "case-future-logged"],
    ["goFileOf", "case-demo-lap-chole"], ["seeFileFrom", "case-demo-lap-chole"], ["notSee", /Submit/],
    ["shot", "file-not-yet-fileable"], ["mark", "logged; the filing screen waits for the case's day"],
    // U3.3 (S-005, D-49): a complete case is logged and its filing screen opens in the same tap. A case read from a
    // pasted plan waits for the resident's check before filing (D-31a), so this segment loads the synthetic demo scene
    // (expo/content/devScenes.ts) and logs its complete lap chole from the case page's log sheet. S-163: the scene is
    // built for yesterday, so its lap chole (the scene's tomorrow) is dated today and can be filed now. Filing itself
    // needs the iPhone web view (D-13), so the journey stops on the filing screen. Last in the journey: the scene
    // replaces the storage the segments above wrote.
    ["note", "Capture: complete demo case dated today, Log and file now, filing screen"],
    ["scene", "demo", -1], ["go", "/case/case-demo-lap-chole?log=1"], ["see", "Log and file now"],
    ["tap", "Log and file now"], ["url", /\/file\/G-[2-9A-HJ-NP-Z]{5}$/], ["fileOf", "case-demo-lap-chole"],
    ["shot", "file-after-log-and-file-now"], ["mark", "logged and on the filing screen"],
    // K-23a: two taps and one for each question. A second tap right after a case has folded is held back (S-409), so each waits.
    ["note", "Logger 7: Wrap up, five cases of three days, one question each"],
    ["wrapDays"], ["go", "/log"], ["tap", /^Wrap up: 5 open cases/],
    ...["one", "two", "three", "four", "five"].flatMap((n) => [["tap", `Synthetic ${n}: ASA class? 3`], ["wait", 500]]),
    ["shot", "wrap-up-answered"], ["tap", "Log 5 cases"], ["see", /^Logged 5\. File them from Ready to file\./],
    ["wrapLogged", 7], ["mark", "five cases logged"],
  ],
  learner: [
    ["note", "Learner A: look up a drug and read it in depth"],
    ["go", "/library"],
    ["type", "Search names, aliases or topics", "propofol"],
    ["tap", /^DRUG Propofol/],
    ["see", /Propofol/],
    ["mark", "drug card open"],
    ["tap", "In-depth"],
    ["mark", "in-depth view"],
    ["note", "Learner B: a nerve block with its ultrasound images"],
    ["go", "/library"],
    ["type", "Search names, aliases or topics", "interscalene"],
    ["tap", /^TOPIC Interscalene/],
    ["see", /Interscalene/],
    ["mark", "block page open"],
  ],
};

(async () => {
  const browser = await chromium.launch();
  const report = [];
  const only = opt("only", null);
  for (const [name, steps] of Object.entries(JOURNEYS)) {
    if (only && only !== name) continue;
    const { page, errors, go } = await offlinePage(browser);
    await page.setViewportSize({ width: 393, height: 852 });
    const cdp = await page.context().newCDPSession(page);
    // First run question and training card: answered once, not counted (same as flow-audit.js).
    await go("/today");
    await page.waitForTimeout(1500);
    for (let i = 0; i < 2; i++) {
      const skip = page.getByText("Skip", { exact: true }).filter({ visible: true }).first();
      if (await skip.isVisible().catch(() => false)) {
        await skip.click();
        await page.waitForTimeout(600);
      }
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    let seg = null;
    const start = (label) => (seg = { journey: name, label, taps: 0, chars: 0, t0: 0, marks: [], path: [], ok: true, note: "" });
    const find = (n) =>
      ["button", "tab", "link", "checkbox"]
        .map((role) => page.getByRole(role, { name: n, exact: typeof n === "string" }))
        .concat([page.getByLabel(n, { exact: typeof n === "string" }), page.getByText(n, { exact: typeof n === "string" })])
        .reduce((a, b) => a.or(b))
        .filter({ visible: true })
        .first();
    const dump = async (label) => {
      if (!DUMP) return;
      const names = await page.evaluate(() =>
        [...document.querySelectorAll("[role=button],button,a[href],[role=tab],[role=checkbox],input,textarea")]
          .filter((e) => e.getBoundingClientRect().width && e.checkVisibility())
          .map((e) => (e.getAttribute("aria-label") || e.innerText || e.placeholder || "").replace(/\s+/g, " ").trim().slice(0, 70)),
      );
      console.log(`  [dump after ${label}] ${page.url().replace("https://gas.invalid", "")}: ${[...new Set(names)].join(" | ").slice(0, 1800)}`);
    };
    const finish = () => {
      if (!seg) return;
      report.push(seg);
      seg = null;
    };
    for (const [kind, a, b] of steps) {
      if (kind === "note") {
        finish();
        start(a);
        continue;
      }
      if (!seg.ok) continue;
      try {
        if (kind === "go") {
          await go(a);
          await page.waitForTimeout(1500);
        } else if (kind === "tap") {
          const el = find(a);
          await el.waitFor({ state: "visible", timeout: 10000 });
          if (!seg.t0) seg.t0 = Date.now();
          await el.click();
          seg.taps++;
          seg.path.push(`"${a}"`);
        } else if (kind === "clipboard") {
          // The button reads an in-memory synthetic clipboard. Never read the host clipboard.
          await page.evaluate(value => Object.defineProperty(navigator, "clipboard", {
            configurable: true, value: { readText: async () => value }
          }), a);
          await find("Paste").click({ timeout: 10000 });
          seg.taps++;
          seg.path.push("Paste");
          await page.waitForFunction(expected => [...document.querySelectorAll("textarea")].some(el => el.value === expected), a, {timeout:10000});
        } else if (kind === "todayOnCard") {
          // U3.3 fix (rule 8): the entry writes the day as Today's title does (utils/dayTitle.ts: "Sat 19 Dec").
          const day = await page.evaluate(() => {
            const d = new Date();
            return `${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]} ${d.getDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]}`;
          });
          await page.getByRole("dialog").getByText(day,{exact:true}).first().waitFor({timeout:10000});
        } else if (kind === "loggedToday") {
          await storage.waitFor(page, (s, n) => {
            const rows = s.readOr("log", []);
            const cases = s.readOr("pages", []);
            const c = cases.find(x => x.loggedAt && x.draft.caseId === rows.at(-1)?.caseId);
            const log = rows.find(x => x.caseId === c?.draft.caseId);
            const now = new Date();
            const today = [now.getFullYear(),now.getMonth()+1,now.getDate()].map(x=>String(x).padStart(2,"0")).join("-");
            return rows.length === n && log?.date === today && c?.draft.date === today &&
              log.attending === "Attending A" && log.site === "Main OR" && log.asa === 2 &&
              log.ageBand === "12 to <65 years" && log.anesthesia.includes("General") && !c.asks?.length;
          }, a, {timeout:10000});
        } else if (kind === "workspace") {
          await storage.waitFor(page, (s, n) => s.readOr("pages")?.length === n, a, {timeout: 10000});
        } else if (kind === "tapCheck") {
          const boxes = page.getByRole("checkbox").filter({ visible: true });
          for (let i = 0; i < a; i++) {
            if (!seg.t0) seg.t0 = Date.now();
            await boxes.nth(i).click();
            seg.taps++;
          }
          seg.path.push(`${a} checklist ticks`);
        } else if (kind === "peek") {
          const t = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
          const m = t.match(new RegExp(`.{0,140}(${a.source}).{0,200}`, a.flags));
          seg.peeks = (seg.peeks || []).concat(m ? m[0] : `(no text matching ${a})`);
        } else if (["type", "typeAny", "paste", "pasteAny"].includes(kind)) {
          const pasted = kind.startsWith("paste");
          // Inputs carry their label as aria-label; a CSS match avoids label text elsewhere on stacked screens.
          let el = kind === "type" || kind === "paste"
            ? page.locator(`input[aria-label="${a}"],textarea[aria-label="${a}"],input[placeholder="${a}"],textarea[placeholder="${a}"]`).filter({ visible: true }).first()
            : page.locator("textarea").filter({ visible: true }).first();
          if ((kind === "type" || kind === "paste") && !(await el.isVisible().catch(() => false))) el = page.getByLabel(a, { exact: true }).filter({ visible: true }).first();
          const text = kind === "type" || kind === "paste" ? b : a;
          if (!seg.t0) seg.t0 = Date.now();
          await el.focus();
          seg.taps++;
          await el.fill(text);
          await el.blur(); // commit the value the way leaving the field does on the phone
          // A paste is one long-press and one tap (counted as two taps), not typing.
          if (pasted) seg.taps++;
          else seg.chars += text.length;
          seg.path.push(pasted ? `paste ${text.length} chars` : `type ${text.length} chars`);
        } else if (kind === "see") {
          await page.getByText(a).filter({ visible: true }).first().waitFor({ timeout: 10000 });
        } else if (kind === "seeNamed") {
          // An element by its spoken name, where the count it says is drawn as separate texts (C2.7: "Checklist, 0 of 17 done").
          await page.getByLabel(a).filter({ visible: true }).first().waitFor({ timeout: 10000 });
        } else if (kind === "notSee") {
          // S-163: nothing visible with this text once the screen has settled.
          await page.waitForTimeout(800);
          const n = await page.getByText(a).filter({ visible: true }).count();
          if (n) throw new Error(`${n} visible "${a}" where none should be`);
        } else if (kind === "goFileOf") {
          // S-163: open the named logged case's filing screen directly (/file/<its ACGME case ID>).
          const id = await storage.evaluate(page, (s, x) => {
            const cases = s.readOr("pages", []);
            return cases.find((c) => c.id === x && c.loggedAt)?.draft.caseId ?? "";
          }, a);
          if (!id) throw new Error(`${a} is not logged`);
          await go(`/file/${id}`);
          await page.waitForTimeout(1500);
        } else if (kind === "seeFileFrom") {
          // S-163: "Can be filed from Mon 21 Dec" for the named case, its day written as the filing screen writes it
          // (content/acgme/filingScreen.ts fileDay: the year only when it is not this year's).
          const line = await storage.evaluate(page, (s, x) => {
            const cases = s.readOr("pages", []);
            const day = cases.find((c) => c.id === x)?.draft.date ?? "";
            const d = new Date(`${day}T12:00:00Z`);
            const text = `${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getUTCDay()]} ${d.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()]}`;
            const year = d.getUTCFullYear() !== new Date().getFullYear() ? ` ${d.getUTCFullYear()}` : "";
            return `Can be filed from ${text}${year}`;
          }, a);
          await page.getByText(line, { exact: true }).filter({ visible: true }).first().waitFor({ timeout: 10000 });
        } else if (kind === "url") {
          await page.waitForURL(a, { timeout: 12000 });
        } else if (kind === "wait") {
          await page.waitForTimeout(a);
          seg.t0 && (seg.t0 += a); // the script's own pause is not app time
        } else if (kind === "scene") {
          // A whole synthetic scene (scripts/synthetic-lists.js sceneSeed), written in place of what is stored. `b`, when
          // given, builds the scene for that many days from today on the browser's clock (S-163: -1 dates its
          // tomorrow's lap chole today).
          const day = b
            ? await page.evaluate((n) => {
                const d = new Date();
                d.setDate(d.getDate() + n);
                return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-");
              }, b)
            : undefined;
          const seed = require("./synthetic-lists").sceneSeed(a, day);
          await page.evaluate((s) => {
            localStorage.clear();
            for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
          }, seed);
        } else if (kind === "wrapDays") {
          // K-23a: the demo scene with five open cases of today, yesterday and the day before, each with its ASA class to answer.
          const days = await page.evaluate(() => [0, 1, 2].map((back) => {
            const d = new Date();
            d.setDate(d.getDate() - back);
            return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-");
          }));
          const seed = { ...require("./synthetic-lists").sceneSeed("demo") };
          const lists = storage.seed(seed);
          const lap = lists.read("pages").find((c) => c.id === "case-demo-lap-chole");
          lists.write("log", []);
          lists.write("pages", ["one", "two", "three", "four", "five"].map((n, i) => ({
            ...structuredClone(lap), id: `case-wrap-${n}`, asks: [{ field: "asa", question: "ASA class?", options: [] }],
            draft: { ...lap.draft, procedure: `Synthetic ${n}`, caseId: `G-2222${i + 2}`, date: days[i % 3] },
          })));
          await page.evaluate((s) => {
            localStorage.clear();
            for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
          }, seed);
        } else if (kind === "wrapLogged") {
          // Each with its answer, on its own day, and no more taps than `a`.
          await storage.waitFor(page, (s) => {
            const rows = s.readOr("log", []).filter((r) => /^Synthetic /.test(r.procedure));
            return rows.length === 5 && rows.every((r) => r.asa === 3) && new Set(rows.map((r) => r.date)).size === 3;
          }, null, { timeout: 10000 });
          if (seg.taps !== a) throw new Error(`${seg.taps} taps, where ${a} do it`);
        } else if (kind === "fileOf") {
          // The filing screen is the one for the named case, now logged: /file/<its ACGME case ID>.
          await storage.waitFor(page, (s, id) => {
            const cases = s.readOr("pages", []);
            const rows = s.readOr("log", []);
            const c = cases.find((x) => x.id === id && x.loggedAt);
            return !!c && rows.some((r) => r.caseId === c.draft.caseId) && location.pathname === `/file/${c.draft.caseId}`;
          }, a, { timeout: 10000 });
        } else if (kind === "shot") {
          const dir = opt("shots", null);
          if (dir) {
            require("fs").mkdirSync(dir, { recursive: true });
            await page.waitForTimeout(600);
            await page.screenshot({ path: require("path").join(dir, `${a}.png`) });
          }
        } else if (kind === "mark") {
          const ms = seg.t0 ? Date.now() - seg.t0 : 0;
          seg.marks.push({ at: a, taps: seg.taps, chars: seg.chars, appMs: ms, url: page.url().replace("https://gas.invalid", "") });
          await dump(a);
        }
      } catch (e) {
        seg.ok = false;
        seg.note = `${kind} ${a}: ${e.message.split("\n")[0].slice(0, 160)}`;
        await dump("failure");
      }
    }
    finish();
    if (errors.length) report.push({ journey: name, label: "page errors", errors });
    await page.close();
  }
  await browser.close();
  for (const s of report) {
    if (!s.marks) {
      console.log(`${s.journey}: page errors ${s.errors.join(" | ")}`);
      continue;
    }
    const last = s.marks[s.marks.length - 1] || { taps: s.taps, chars: s.chars, appMs: 0 };
    const human = last.taps * (KLM.tap + KLM.think) + last.chars * KLM.char;
    s.humanS = Math.round(human * 10) / 10;
    console.log(`\n${s.ok ? "OK  " : "STOP"} ${s.label}\n     ${last.taps} taps, ${last.chars} chars, app ${last.appMs} ms, human ≈ ${s.humanS} s${s.note ? `\n     stopped: ${s.note}` : ""}\n     ${s.path.join(" → ")}`);
    for (const p of s.peeks || []) console.log(`       text: ${p}`);
    for (const m of s.marks) console.log(`       · ${m.at}: ${m.taps} taps, ${m.chars} chars, ${m.appMs} ms (${m.url})`);
  }
  const jsonOut = opt("json", null);
  if (jsonOut) require("fs").writeFileSync(jsonOut, JSON.stringify(report, null, 2));
  const ran = report.filter((s) => s.marks);
  const stopped = ran.filter((s) => !s.ok);
  console.log(
    `\njourneys: ${ran.length - stopped.length} OK, ${stopped.length} stopped` +
      stopped.map((s) => `\n  STOPPED ${s.label}: ${s.note || "no step recorded"}`).join(""),
  );
  // a mistyped --only runs nothing; that is a failure, not a pass
  if ((stopped.length || !ran.length) && !REPORT_ONLY) process.exitCode = 1;
})().catch((e) => {
  console.error(`review-journeys failed: ${e && e.message ? e.message : e}`);
  process.exitCode = 1;
});
