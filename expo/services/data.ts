import type { OrDimSetting } from "../constants/theme";
import { DEPTHS, type Depth } from "../content/caseSections";
import { isSectionState, type SectionState } from "../content/sectionState";
import { findIdentifiers } from "../utils/deidentify";
import { AttendingPrefs, isAttendingPrefs } from "../content/attendingPrefs";
import { isUseMode, type UseMode } from "../content/useModes";
import { isEntryNotes, type EntryNote } from "../content/entryNotes";
import { isTargets, Targets } from "../content/acgme/targets";
import { isStartingTotals, type StartingTotals } from "../content/acgme/startingTotals";
import type { Residency } from "../content/acgme/pace";
import { isPlanned, PlannedCase } from "../content/acgme/board";
import { isRotations, Rotation } from "../content/rotations";
import { AcgmeCase } from "../content/acgme/caseModel";
import { isTemplates, Template } from "../content/acgme/quickLog";
import { InboxItem, isInbox } from "../content/acgme/siriInbox";
import { AiConsent, isAiConsents } from "../content/aiConsent";
import { isSent } from "../content/acgme/filingStatus";
import { isLearnedSite, LearnedSite } from "../content/acgme/learnedSite";
import { calendarWord, isPairs, type Pair, withBothWords } from "../content/acgme/spelling";
import { DEFAULT_LOCK, isLockSetting, LockSetting } from "../content/appLock";
import {
  isReminderSetting,
  ReminderSetting,
} from "../content/acgme/filingReminder";
import { isMyChecklists, MyChecklist } from "../content/myChecklists";
import {
  dropSamplesOnRealLog,
  isSample,
  realLogged,
  withoutSamples,
} from "../content/sample";
import {
  DrugSet,
  isDrugSets,
  isPhrases,
  isPlanTemplates,
  Phrase,
  PlanTemplate,
} from "../content/planForm";
import {
  PediatricSession,
  isPediatricSession,
  newPediatricSession,
} from "../content/pediatric";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";
import type { Cases } from "./caseChange";
import { openCases } from "./caseRecords";
import { GasStorage } from "./gasStorage";
import { asRead, Store, type Snapshot, type StoreView } from "./store";
import { CaseRecord, isCases, migrateCases } from "../content/cases";
import {
  daySite,
  dayAttendings,
  emptySchedule,
  isScheduleState,
  type ScheduleState,
} from "../content/scheduleFeeds";
export { asRead };
/** ADR-007 §7.2: every store reads and writes the phone through this one object. */
export const gasStorage = new GasStorage(AsyncStorage);
/**
 * ADR-007: one record per case. Case pages, log, Trash and filing status below are views over it. An action on more than
 * one of them goes through its `change` (S-348), so that a case is saved whole.
 */
export const caseRecords = openCases(gasStorage);
export const useCaseProblems = () =>
  useSyncExternalStore(caseRecords.subscribe, caseRecords.problems, caseRecords.problems);
/** True while crisis steps are shown and not saved on the phone. */
export const useCrisisNotSaved = () =>
  useSyncExternalStore(gasStorage.subscribe, gasStorage.notSaved, gasStorage.notSaved);
export const caseStore = new Store<CaseRecord[]>(
  gasStorage,
  "gas:cases:v1",
  [],
  isCases,
  async () => migrateCases(await gasStorage.getItem("anesthesia_case_logs")),
);
/**
 * D-05: cases in the ACGME form's shape (content/acgme/caseModel.ts), saved by two-tap entry. They live beside the
 * refurbishment's CaseRecord log until D-03 migrates those; progress counts both (content/cases.ts).
 */
