/**
 * S-354: Progress from the totals ACGME shows, plus the Gas cases they cannot include. The rule itself, over generated
 * cases, then the pace of a row that starts from a total, and the backup. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { minimumsCountedBy, type AcgmeCase } from "../content/acgme/caseModel";
import { currentFilings } from "../content/acgme/currentFilings";
import { intendedValues } from "../content/acgme/fieldmap";
import { fingerprint, nextFiling, type FilingEvent, type FilingState } from "../content/acgme/filingStatus";
import { fromCaseRecord } from "../content/acgme/migrate";
import { paceRows, paceStart, type Residency } from "../content/acgme/pace";
import { rules } from "../content/acgme/rules";
import {
  addsToTotals,
  asOfProblem,
  isStartingTotals,
  joinsLine,
  joinsWhenFiled,
  startingTotals,
  startLine,
  totalsProblems,
  typedCounts,
  type StartingTotals,
} from "../content/acgme/startingTotals";
import { deriveRequirements, joiningCases, requirements, type CaseRecord } from "../content/cases";
import { countLine, joinsLater } from "../features/log/logView";
import { byWord, filed, heldBy, row } from "./helpers/cases";

/** 21 Dec 2026 at 18:00, when the resident read 31 spinals on ACGME and saved them. */
const SAVED = new Date(2026, 11, 21, 18);
const at = (day: number, hour = 12, min = 0) => new Date(2026, 11, day, hour, min).toISOString();
const day = (d: number) => `2026-12-${String(d).padStart(2, "0")}`;
const from = (counts: Record<string, number>, asOf = day(21), saved = SAVED) => startingTotals(asOf, counts, saved, null);
const spinal = (id: string, date: string, more: Partial<AcgmeCase> = {}) => row(id, date, { anesthesia: ["Spinal"], ...more } as Partial<AcgmeCase>);
const sent = (submittedAt: string): FilingState => ({ status: "submitted", submittedAt, mapVersion: 1, fingerprint: "aaaaaaaa" });
const read = (s: FilingState, when: string) => nextFiling(s, { type: "listRead", at: when, found: "M-1", mapVersion: 1 });
const completed = (log: AcgmeCase[], totals: StartingTotals | null, filings: Record<string, FilingState> = {}, older: CaseRecord[] = [], id = "spinal") =>
  deriveRequirements(older, log, undefined, { totals, filings }).find((r) => r.ruleId === id)!.completed;

test("S-354: seven spinals beside ACGME's 31 give 34, 35 once the late one is filed, and 35 after a later one is", () => {
  const log = [
    spinal("G-AAAAA", "2026-11-03"),
    spinal("G-BBBBB", day(10)),
    spinal("G-CCCCC", day(18)),
    spinal("G-DDDDD", day(22)),
    spinal("G-EEEEE", day(22)),
    spinal("G-FFFFF", day(23)),
    spinal("G-GGGGG", day(23), { attending: "" }),
  ];
  const totals = from({ spinal: 31 });
  let filings: Record<string, FilingState> = {
    "G-AAAAA": byWord,
    "G-BBBBB": read(sent(at(10, 20)), at(10, 21)),
    "G-DDDDD": { status: "byWord", saidAt: at(22, 20) },
  };
  assert.equal(completed(log, totals, filings), 34);
  assert.deepEqual(joiningCases(log, { totals, filings }).map((c) => c.caseId), ["G-CCCCC"]);
  filings = { ...filings, "G-CCCCC": sent(at(23, 9)) };
  assert.equal(completed(log, totals, filings), 34, "sent, not read on the list yet");
  assert.equal(joiningCases(log, { totals, filings }).length, 1);
  filings = { ...filings, "G-CCCCC": read(filings["G-CCCCC"], at(23, 10)) };
  assert.equal(completed(log, totals, filings), 35);
  assert.equal(joiningCases(log, { totals, filings }).length, 0);
  filings = { ...filings, "G-EEEEE": read(sent(at(23, 11)), at(23, 12)) };
  assert.equal(completed(log, totals, filings), 35);
  assert.equal(completed(log, null, filings), 6, "with no totals, every finished case");
});

