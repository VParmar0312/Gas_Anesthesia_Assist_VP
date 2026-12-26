/**
 * U1.2 (S-072): synthetic scenes for screenshots and the simulator matrix. `scene(name, today)` returns the storage
 * keys and the values to write, built with the app's own types and functions so every store accepts them. Development
 * only: the dev route (app/dev/seed.tsx) requires the loader inside its `__DEV__` branch and the web screenshot script
 * runs scripts/dev-scene.ts, so a production bundle never holds this module (tests/dev-seed-export.test.ts).
 *
 * Everything here is invented: sites read "Main OR", attendings "Attending A", case labels are random G- labels from a
 * seeded generator. No date of birth, name or record number exists anywhere in a scene.
 *
 * - demo: a resident in the second year of a three-year residency (CA-2), each case's year in program counted from
 *   the residency start as the Log tab counts it (content/acgme/graduation.ts expectedYear). Complete cases over the
 *   past 12 months: 137 on 17 Dec 2026, from 94 on 1 July to 186 on 30 June, because the count follows the date so
 *   that pace keeps the same shape all year. Every case is filed after read-back except the newest, which is ready to
 *   file; exactly two minimums are behind pace; a lap chole is planned for tomorrow with its setup checklist.
 * - empty (C2.4): the same resident with first run answered and nothing planned, logged or filed, for the empty states.
 * - v1: only the v1.0.0 case log under its old key, so the app's own migration runs (content/cases.ts migrateCases).
 */
import {
  type AcgmeCase,
  type AgeBand,
  type AnesthesiaType,
  type ProcedureCase,
  type ProcedureCategory,
  uniqueCaseId,
} from "./acgme/caseModel";
import { fieldMaps, intendedValues } from "./acgme/fieldmap";
import { type FilingState, fingerprint } from "./acgme/filingStatus";
import { expectedYear } from "./acgme/graduation";
import { academicYear, elapsed, type Residency } from "./acgme/pace";
import { rules } from "./acgme/rules";
import type { CaseLog } from "./appstore/types";
import { checklistFor } from "./caseChecklists";
import { addChecklist, deriveStatus, type GasCase, newCase } from "./caseWorkspace";
import { addDays } from "./serviceDay";

export const SCENES = ["demo", "v1", "empty"] as const;
export type SceneName = (typeof SCENES)[number];
export const isSceneName = (v: unknown): v is SceneName => (SCENES as readonly unknown[]).includes(v);

/** Storage keys the scenes write (services/data.ts). The app lock key is never among them. */
export const SCENE_KEYS = {
  preferences: "gas:preferences:v1",
  cases: "gas:acgme-cases:v1",
  filing: "gas:acgme-filing:v1",
  workspace: "gas:cases-workspace:v1",
  /** The v1.0.0 app's own key, raw (not in the store envelope). */
  legacy: "anesthesia_case_logs",
} as const;

/** The minimums the demo resident is behind on; every other minimum is on pace. */
export const DEMO_BEHIND = ["intrathoracic-noncardiac", "pain-initial-evaluation"] as const;
export const DEMO_SITE = "Main OR";
export const DEMO_LAP_CHOLE_ID = "case-demo-lap-chole";
/** The v1 scene's note; also the string tests/dev-seed-export.test.ts looks for in a bundle. */
export const V1_NOTE = "Synthetic record from the v1 scene";

/** mulberry32: a small seeded generator, so a scene is the same on every run for the same day. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const envelope = (data: unknown) => JSON.stringify({ version: 1, data });
const pick = <T>(random: () => number, list: readonly T[]): T => list[Math.floor(random() * list.length)];

/** CA-2: residency started on the July 1 a year before the current academic year; three-year program. */
export function demoResidency(today: string): Residency {
  const start = `${Number(academicYear(today).start.slice(0, 4)) - 1}-07-01`;
  return { start, years: 3 };
}

/**
 * U3.4 (S-058, S-081): the demo's attendings and sites are ones the mock ACGME form lists (tests/mock-acgme/server.ts
 * defaultLists), so a demo case fills and reads back on the mock. pick() still draws one random number per call, so
 * case labels, dates and pace are unchanged.
 */