export const acgmeCaseStore = caseRecords.view("log");
/** D-14: deleted ACGME-shaped cases, kept 30 days. */
export const trashStore = caseRecords.view("trash");
/** D-10: the resident's rotation schedule. */
export const rotationStore = new Store<Rotation[]>(
  gasStorage,
  "gas:rotations:v1",
  [],
  isRotations,
);
/** D-32: cases planned from tonight's board (de-identified lines only; the pasted board is never stored). */
export const boardStore = new Store<PlannedCase[]>(
  gasStorage,
  "gas:board:v1",
  [],
  isPlanned,
);
/** D-18: the resident's own targets per ACGME minimum (never below it). */
export const targetStore = new Store<Targets>(
  gasStorage,
  "gas:targets:v1",
  {},
  isTargets,
);
/** S-354: the totals ACGME showed on a day, typed by the resident; null when none are. Counts and dates only. */
export const startingTotalsStore = new Store<StartingTotals | null>(
  gasStorage,
  "gas:starting-totals:v1",
  null,
  (v): v is StartingTotals | null => v === null || isStartingTotals(v),
);
/** B-29k (D-39): cases spoken to Siri, de-identified and parsed; the raw text is never stored. */
export const siriInboxStore = new Store<InboxItem[]>(
  gasStorage,
  "gas:siri-inbox:v1",
  [],
  isInbox,
);
/** E-05: explicit consent per AI feature, to one disclosure version each; empty means nothing may be sent. */
export const aiConsentStore = new Store<AiConsent[]>(
  gasStorage,
  "gas:ai-consent:v1",
  [],
  isAiConsents,
);
/** D-25: ACGME filing status per Gas case label; `filed` is set only from a read of the resident's ACGME list. */
export const filingStore = caseRecords.view("filing");
/** S-491: cases whose ACGME form was filled since Gas opened. Submit all never sends one that was filled before and left. */
export const filledForms = new Set<string>();
/** S-646: cases whose label was on a page of the resident's ACGME list since Gas opened: "Not on ACGME" is not offered for them. */
export const seenOnList = new Set<string>();
/**
 * S-263: while the filing record is unknown every case counts as sent to ACGME, so its log entry stays as it is; so does
 * the label of a case that could not be read.
 */