test("S-354: a case that was on ACGME when the number was read never adds, over every date, state and time", () => {
  let seen = 0;
  const added = new Set<string>();
  for (const [asOf, saved] of [
    [day(21), SAVED],
    [day(21), new Date(2026, 11, 21, 0, 1)],
    [day(21), new Date(2026, 11, 23, 9)], // typed two days after it was read
    [day(1), new Date(2026, 11, 23, 9)],
  ] as const) {
    const totals = from({ spinal: 31 }, asOf, saved);
    const [y, m, d] = asOf.split("-").map(Number);
    // The number can have been read at any time of the as-of day, up to the save.
    const reads = [0, 6, 17, 23.9].map((h) => new Date(y, m - 1, d).getTime() + h * 3_600_000).filter((r) => r <= saved.getTime());
    for (let done = 1; done <= 23; done++)
      for (let put = done; put <= 24; put++)
        for (const hour of [0, 9, 17, 18, 19, 23]) {
          const onAcgme = new Date(2026, 11, put, hour).getTime();
          const iso = new Date(onAcgme).toISOString();
          const later = new Date(onAcgme + 3 * 86_400_000).toISOString();
          const known: [string, FilingState][] = [
            ["submitted", sent(iso)],
            ["filed", read(sent(iso), later)],
            ["changed", { ...read(sent(iso), later), status: "changed" } as FilingState],
          ];
          // On ACGME, and Gas does not know since when.
          const unknown: [string, FilingState | undefined][] = [
            ["typed there by hand", undefined],
            ["ready", { status: "ready" }],
            ["held", heldBy],
            ["held, then found", read(heldBy, later)],
            ["by word later", { status: "byWord", saidAt: later }],
          ];
          for (const [name, s] of [...known, ...unknown])
            for (const r of reads) {
              seen++;
              const adds = addsToTotals(totals, day(done), s);
              if (onAcgme <= r) assert.equal(adds, false, `${name}, done ${done}, on ACGME ${put} at ${hour}, as of ${asOf}`);
              if (adds) added.add(name);
              // A case never both adds and waits to join.
              assert.ok(!(adds && joinsWhenFiled(totals, day(done), s)), name);
            }
          // Its date corrected in Gas afterwards, to any day: what Gas knew of the entry by then still holds it back.
          for (const now of [1, 21, 22, 30])
            for (const [name, s] of [...known, ["by word", { status: "byWord", saidAt: iso }] as [string, FilingState]])
              if (reads.some((r) => onAcgme <= r)) assert.equal(addsToTotals(totals, day(now), s), false, `${name}, moved to ${now}`);
          // Not sent by Gas, but read on the list: from that read on it is known to be there.
          for (const now of [1, 21, 22, 30])
            for (const s of [read(heldBy, iso), read({ ...heldBy, from: "form" } as FilingState, iso)])
              assert.equal(addsToTotals(totals, day(now), s), day(now) > asOf && onAcgme > new Date(totals.cutoff).getTime(), `found ${put} at ${hour}, moved to ${now}`);
          if (onAcgme > new Date(totals.cutoff).getTime()) {
            assert.equal(addsToTotals(totals, day(done), known[1][1]), true, "filed after the cutoff");
            assert.equal(addsToTotals(totals, day(done), known[0][1]), day(done) > asOf, "sent, not read back");
          }
        }
  }
  assert.ok(seen > 50_000);
  assert.deepEqual([...added].sort(), ["by word later", "changed", "filed", "held", "held, then found", "ready", "submitted", "typed there by hand"]);
});

test("S-354: a receipt with no submit time is inside the number, and the list's own rows go by their date", () => {
  const totals = from({ spinal: 31 });
  for (const status of ["filed", "changed"] as const)
    for (const d of [10, 21, 22]) assert.equal(addsToTotals(totals, day(d), { ...filed(), status } as FilingState), false);
  const imported = (when: string) => ({ ...filed(), filedAt: when, fingerprint: "imported" }) as FilingState;
  assert.deepEqual([10, 21, 22].map((d) => addsToTotals(totals, day(d), imported(at(23)))), [false, false, true]);
  // Read on the list before the number was: in it, though its date was changed in Gas to a later day since.
  assert.deepEqual([10, 21, 22].map((d) => addsToTotals(totals, day(d), imported(at(19)))), [false, false, false]);
  assert.equal(addsToTotals(totals, day(22), imported(totals.cutoff)), false);
  assert.equal(completed([spinal("G-KKKKK", day(22))], totals, { "G-KKKKK": read(heldBy, at(19)) }), 31);
  // filedAt is when the list was read: sent before the number, read after it, is in the number.
  assert.equal(addsToTotals(totals, day(20), read(sent(at(21, 17)), at(22))), false);
});