export const DEMO_ATTENDINGS = ["Attending A", "Attending B"] as const;
const ATTENDINGS = DEMO_ATTENDINGS;
const CHILDRENS = "Children's";
const AMBULATORY = "Ambulatory";

type Shape = {
  procedure: string;
  site: string;
  ageBand: AgeBand;
  anesthesia: AnesthesiaType[];
  category?: ProcedureCategory;
  pain?: true;
};

/** How many cases each group needs so that every minimum is on pace except DEMO_BEHIND, for this day. */
function demoShapes(today: string, random: () => number): Shape[] {
  const f = elapsed(demoResidency(today), today);
  const minimum = (id: string) => rules.minimums.find((m) => m.id === id)!.minimum;
  const expected = (id: string) => Math.round(minimum(id) * f);
  // One over the expected count, so the scene stays on pace for days after it is loaded.
  const ahead = (id: string) => expected(id) + 1;
  const behind = (id: string) => Math.max(0, expected(id) - 3);
  const shapes: Shape[] = [];
  const add = (n: number, make: (i: number) => Shape) => {
    for (let i = 0; i < n; i++) shapes.push(make(i));
  };
  const adult = (): AgeBand => (random() < 0.3 ? "≥65 years" : "12 to <65 years");

  // Children: the under-3-month, under-3-year and under-12-year counts nest.
  const p3m = ahead("peds-under-3mo");
  const p3 = Math.max(ahead("peds-under-3y"), p3m);
  const p12 = Math.max(ahead("peds-under-12y"), p3);
  const spinalFromCesarean = ahead("cesarean");
  const orthoSpinal = Math.max(0, ahead("spinal") - spinalFromCesarean);
  // Blocks come from the spinal-and-block joints first, then from children's cases.
  const pedsBlocks = Math.max(0, ahead("peripheral-nerve-block") - orthoSpinal);
  add(p12, (i) => {
    const ageBand: AgeBand = i < p3m ? "<3 months" : i < p3 ? "3 months to <3 years" : "3 to <12 years";
    const procedure =
      ageBand === "<3 months"
        ? pick(random, ["Pyloromyotomy", "Inguinal hernia repair"])
        : pick(random, ["Tonsillectomy", "Strabismus repair", "Inguinal hernia repair", "Ear tubes", "Hypospadias repair"]);
    const block = i >= p3 && i - p3 < pedsBlocks;
    return {
      procedure,
      site: CHILDRENS,
      ageBand,
      anesthesia: block ? ["General", "Peripheral nerve block, single shot"] : ["General"],
    };
  });
  add(ahead("vaginal-delivery"), () => ({
    procedure: "Labor epidural",
    site: DEMO_SITE,
    ageBand: "12 to <65 years",
    anesthesia: ["Epidural"],
    category: "Vaginal delivery",
  }));
  add(spinalFromCesarean, () => ({
    procedure: "Cesarean delivery",
    site: DEMO_SITE,
    ageBand: "12 to <65 years",
    anesthesia: ["Spinal"],
    category: "Cesarean section",
  }));
  const bypass = ahead("cardiac-cpb");
  add(Math.max(ahead("cardiac"), bypass), (i) => ({
    procedure: i < bypass ? pick(random, ["CABG", "Aortic valve replacement", "Mitral valve repair"]) : "Off-pump CABG",
    site: DEMO_SITE,
    ageBand: adult(),
    anesthesia: ["General"],
    category: i < bypass ? "Cardiac with CPB" : "Cardiac without CPB",
  }));
  add(ahead("major-vessel"), (i) => ({
    procedure: i % 2 ? "Open aortic repair" : "Endovascular aortic repair",
    site: DEMO_SITE,
    ageBand: "≥65 years",
    anesthesia: ["General"],
    category: i % 2 ? "Major vessel, open" : "Major vessel, endovascular",
  }));
  add(behind("intrathoracic-noncardiac"), () => ({
    procedure: "VATS lobectomy",
    site: DEMO_SITE,
    ageBand: adult(),
    anesthesia: ["General", "Epidural"],
    category: "Intrathoracic, non-cardiac",
  }));
  add(ahead("intracerebral"), () => ({
    procedure: pick(random, ["Craniotomy for tumor", "Craniotomy for aneurysm clipping"]),
    site: DEMO_SITE,
    ageBand: adult(),
    anesthesia: ["General"],
    category: "Intracerebral, open nonvascular",
  }));
  add(orthoSpinal, () => ({
    procedure: pick(random, ["Total knee arthroplasty", "Total hip arthroplasty"]),
    site: AMBULATORY,
    ageBand: adult(),
    anesthesia: ["Spinal", "Peripheral nerve block, single shot"],
  }));
  add(behind("pain-initial-evaluation"), () => ({
    procedure: "New pain clinic visit",
    site: DEMO_SITE,
    ageBand: adult(),
    anesthesia: [],
    pain: true,
  }));
  return shapes;
}