export const maybeSent = (caseId: string): boolean => {
  const { data, loaded, error } = asRead(filingStore);
  return !loaded || !!error || isSent(data[caseId]) || caseRecords.hides(caseId);
};
/** B-14, L-20: the app lock; on by default, five minutes. */
export const appLockStore = new Store<LockSetting>(
  gasStorage,
  "gas:app-lock:v1",
  DEFAULT_LOCK,
  isLockSetting,
);
/** W-10 (D-49): whether the resident turned on the Sunday reminder when cases wait. */
export const filingReminderStore = new Store<ReminderSetting>(
  gasStorage,
  "gas:filing-reminder:v1",
  { weekly: false },
  isReminderSetting,
);
/** D-22, D-31: where this phone found ACGME's case entry form and case list (paths only). */
export const acgmeSiteStore = new Store<LearnedSite>(
  gasStorage,
  "gas:acgme-site:v1",
  {},
  isLearnedSite,
);
/** S-358: words the resident paired with ACGME's own spelling. Out of the backup, like the learned pages above. */
export const acgmeSpellingStore = new Store<Pair[]>(
  gasStorage,
  "gas:acgme-spellings:v1",
  [],
  isPairs,
);
/** D-07: the resident's own case templates. */
export const templateStore = new Store<Template[]>(
  gasStorage,
  "gas:case-templates:v1",
  [],
  isTemplates,
);
/** W-02: case records (one per case, from the first detail to filed; de-identified text only). */
export const workspaceStore = caseRecords.view("pages");
/** W-05: the resident's own notes on what each attending asks for (de-identified; this phone only, phase F shares). */
export const attendingPrefsStore = new Store<AttendingPrefs[]>(
  gasStorage,
  "gas:attending-prefs:v1",
  [],
  isAttendingPrefs,
);
/** W-07: drug sets saved from the plan form (drug names and the resident's own chips; de-identified). */
export const drugSetStore = new Store<DrugSet[]>(
  gasStorage,
  "gas:drug-sets:v1",
  [],
  isDrugSets,
);
/** W-07: whole plan forms saved as templates (de-identified). */
export const planTemplateStore = new Store<PlanTemplate[]>(
  gasStorage,
  "gas:plan-templates:v1",
  [],
  isPlanTemplates,
);
/** W-07: saved phrases inserted with "." in plan notes (de-identified). */
export const phraseStore = new Store<Phrase[]>(
  gasStorage,
  "gas:phrases:v1",
  [],
  isPhrases,
);
/** B-31: the resident's own notes on Library entries (de-identified; this phone only until Phase C sync). */
export const entryNoteStore = new Store<EntryNote[]>(
  gasStorage,
  "gas:entry-notes:v1",
  [],
  isEntryNotes,
);
/** S-008 (03 §5 rule 2): which Quick-view sections are open, per page type; content titles only. */
export const sectionStateStore = new Store<SectionState>(
  gasStorage,
  "gas:section-state:v1",
  {},
  isSectionState,
);
/** M-14: the resident's own checklists (de-identified text only; never patient data). */
export const myChecklistStore = new Store<MyChecklist[]>(
  gasStorage,
  "gas:my-checklists:v1",
  [],
  isMyChecklists,
);
export interface Preferences {
  theme: "system" | "light" | "dark";
  contrast?: "standard" | "increased";
  /** B-28: large targets and steppers instead of sliders, for gloved hands. Absent in data saved before 2.0. */
  glove?: "off" | "on";
  /**
   * U4.2 (S-086, 04 §2.3): the OR tab's dim scheme. "auto" (or absent) dims the OR tab whenever Gas is drawn dark;
   * "on" dims it always, "off" never. Set from the OR tab's room control.
   */
  orDim?: OrDimSetting;
  /** G-02: sliders are dragged or typed into; the choice is remembered. Absent means slider. */
  sliderEntry?: "slider" | "keypad";
  /**
   * U4.8 (S-092, D-108): a weight, height, age or sex typed in one calculator is offered as a chip in the others. Absent
   * means off. Only the choice is stored; the values stay in memory (content/sharedValues.ts).
   */
  shareToolValues?: "off" | "on";
  /** D-16: residency start (YYYY-MM-DD) and length, for pace and forecast. Absent until the resident sets them. */
  residencyStart?: string;
  residencyYears?: "3" | "4";
  /** B-12: haptics on log and save. Absent means on (iOS still silences them when System Haptics is off). */
  haptics?: "on" | "off";
  /** D-36: when the resident last exported cases (ISO time). */
  lastExportAt?: string;
  /** S-097: when the file of the last full backup was made (ISO time). A CSV or a summary does not count. */
  lastBackupAt?: string;
  /** S-097: when the backup reminder on the Log tab was put away (ISO time). */
  backupNudgeHiddenAt?: string;
  /** B-18a: a student keeps a personal log only (no ACGME filing or pace, IA §6). */
  role: "resident" | "attending" | "student";
  mode: "quick" | "learn";
  /** W-13: how the resident uses Gas; sets Today's order and the default depth. Absent until asked. */
  use?: UseMode;
  /** B-18: the "About your training" card was answered or skipped. Absent until then. */
  trainingAsked?: boolean;
  /** S-004: how much of a case's checklist the case page shows. Absent means everything (content/caseSections.ts). */
  caseDepth?: Depth;
  /**
   * S-010 (05 §4.4): "training" when the depth came from the training answer, so a new answer may change it again. A
   * depth picked on a case page clears it, and from then on the training answer leaves the depth alone.
   */
  caseDepthFrom?: "training";
  /** S-010 (W-12 rescoped): the resident's main site, typed at onboarding; the first log's site until a case has one. */
  homeSite?: string;
  /** U3.7 (S-083): the resident's usual attending, typed in the first-run sheet; the first log's attending until a case has one. */
  homeAttending?: string;
  /** S-010: the welcome sample note was tried or put away; Today stops offering it. */
  demoSeen?: boolean;
  /** S-007: the older-log banner was put away with "Not now"; the offer stays behind ⋯ on the Log tab. */
  olderLogHidden?: boolean;
  /**
   * S-073: feature-flag overrides set from the catalogue on a tester build. Untrusted and never validated here, so a
   * bad value cannot make Preferences unreadable; content/flags.ts resolveFlags drops anything not boolean on read.
   */
  flags?: unknown;
  /** F-09 (U7.3): the line that asks for the attending's preferences after a case is logged. Absent means on. */
  askPreferences?: "on" | "off";
  /** K-29a: the milestones a save has already named, each said once (content/acgme/milestones.ts). */
  milestones?: string[];
  /** S-680: misspelled words whose "Did you mean ...?" the resident put away (features/case/DidYouMean.tsx). */
  notMeant?: string[];
  favorites: string[];
  recents: string[];
  institution: string;
  emergencyContact: string;
  concentrations: string;
}
const preferences: Preferences = {
  theme: "system",
  role: "resident",
  mode: "quick",
  favorites: [],
  recents: [],
  institution: "",
  emergencyContact: "",
  concentrations: "",
};
export const preferencesStore = new Store<Preferences>(
  gasStorage,
  "gas:preferences:v1",
  preferences,
  (v): v is Preferences => {
    const p = v as Preferences;
    return (
      !!p &&
      ["system", "light", "dark"].includes(p.theme) &&
      (p.contrast === undefined ||
        ["standard", "increased"].includes(p.contrast)) &&
      (p.glove === undefined || ["off", "on"].includes(p.glove)) &&
      (p.orDim === undefined || ["auto", "on", "off"].includes(p.orDim)) &&
      (p.sliderEntry === undefined ||
        ["slider", "keypad"].includes(p.sliderEntry)) &&
      (p.shareToolValues === undefined ||
        ["off", "on"].includes(p.shareToolValues)) &&
      (p.residencyStart === undefined ||
        /^\d{4}-\d{2}-\d{2}$/.test(p.residencyStart)) &&
      (p.residencyYears === undefined ||
        ["3", "4"].includes(p.residencyYears)) &&
      (p.haptics === undefined || ["on", "off"].includes(p.haptics)) &&
      (p.lastExportAt === undefined || typeof p.lastExportAt === "string") &&
      (p.lastBackupAt === undefined || typeof p.lastBackupAt === "string") &&
      (p.backupNudgeHiddenAt === undefined || typeof p.backupNudgeHiddenAt === "string") &&
      ["resident", "attending", "student"].includes(p.role) &&
      ["quick", "learn"].includes(p.mode) &&
      (p.use === undefined || isUseMode(p.use)) &&
      (p.trainingAsked === undefined || typeof p.trainingAsked === "boolean") &&
      (p.caseDepth === undefined || DEPTHS.includes(p.caseDepth)) &&
      (p.caseDepthFrom === undefined || p.caseDepthFrom === "training") &&
      (p.homeSite === undefined ||
        (typeof p.homeSite === "string" && p.homeSite.length <= 80)) &&
      (p.homeAttending === undefined ||
        (typeof p.homeAttending === "string" &&
          p.homeAttending.length <= 80)) &&
      (p.demoSeen === undefined || typeof p.demoSeen === "boolean") &&
      (p.olderLogHidden === undefined ||
        typeof p.olderLogHidden === "boolean") &&
      (p.askPreferences === undefined || ["on", "off"].includes(p.askPreferences)) &&
      (p.milestones === undefined || (Array.isArray(p.milestones) && p.milestones.every((x) => typeof x === "string"))) &&
      (p.notMeant === undefined ||
        (Array.isArray(p.notMeant) && p.notMeant.every((x) => typeof x === "string"))) &&
      Array.isArray(p.favorites) &&
      p.favorites.every((x) => typeof x === "string") &&
      Array.isArray(p.recents) &&
      p.recents.every((x) => typeof x === "string") &&
      ["institution", "emergencyContact", "concentrations"].every(
        (k) => typeof p[k as keyof Preferences] === "string",
      )
    );
  },
);
export interface ChecklistSession {
  id: string;
  startedAt: string;
  checked: string[];
  custom: string[];
}
export const freshSession = (): ChecklistSession => ({
  id: String(Date.now()),
  startedAt: new Date().toISOString(),
  checked: [],
  custom: [],
});
export const checklistStore = new Store<ChecklistSession>(
  gasStorage,
  "gas:checklist:v1",
  freshSession(),
  (v): v is ChecklistSession => {
    const s = v as ChecklistSession;
    return (
      !!s &&
      typeof s.id === "string" &&
      typeof s.startedAt === "string" &&
      Number.isFinite(Date.parse(s.startedAt)) &&
      Array.isArray(s.checked) &&
      s.checked.every((x) => typeof x === "string") &&
      Array.isArray(s.custom) &&
      s.custom.every((x) => typeof x === "string")
    );
  },
  undefined,
  ["id", "startedAt"],
);
export interface CrisisSession {
  protocol: string;
  startedAt: number;
  checked: string[];
  /** S-237: when Resume was last tapped on an earlier event; only Resume writes it. */
  resumedAt?: number;
}
export const crisisStore = new Store<CrisisSession[]>(
  // Never waits for the case records.
  gasStorage.atOnce,
  "gas:crisis:v1",
  [],
  (v): v is CrisisSession[] =>
    Array.isArray(v) &&
    v.every(
      (s) =>
        s &&
        typeof s.protocol === "string" &&
        Number.isFinite(s.startedAt) &&
        (s.resumedAt === undefined || Number.isFinite(s.resumedAt)) &&
        Array.isArray(s.checked) &&
        s.checked.every((x: unknown) => typeof x === "string"),
    ),
);
export function useStore<T>(store: StoreView<T>) {
  useEffect(() => {
    void store.load();
  }, [store]);
  const read = () => asRead(store);
  return useSyncExternalStore(store.subscribe, read, read);
}
/**
 * U1.4 (S-074): one value read from a store. The component re-renders only when that value changes (Object.is), not on
 * every write to the store, so recording a recent page no longer re-renders every button. The selector must return a
 * primitive or a reference the store keeps between writes (a field of the data), never a new object or array.
 */