test("S-354: only the submit time goes on a filed receipt, and it stays while the case is edited and set back", () => {
  const f = read(sent(at(23)), at(24));
  assert.ok(f.status === "filed");
  assert.deepEqual([f.status, f.submittedAt, f.filedAt], ["filed", at(23), at(24)]);
  const edited = nextFiling(f, { type: "saved", complete: true, fingerprint: "bbbbbbbb" });
  assert.equal((edited as FilingState).status, "changed");
  assert.deepEqual(nextFiling(edited, { type: "saved", complete: true, fingerprint: "aaaaaaaa" }), f);
  assert.equal("submittedAt" in read(heldBy, at(24)), false);
  assert.equal(read(byWord, at(24)), byWord);
});

const saved = (print: string): FilingEvent => ({ type: "saved", complete: true, fingerprint: print });
test("S-520 (1): a case found on the list after the cutoff and dated after the as-of day adds 1 once it is saved too", () => {
  const totals = from({ spinal: 31 });
  const c = spinal("G-LLLLL", day(22));
  const found = read(heldBy, at(23));
  const kept = nextFiling(found, saved(fingerprint(intendedValues(c))));
  for (const s of [found, kept]) assert.equal(completed([c], totals, { [c.caseId]: s }), 32);
  // Its values are recorded all the same: a later edit shows as changed, and set back it is as filed.
  const now = (row: AcgmeCase) => currentFilings([row], { [c.caseId]: kept })[c.caseId];
  assert.deepEqual([now(c).status, now({ ...c, site: "Ambulatory" }).status], ["filed", "changed"]);
  assert.equal(addsToTotals(totals, day(22), now({ ...c, site: "Ambulatory" })), true);
  assert.deepEqual(nextFiling(nextFiling(kept, saved("bbbbbbbb")), saved(fingerprint(intendedValues(c)))), kept);
  // A receipt an older Gas saved over the mark is read as it was.
  const before = { ...filed(), filedAt: at(23), fingerprint: fingerprint(intendedValues(c)) } as FilingState;
  assert.equal(currentFilings([c], { [c.caseId]: before })[c.caseId], before);
  assert.equal(addsToTotals(totals, day(22), before), false);
});

test("S-520 (2): a case whose filled form was left by the cutoff never adds, whatever its date says since, found, on ACGME by word or still looked for", () => {
  const totals = from({ spinal: 31 });
  const after = new Set<string>();
  for (let done = 1; done <= 24; done++)
    for (let put = done; put <= 24; put++)
      for (let known = put; known <= 28; known++) {
        const looked = nextFiling({ status: "ready" }, { type: "leftForm", at: at(put, 9) });
        const word = nextFiling(looked, { type: "saidOnAcgme", at: at(known, 10) });
        const ways = { looked, word, found: read(looked, at(known, 10)), "found and saved": nextFiling(read(looked, at(known, 10)), saved("aaaaaaaa")) };
        for (const [name, s] of Object.entries(ways))
          for (const now of [done, 21, 22, 30]) {
            const adds = addsToTotals(totals, day(now), s);
            assert.equal(adds, put > 21 && now > 21, `${name}: done ${done}, left ${put}, known ${known}, moved to ${now}`);
            if (adds) after.add(name);
          }
        assert.deepEqual(nextFiling(word, { type: "saidNotOnAcgme", complete: true }), { status: "ready" }, "Not on ACGME takes the time away");
      }
  assert.equal(after.size, 4, "one left after the cutoff adds in each way");
  const c = spinal("G-MMMMM", day(23));
  assert.equal(completed([c], totals, { [c.caseId]: read({ status: "held", heldAt: at(20), from: "form" }, at(23)) }), 31);
  // Held for another reason says nothing of when the case went to ACGME.
  for (const why of ["restore", "reset", "older", "waiting"] as const)
    for (const s of [read({ status: "held", heldAt: at(20), from: why }, at(23)), nextFiling({ status: "held", heldAt: at(20), from: why }, { type: "saidOnAcgme", at: at(23) })]) {
      assert.equal("leftAt" in s, false, why);
      assert.equal(addsToTotals(totals, day(23), s), true, why);
    }
});