/** The demo log, oldest first; the newest case is dated today. Life-threatening cases sit among the major ones. */
function demoCases(today: string, random: () => number): AcgmeCase[] {
  const shapes = demoShapes(today, random);
  // Shuffle so rotations interleave through the year (Fisher-Yates over the seeded generator).
  for (let i = shapes.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shapes[i], shapes[j]] = [shapes[j], shapes[i]];
  }
  const f = elapsed(demoResidency(today), today);
  const lifeThreatening = Math.round(20 * f) + 1;
  let lifeLeft = lifeThreatening;
  const taken = new Set<string>();
  const n = shapes.length;
  return shapes.map((s, k) => {
    const date = addDays(today, -Math.round(((n - 1 - k) * 364) / Math.max(1, n - 1)));
    const header = {
      caseId: uniqueCaseId(taken, random),
      date,
      // D-29: the year each date falls in from the residency start, so no case reads as the wrong year.
      yearInProgram: expectedYear(demoResidency(today), date) as 1 | 2 | 3 | 4,
      ageBand: s.ageBand,
      site: s.site,
      attending: pick(random, ATTENDINGS),
      procedure: s.procedure,
    };
    taken.add(header.caseId);
    if (s.pain) return { ...header, kind: "pain", pain: "New patient evaluation" };
    const major = /^(Cardiac|Major vessel|Intracerebral)/.test(s.category ?? "");
    const critical = major && lifeLeft > 0;
    if (critical) lifeLeft--;
    const c: ProcedureCase = {
      ...header,
      kind: "procedure",
      asa: critical ? 4 : (1 + Math.floor(random() * 3)) as 1 | 2 | 3,
      emergency: critical && s.category?.startsWith("Major vessel") === true,
      anesthesia: s.anesthesia,
      ...(s.category ? { category: s.category } : {}),
      lifeThreatening: critical ? (s.category?.startsWith("Intracerebral") ? "Trauma" : "Non-trauma") : "None",
      difficultAirway: "None",
      airwayTechniques: [],
      vascularAccess: [],
      monitoring: [],
    };
    return c;
  });
}

/** Filed after read-back for every case but the newest, with the fingerprint of the values as filed (D-13, D-31c). */
function demoFiling(log: AcgmeCase[], today: string): Record<string, FilingState> {
  const map = fieldMaps[1];
  const states: Record<string, FilingState> = {};
  log.slice(0, -1).forEach((c, i) => {
    const day = addDays(c.date, 1) > today ? today : addDays(c.date, 1);
    states[c.caseId] = {
      status: "filed",
      acgmeCaseNumber: String(40001 + i),
      filedAt: `${day}T20:00:00.000Z`,
      mapVersion: map.version,
      fingerprint: fingerprint(intendedValues(c, map)),
    };
  });
  return states;
}

