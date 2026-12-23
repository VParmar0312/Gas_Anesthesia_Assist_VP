/**
 * S-186: a future case's subtitle names its day once ("Tue 22 Dec · Can be filed that day · Attending A"), not twice.
 * S-187: until the filings store has loaded without an error, the log sheet's message, the case page's Logged line and
 * the case subtitle say nothing about filing (a logged case may already be on ACGME); after it loads, a filed case
 * still never reads ready to file (D-13, ADR-001). Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ProcedureCase } from "../content/acgme/caseModel";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { addDays, localDate } from "../content/serviceDay";
import { FILE_THAT_DAY, fileFromLine } from "../content/acgme/filingScreen";
import { loggedMessage } from "../content/logFlow";
import { caseSubtitle, friendlyDay, statusWord } from "../features/case/caseStatus";
import { textOf } from "./helpers/source";

// statusWord reads the phone's day, so the cases are dated from it.
const TODAY = localDate();
const TOMORROW = addDays(TODAY, 1);
const complete: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: TODAY,
  yearInProgram: 1,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const logged = (date: string): GasCase => ({
  ...newCase("case-1", { ...complete, date }, "manual", "x", new Date(`${TODAY}T12:00:00Z`)),
  loggedAt: `${TODAY}T12:00:00.000Z`,
});
const nothingOwed = { needs: [] as string[], faults: [] as string[] };
const read = (f: string) => textOf(f).replace(/\s+/g, " ");

test("S-186: a logged, complete case dated tomorrow names its day once in the case subtitle", () => {
  const c = logged(TOMORROW);
  const day = friendlyDay(TOMORROW);
  // The status word itself is unchanged: the filing screen's line, with the day (it stands alone elsewhere).
  assert.equal(statusWord(c, "ready", TODAY), fileFromLine(TOMORROW, TODAY));
  const sub = caseSubtitle(c, undefined, true);
  assert.equal(sub.split(day).length - 1, 1, `the day once: ${sub}`);
  assert.equal(sub, `${day} · ${FILE_THAT_DAY} · Attending A`);
  assert.equal(FILE_THAT_DAY, "Can be filed that day");
  // A case dated today keeps its word; a role that does not file still reads "Logged".
  assert.equal(caseSubtitle(logged(TODAY), undefined, true), `${friendlyDay(TODAY)} · Ready to file · Attending A`);
  assert.equal(caseSubtitle(c, undefined, false), `${day} · Logged · Attending A`);
});

test("S-187: while the filings store loads or fails, the subtitle and the log sheet's message say nothing about filing", () => {
  for (const c of [logged(TODAY), logged(TOMORROW)]) {
    const sub = caseSubtitle(c, undefined, true, false);
    assert.equal(sub, `${friendlyDay(c.draft.date)} · Logged · Attending A`);
    assert.doesNotMatch(sub, /ready to file|can be filed/i);
  }
  // A case on ACGME (filed in Gas's copy) keeps no word whether or not the store has loaded.
  const filed = { ...logged(TODAY), filedAt: `${TODAY}T13:00:00.000Z` };
  for (const known of [true, false])
    assert.equal(caseSubtitle(filed, "filed", true, known), `${friendlyDay(TODAY)} · Attending A`);
  // The log sheet's message: "Logged." until the filing state is known, for a case dated today or later.
  assert.equal(loggedMessage(nothingOwed, true, false, undefined, false), "Logged.");
  assert.equal(loggedMessage(nothingOwed, true, false, "Tue 22 Dec", false), "Logged.");
  assert.doesNotMatch(loggedMessage(nothingOwed, true, false, undefined, false), /ready to file|can be filed/i);
  // What the case still owes is not about filing, so it is said either way.
  assert.equal(loggedMessage({ needs: ["ASA class"], faults: [] }, true, false, undefined, false), "Logged. Still needs: ASA class.");
  // Once known, as before.
  assert.equal(loggedMessage(nothingOwed, true), "Logged · ready to file.");
});

test("S-187: LogFlow and FinishCase gate their ready-to-file wording on the filings store having loaded", () => {
  const at = (src: string, anchor: string) => {
    const i = src.indexOf(anchor);
    assert.ok(i > 0, `anchor present: ${anchor}`);
    return i;
  };
  // FinishCase: the Logged line reads "In your case log." until the store has loaded without an error.
  const finish = read("features/case/FinishCase.tsx");
  assert.match(finish, /const \{ data: filing, loaded, error \} = useCurrentFilings\(\);/);
  assert.match(finish, /const known = loaded && !error; return \{ status, sent, acgme, known \};/);
  assert.match(finish, /const \{ sent, acgme, known, status \} = useLogStatus\(c\);/);
  const ready = at(finish, '"In your case log and ready to file.');
  assert.match(finish.slice(ready - 260, ready), /: missing\.length \? needs : !known \? "In your case log\." : waiting \?/);
  // LogFlow: a logged case closes with no message while unknown; a new log's message is told whether it is known.
  const flow = read("features/LogFlow.tsx");
  assert.match(flow, /const known = filings\.loaded && !filings\.error;/);
  const call = at(flow, "onClose(withCount(loggedMessage(");
  assert.match(flow.slice(call, call + 80), /loggedMessage\(summary, acgme, go, from, known\)/);
  const body = flow.slice(flow.indexOf("const finish = async"), call);
  assert.match(body, /if \(c\.loggedAt && !known\) \{ \/\/ [^}]*onClose\(\); return; \}/);
  // A filed or submitted case still leaves first, before anything is said about filing (D-13, ADR-001).
  assert.ok(body.indexOf("if (sent)") >= 0 && body.indexOf("if (sent)") < body.indexOf("if (c.loggedAt && !known)"));
  // The case page's subtitle passes the same test.
  const page = read("app/case/[id].tsx");
  assert.match(page, /logView\(prefs\.role\)\.acgme, \/\/ [^\n]*?filings\.loaded && !filings\.error, \)\}/);
});