const older = (id: string, month: string, v1?: string): CaseRecord => ({
  id, month, ageMonths: 600, asa: 2, emergency: false, procedure: "Synthetic", techniques: ["spinal"], credits: [], note: "",
  ...(v1 ? { v1: { date: v1 } } : {}),
});
test("S-354: an older record counts by its month, or its day when v1.0.0 kept one, before and after it is carried over", () => {
  const cases: [CaseRecord, number][] = [
    [older("o1", "2026-11"), 0],
    [older("o2", "2026-12"), 0],
    [older("o3", "2027-01"), 1],
    [older("o4", "2026-12", "2026-12-20"), 0],
    [older("o5", "2026-12", "2026-12-22"), 1],
    [older("o6", "2026-11", "2026-12-22"), 0], // moved to another month since: the day no longer holds
  ];
  const totals = from({ spinal: 31 });
  for (const [record, adds] of cases) {
    assert.equal(completed([], totals, {}, [record]), 31 + adds, record.id);
    assert.equal(completed([fromCaseRecord(record)], totals, {}, [record]), 31 + adds, `${record.id}, carried over`);
  }
  assert.equal(completed([], totals, {}, [{ ...older("o7", "2027-01"), procedureCounts: { spinal: 3 } }]), 34);
});

/** A repeatable random source. */
const seeded = (n: number) => () => ((n = (n * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
test("S-354: a partly filled sheet changes only its rows; with none every row counts the finished cases as before", () => {
  const random = seeded(7);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const types = ["General", "Spinal", "Epidural", "Combined spinal-epidural", "Peripheral nerve block, single shot"];
  const kinds = ["Cardiac with CPB", "Cardiac without CPB", "Cesarean section", "Vaginal delivery", "Intracerebral, open vascular", "Intrathoracic, non-cardiac", "Major vessel, open", undefined];
  const letters = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  for (let round = 0; round < 40; round++) {
    const log = Array.from({ length: 30 }, (_, i) =>
      row(`G-${letters[round % 32]}${letters[i]}222`, day(1 + Math.floor(random() * 28)), {
        anesthesia: [pick(types)], category: pick(kinds), ageBand: pick(["<3 months", "3 to <12 years", "12 to <65 years"]),
        lifeThreatening: pick(["None", "Trauma"]), attending: random() < 0.1 ? "" : "Attending A",
      } as Partial<AcgmeCase>));
    const filings = Object.fromEntries(log.flatMap((c): [string, FilingState][] => {
      const s = sent(at(1 + Math.floor(random() * 28), Math.floor(random() * 24)));
      return [[c.caseId, pick([{ status: "ready" }, s, read(s, at(29)), filed(), heldBy, byWord] as FilingState[])]];
    }));
    const done = log.filter((c) => c.attending);
    const plain = deriveRequirements([], log);
    for (const r of plain) assert.equal(r.completed, done.filter((c) => minimumsCountedBy(c).includes(r.ruleId)).length, r.id);
    const none = deriveRequirements([], log, undefined, { totals: null, filings });
    assert.deepEqual(none, plain);
    const counts = Object.fromEntries(rules.minimums.filter(() => random() < 0.5).map((m) => [m.id, Math.floor(random() * 50)]));
    const totals = from(counts, day(14), new Date(2026, 11, 14, 18));
    for (const [i, r] of deriveRequirements([], log, undefined, { totals, filings }).entries()) {
      if (!(r.ruleId in counts)) assert.deepEqual(r, plain[i]);
      else {
        const adds = done.filter((c) => minimumsCountedBy(c).includes(r.ruleId) && addsToTotals(totals, c.date, filings[c.caseId])).length;
        assert.equal(r.completed, counts[r.ruleId] + adds);
        assert.deepEqual(r.fromAcgme, { count: counts[r.ruleId], asOf: day(14) });
      }
    }
  }
});

test("S-354: the save message says the same number, and says when a case ACGME may hold will count", () => {
  const start = { totals: from({ spinal: 31 }), filings: {} };
  const c = spinal("G-HHHHH", day(22));
  assert.equal(countLine([], [], [c], {}, start), "On Progress: Spinal anesthesia 31 → 32 of 40");
  assert.equal(countLine([], [], [c], {}, { totals: null, filings: {} }), "In your Gas log: Spinal anesthesia 0 → 1 of 40");
  assert.equal(countLine([], [], [{ ...c, date: day(21) }], {}, start), "Counts toward Progress once it is filed");
  assert.equal(countLine([], [], [{ ...c, date: day(21) }, spinal("G-JJJJJ", day(20))], {}, start), "2 count toward Progress once they are filed");
  assert.equal(countLine([], [], [{ ...c, date: day(21), attending: "" }], {}, start), null, "it is not finished");
  assert.equal(countLine([], [], [row("G-HHHHH", day(21))], {}, start), null, "it counts toward no minimum");
});

test("S-354: a copy from the older log that is not finished is never said to join; a finished one is", () => {
  const records = Array.from({ length: 40 }, (_, i) => older(`o${i}`, "2025-03"));
  const copies = records.map((r) => fromCaseRecord(r));
  const start = { totals: from({ spinal: 31 }), filings: {} };
  assert.equal(completed(copies, start.totals, {}, records), 31);
  assert.deepEqual(joiningCases(copies, start), []);
  assert.equal(countLine(records, [], copies.slice(0, 3), {}, start), null);
  assert.equal(joinsLater(copies.slice(0, 1), start), null);
  const done = { ...copies[0], site: "Main OR", attending: "Attending A" };
  assert.deepEqual(joiningCases([done, ...copies.slice(1)], start), [done]);
  assert.equal(countLine(records, copies.slice(1), [done, ...copies.slice(1)], {}, start), "Counts toward Progress once it is filed");
});

test("S-354: the cutoff is the save, or the end of an earlier as-of day; saving the same numbers again keeps it", () => {
  const first = from({ spinal: 31 });
  assert.equal(first.cutoff, SAVED.toISOString());
  assert.equal(from({ spinal: 31 }, day(20)).cutoff, new Date(2026, 11, 21).toISOString());
  const later = new Date(2026, 11, 21, 22);
  assert.equal(startingTotals(day(21), { spinal: 31 }, later, first), first);
  assert.equal(startingTotals(day(21), { spinal: 32 }, later, first).cutoff, later.toISOString());
  assert.equal(startingTotals(day(21), { spinal: 31, epidural: 0 }, later, first).cutoff, later.toISOString());
  assert.ok(isStartingTotals(first));
  for (const bad of [null, [], {}, { ...first, asOf: "2026-02-30" }, { ...first, cutoff: "then" }, { ...first, counts: { spinal: -1 } }, { ...first, counts: { spinal: 1.5 } }, { ...first, counts: { other: 1 } }])
    assert.equal(isStartingTotals(bad), false, JSON.stringify(bad));
});

test("S-355: a decimal, a nested number above its parent, one without its parent and a later date are refused", () => {
  const title = (id: string) => requirements.find((r) => r[3] === id)![1];
  const why = (typed: Record<string, string>) => totalsProblems(typed, title);
  assert.deepEqual(why({ spinal: "0", epidural: " 12 ", cesarean: "" }), {});
  assert.deepEqual(typedCounts({ spinal: "0", epidural: " 12 ", cesarean: " " }), { spinal: 0, epidural: 12 });
  for (const text of ["1.5", "-1", "twelve", "12345", "1e3"]) assert.deepEqual(why({ spinal: text }), { spinal: "Enter a whole number, at most 9999." });
  assert.deepEqual(why({ cardiac: "10", "cardiac-cpb": "11" }), { "cardiac-cpb": "At most 10, the number for Cardiac surgery." });
  assert.deepEqual(why({ cardiac: "10", "cardiac-cpb": "10" }), {});
  assert.deepEqual(why({ "cardiac-cpb": "0" }), { cardiac: "Type this number too: Cardiopulmonary bypass is part of it." });
  // Two levels: the infants need the under-3s, and those the under-12s.
  assert.deepEqual(Object.keys(why({ "peds-under-3mo": "1" })), ["peds-under-3y"]);
  assert.deepEqual(Object.keys(why({ "peds-under-3mo": "1", "peds-under-3y": "2" })), ["peds-under-12y"]);
  for (const m of rules.minimums.filter((x) => x.parent))
    for (let child = 0; child < 12; child++)
      for (let parent = 0; parent < 12; parent++)
        assert.equal(m.id in why({ [m.id]: String(child), [m.parent!]: String(parent) }), child > parent);
  assert.equal(asOfProblem(day(21), day(21)), null);
  assert.equal(asOfProblem(day(20), day(21)), null);
  for (const bad of [day(22), "2027-01-01", "2026-02-30", "21 Dec", ""]) assert.match(asOfProblem(bad, day(21))!, /today or earlier/);
  assert.equal(startLine({ count: 31, asOf: day(21) }, 35, day(23)), "31 from ACGME on 21 Dec + 4 in Gas");
  assert.equal(startLine({ count: 31, asOf: day(21) }, 31, "2027-01-02"), "31 from ACGME on 21 Dec 2026 + 0 in Gas");
  assert.deepEqual([0, 1, 2].map((n) => joinsLine(n, day(21), day(23))), ["", "1 case dated on or before 21 Dec joins when it is filed.", "2 cases dated on or before 21 Dec join when they are filed."]);
});

const pace = (r: Residency, today: string, totals: StartingTotals | null, log: AcgmeCase[] = []) =>
  paceRows(deriveRequirements([], log, paceStart(r), { totals, filings: {} }), r, today);

test("S-355: a CA-3 with an empty log is behind on all 15 rows, and on none once ACGME's totals are at the expected count", () => {
  const ca3: Residency = { start: "2024-07-01", years: 3 };
  const before = pace(ca3, day(21), null);
  assert.equal(before.filter((r) => r.status === "behind").length, 15);
  const expected = Object.fromEntries(before.map((r) => [r.ruleId, r.expected]));
  const after = pace(ca3, day(21), from(expected));
  assert.equal(after.filter((r) => r.status === "behind").length, 0);
  // S-240: how many of ACGME's intracerebral cases were open is not known, so from ten on that row is not met or on pace.
  assert.deepEqual(after.filter((r) => r.status === "unsure").map((r) => r.ruleId), ["intracerebral"]);
  for (const n of [17, 20, 500]) {
    const brain = pace(ca3, day(21), from({ intracerebral: n })).find((r) => r.id === "brain")!;
    assert.equal(brain.status, "unsure", `${n}`);
    assert.deepEqual([brain.open, brain.unclassified], [0, n], "none is known to be open (S-556)");
  }
  assert.equal(pace(ca3, day(21), from({ intracerebral: 2 })).find((r) => r.id === "brain")!.status, "behind");
});

test("S-354: a CA-2 of a four-year program gets no rate from a number that may hold first-year cases", () => {
  // Residency from 1 July 2024, so CA-1 starts on 1 July 2025; f is 0.49 on 21 December 2026.
  const four: Residency = { start: "2024-07-01", years: 4 };
  const one = (totals: StartingTotals | null, today = day(23), log: AcgmeCase[] = []) => {
    const r = pace(four, today, totals, log).find((x) => x.id === "spinal")!;
    return [r.completed, r.expected, r.status, r.forecast, r.shortfall, r.undated];
  };
  const added = [spinal("G-AAAAA", day(22)), spinal("G-BBBBB", day(23))];
  assert.deepEqual(one(from({ spinal: 31 }), day(23), added), [33, 20, "unsure", null, 0, true]);
  // Below the least it can be, behind is certain; at the minimum, met is.
  assert.deepEqual(one(from({ spinal: 12 })), [12, 20, "behind", null, 0, true]);
  assert.deepEqual(one(from({ spinal: 40 })), [40, 20, "met", null, 0, true]);
  // Read by the first day of CA-1, all of the number is first-year cases, so the rate is of the cases since.
  const early = from({ spinal: 12 }, "2025-07-01", new Date(2025, 6, 1, 18));
  const since = Array.from({ length: 8 }, (_, i) => spinal(`G-${"23456789"[i]}AAAA`, "2026-02-01"));
  assert.deepEqual(one(early, day(23), since), [20, 26, "behind", 28, 12, undefined]);
  // The same as when Gas holds the 12 itself (S-497).
  const own = Array.from({ length: 12 }, (_, i) => spinal(`G-${"23456789ABCD"[i]}BBBB`, "2025-01-10"));
  assert.deepEqual(one(null, day(23), [...own, ...since]), [20, 26, "behind", 28, 12, undefined]);
  // No rate for any number and day; a three-year program keeps its rate.
  for (let n = 0; n <= 60; n += 3)
    for (const asOf of ["2025-07-02", "2026-03-01", day(23)]) {
      const r = pace(four, day(23), from({ spinal: n }, asOf, new Date(2026, 11, 23, 9))).find((x) => x.id === "spinal")!;
      assert.equal(r.forecast, null);
      assert.notEqual(r.status, "on pace");
    }
  const three = pace({ start: "2025-07-01", years: 3 }, day(23), from({ spinal: 31 })).find((x) => x.id === "spinal")!;
  assert.deepEqual([three.status, three.forecast], ["on pace", 63]);
});