/** Tomorrow's lap chole, with the curated setup checklist the capture bar would add. */
function demoWorkspace(today: string, taken: Set<string>, random: () => number): GasCase[] {
  const now = new Date(`${today}T12:00:00.000Z`);
  const draft: ProcedureCase = {
    caseId: uniqueCaseId(taken, random),
    date: addDays(today, 1),
    yearInProgram: expectedYear(demoResidency(today), addDays(today, 1)) as 1 | 2 | 3 | 4,
    ageBand: "12 to <65 years",
    site: DEMO_SITE,
    attending: "Attending B",
    procedure: "Lap chole",
    kind: "procedure",
    asa: 2,
    emergency: false,
    anesthesia: ["General"],
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
  };
  let c = newCase(DEMO_LAP_CHOLE_ID, draft, "name", 'started from "Lap chole"', now);
  const list = checklistFor("setup-lap-chole");
  if (list) c = addChecklist(c, list, "Laparoscopic cholecystectomy", now, "Lap chole").case;
  return [{ ...c, status: deriveStatus(c) }];
}

/** The demo resident's preferences, first run answered. */
function demoPreferences(today: string) {
  const residency = demoResidency(today);
  return {
    theme: "system",
    role: "resident",
    mode: "quick",
    use: "logger",
    trainingAsked: true,
    residencyStart: residency.start,
    residencyYears: String(residency.years),
    demoSeen: true,
    homeSite: DEMO_SITE,
    favorites: [],
    recents: [],
    institution: "",
    emergencyContact: "",
    concentrations: "",
  };
}

function demo(today: string): Record<string, string> {
  const random = seeded(0x5eed2);
  const log = demoCases(today, random);
  const taken = new Set(log.map((c) => c.caseId));
  return {
    [SCENE_KEYS.preferences]: envelope(demoPreferences(today)),
    [SCENE_KEYS.cases]: envelope(log),
    [SCENE_KEYS.filing]: envelope(demoFiling(log, today)),
    [SCENE_KEYS.workspace]: envelope(demoWorkspace(today, taken, random)),
  };
}

/** C2.4: the demo resident on the first day: no case, no filing, nothing planned. */
const empty = (today: string): Record<string, string> => ({
  [SCENE_KEYS.preferences]: envelope(demoPreferences(today)),
  [SCENE_KEYS.cases]: envelope([]),
  [SCENE_KEYS.filing]: envelope({}),
  [SCENE_KEYS.workspace]: envelope([]),
});

/** The v1.0.0 log (content/appstore/types.ts CaseLog), as that app saved it: a bare array under its own key. */
function v1(today: string): Record<string, string> {
  const random = seeded(0x0001);
  const rows: [string, string, string, number][] = [
    ["Lap chole", "General", "General", 45],
    ["Total knee arthroplasty", "Orthopedic", "Spinal", 68],
    ["Cesarean delivery", "OB/GYN", "Spinal", 31],
    ["Tonsillectomy", "Pediatric", "General", 6],
    ["Craniotomy", "Neuroanesthesia", "General", 57],
    ["Shoulder arthroscopy", "Orthopedic", "Regional Block", 49],
    ["Labor epidural", "OB/GYN", "Epidural", 28],
    ["Cataract extraction", "Ophthalmology", "MAC/Sedation", 74],
  ];
  const logs: CaseLog[] = rows.map(([procedureType, acgmeCategory, anesthesiaType, patientAge], i) => ({
    id: `v1-${String(i + 1).padStart(3, "0")}`,
    date: `${addDays(today, -(10 + i * 9))}T15:00:00.000Z`,
    patientAge,
    asaClass: (1 + Math.floor(random() * 3)) as 1 | 2 | 3,
    procedureType,
    acgmeCategory,
    anesthesiaType,
    procedures: anesthesiaType === "Spinal" ? ["Spinal Placement"] : anesthesiaType === "General" ? ["Intubation (VL)"] : [],
    notes: i === 0 ? V1_NOTE : "",
    isEmergency: i === 4,
  }));
  return { [SCENE_KEYS.legacy]: JSON.stringify(logs) };
}

/** The storage keys and values for a scene, for this local day (YYYY-MM-DD). Same input, same output. */
export function scene(name: SceneName, today: string): Record<string, string> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw Error(`today must be YYYY-MM-DD, not ${today}`);
  return name === "demo" ? demo(today) : name === "empty" ? empty(today) : v1(today);
}