export function useStoreSelect<T, R>(
  store: StoreView<T>,
  select: (snapshot: Snapshot<T>) => R,
): R {
  useEffect(() => {
    void store.load();
  }, [store]);
  const read = () => select(asRead(store));
  return useSyncExternalStore(store.subscribe, read, read);
}
/** U1.4 (S-074): one preference. Its fields are strings, booleans or arrays that a write to another field keeps. */
export function usePreference<K extends keyof Preferences>(
  key: K,
): Preferences[K] {
  return useStoreSelect(preferencesStore, (s) => s.data[key]);
}
export function toggleFavorite(id: string) {
  return preferencesStore.update((p) => ({
    ...p,
    favorites: p.favorites.includes(id)
      ? p.favorites.filter((x) => x !== id)
      : [...p.favorites, id],
  }));
}
export function recordRecent(id: string) {
  return preferencesStore.update((p) => ({
    ...p,
    recents: [id, ...p.recents.filter((x) => x !== id)].slice(0, 12),
  }));
}

// Separate envelopes preserve existing PR #4 case/preferences/session schemas.
export const pediatricStore = new Store<PediatricSession>(
  gasStorage,
  "gas:pediatric:v1",
  newPediatricSession(),
  isPediatricSession,
  undefined,
  ["startedAt"],
);
export const searchStore = new Store<string[]>(
  gasStorage,
  "gas:searches:v1",
  [],
  (v): v is string[] =>
    Array.isArray(v) &&
    v.length <= 8 &&
    v.every((x) => typeof x === "string" && x.length > 0 && x.length <= 80),
);
export function recordSearch(query: string) {
  if (findIdentifiers(query).length) return Promise.resolve();
  const q = query.trim().slice(0, 80);
  return q
    ? searchStore.update((v) =>
        [q, ...v.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(
          0,
          8,
        ),
      )
    : Promise.resolve();
}

/**
 * B-20a: every store on the device, with the name a resident would use. StoreHealth shows a store that could not be
 * read; Recovery offers restore and reset for each. tests/store-health.test.ts checks every Store here is listed.
 */
/**
 * K-34 (packet 027): connected calendar feeds, their labels and the de-identified shifts read from them. The links are
 * bearer secrets and are never in this store or any other: they stay in the Keychain (services/scheduleFeedCore.ts).
 */
export const scheduleStore = new Store<ScheduleState>(
  gasStorage,
  "gas:schedule:v1",
  emptySchedule,
  isScheduleState,
);

export const allStores: { name: string; store: StoreView<unknown> }[] = [
  { name: "case log", store: acgmeCaseStore },
  { name: "cases", store: workspaceStore },
  { name: "planned cases (board)", store: boardStore },
  { name: "deleted cases", store: trashStore },
  { name: "ACGME filing status", store: filingStore },
  { name: "case templates", store: templateStore },
  { name: "rotations", store: rotationStore },
  { name: "case targets", store: targetStore },
  { name: "ACGME totals", store: startingTotalsStore },
  { name: "Siri inbox", store: siriInboxStore },
  { name: "My checklists", store: myChecklistStore },
  { name: "attending preferences", store: attendingPrefsStore },
  { name: "drug sets", store: drugSetStore },
  { name: "plan templates", store: planTemplateStore },
  { name: "saved phrases", store: phraseStore },
  { name: "notes on references", store: entryNoteStore },
  { name: "AI suggestion consent", store: aiConsentStore },
  { name: "app lock", store: appLockStore },
  { name: "filing reminder", store: filingReminderStore },
  { name: "ACGME site", store: acgmeSiteStore },
  { name: "ACGME spellings", store: acgmeSpellingStore },
  { name: "preferences", store: preferencesStore },
  { name: "v1 case log", store: caseStore },
  { name: "preparation session", store: checklistStore },
  { name: "crisis progress", store: crisisStore },
  { name: "pediatric preparation", store: pediatricStore },
  { name: "recent searches", store: searchStore },
  { name: "open sections by page type", store: sectionStateStore },
  { name: "calendar schedule (no links)", store: scheduleStore },
] as { name: string; store: StoreView<unknown> }[];

/** S-010: the onboarding site for defaultsFrom, read when a draft is made (empty until the resident types one). */
export function homeSite(): string {
  return preferencesStore.snapshot().data.homeSite ?? "";
}

/** U3.7 (S-083): the onboarding attending for defaultsFrom, read when a draft is made (empty until the resident types one). */
export function homeAttending(): string {
  return preferencesStore.snapshot().data.homeAttending ?? "";
}

/**
 * U3.7 (S-083, review fix): the residency the resident set, for the year in program of a case's own date (S-239);
 * undefined until a start date is set (a CA-year chip in the first-run sheet or the Log tab's residency form).
 */
export function homeResidency(): Residency | undefined {
  const p = preferencesStore.snapshot().data;
  if (!p.residencyStart) return undefined;
  return { start: p.residencyStart, years: p.residencyYears === "4" ? 4 : 3 };
}

/**
 * K-35: the connected calendar's site for a case on this date, when it matches a site already logged; else "". S-516: a
 * site that took ACGME's spelling is still found under the calendar's word while the two are remembered, and given in ACGME's.
 */
export function calendarSite(cases: AcgmeCase[], date: string): string {
  // U3.7: never the welcome sample's synthetic site.
  const sites = [
    ...new Set(withoutSamples(cases).map((c) => c.site).filter(Boolean)),
  ];
  const { data: pairs } = acgmeSpellingStore.snapshot();
  return calendarWord(pairs, "site", sites, daySite(scheduleStore.snapshot().data.shifts, date, withBothWords(pairs, "site", sites)) ?? "");
}

/** K-35, D-79: every attending in the case log, in its logged spelling (one per spelling ignoring case). */
export function loggedAttendings(cases: AcgmeCase[]): string[] {
  const seen = new Map<string, string>();
  for (const c of withoutSamples(cases)) {
    const a = (c.attending ?? "").trim();
    if (a && !seen.has(a.toLowerCase())) seen.set(a.toLowerCase(), a);
  }
  return [...seen.values()];
}

/**
 * K-35, D-79: attendings the connected calendar names for this date that the resident has already logged, in the
 * logged spelling. Suggestions only: no draft is ever filled from them. S-516: ACGME's spelling, as in calendarSite.
 */
export function calendarAttendings(cases: AcgmeCase[], date: string): string[] {
  const { data: pairs } = acgmeSpellingStore.snapshot();
  const logged = loggedAttendings(cases);
  const named = dayAttendings(scheduleStore.snapshot().data.shifts, date, withBothWords(pairs, "attending", logged));
  return [...new Set(named.map((n) => calendarWord(pairs, "attending", logged, n)))];
}
// The calendar's words are read with the remembered spellings, so a screen that has the one has the other.
scheduleStore.subscribe(() => void acgmeSpellingStore.load());

/**
 * U3.7 (S-083): take the welcome sample out of the case log and the cases (its case page). "Dismiss sample" calls it,
 * and so does the watcher below once a real case is logged. A store with no sample is left as it is.
 */
export const removeSamples = (from: Cases = caseRecords): Promise<void> =>
  // A list with no sample is not written, so its one-step backup (`:previous`) keeps the last real change.
  from.change((lists) => ({
    next: {
      ...lists,
      log: withoutSamples(lists.log),
      pages: lists.pages.some((c) => isSample(c.draft)) ? lists.pages.filter((c) => !isSample(c.draft)) : lists.pages,
    },
    result: undefined,
  }));

/**
 * U3.7 (S-083): once the log holds a real case (logged on any path, restored or migrated), the sample goes from both
 * stores: a logged sample, and one that was built and never logged (it sits only in the cases). Subscribed here,
 * once, for the whole app; LogFlow and QuickLog need no change. Returns the unsubscribe.
 */
export function watchSamples(
  log: StoreView<AcgmeCase[]> = acgmeCaseStore,
  from: Cases = caseRecords,
): () => void {
  let before = log.snapshot().data;
  return log.subscribe(() => {
    const { data: after, loaded, error } = asRead(log);
    const was = before;
    before = after;
    if (!loaded || error) return;
    // A logged sample beside a real case, or a real case just logged while a built sample waits unlogged.
    if (dropSamplesOnRealLog(was, after) === after && !realLogged(was, after)) return;
    void removeSamples(from).catch(() => {
      // A store that cannot be written keeps the sample; it still counts toward nothing (content/sample.ts).
    });
  });
}
watchSamples();
