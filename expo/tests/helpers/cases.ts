/** Synthetic cases for the tests of the case records (ADR-007), and one launch of the app over a disk. */
import type { AcgmeCase } from "../../content/acgme/caseModel";
import type { FilingState } from "../../content/acgme/filingStatus";
import type { Trashed } from "../../content/acgme/trash";
import { newCase, type GasCase } from "../../content/caseWorkspace";
import { MARKER, type CaseLists, type Marker } from "../../content/storedCase";
import { openCases } from "../../services/caseRecords";
import { GasStorage } from "../../services/gasStorage";
import { Disk, IosStorage } from "./iosStorage";

export const NOW = new Date(2026, 11, 22, 12);
export const DAY = 86_400_000;
export const later = (days: number) => new Date(NOW.getTime() + days * DAY);
export const OLD_KEYS = {
  pages: "gas:cases-workspace:v1",
  log: "gas:acgme-cases:v1",
  trash: "gas:acgme-trash:v1",
  filing: "gas:acgme-filing:v1",
} as const;

export const row = (caseId: string, date = "2026-12-01", more: Partial<AcgmeCase> = {}): AcgmeCase =>
  ({
    kind: "procedure",
    caseId,
    date,
    yearInProgram: 2,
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
    ...more,
  }) as AcgmeCase;
export const page = (id: string, caseId: string, logged = true, date = "2026-12-01"): GasCase => ({
  ...newCase(id, row(caseId, date), "manual", "synthetic", NOW),
  ...(logged ? { loggedAt: NOW.toISOString() } : {}),
});
export const bin = (caseId: string, deletedAt = NOW.toISOString(), more: Partial<Trashed> = {}): Trashed => ({
  case: row(caseId),
  deletedAt,
  ...more,
});
export const filed = (n = "M-1"): FilingState => ({
  status: "filed",
  acgmeCaseNumber: n,
  filedAt: "2026-12-10T10:00:00.000Z",
  mapVersion: 1,
  fingerprint: "a",
});
export const submitted: FilingState = { status: "submitted", submittedAt: NOW.toISOString(), mapVersion: 1, fingerprint: "a" };
export const heldBy: FilingState = { status: "held", heldAt: NOW.toISOString(), from: "restore" };
export const byWord: FilingState = { status: "byWord", saidAt: NOW.toISOString() };

/** A phone of the shipped build: the four stores, each with a previous copy, and one more store. */
export async function oldPhone(lists: Partial<CaseLists>): Promise<Disk> {
  const s = new IosStorage();
  for (const [part, data] of Object.entries(lists)) {
    const text = JSON.stringify({ version: 1, data });
    await s.setItem(`${OLD_KEYS[part as keyof CaseLists]}:previous`, text);
    await s.setItem(OLD_KEYS[part as keyof CaseLists], text);
  }
  await s.setItem("gas:preferences:v1", "{}");
  return s.disk;
}
/** One launch of the app: the case records loaded, over a storage that can be killed or refused. */
export async function launch(disk: Disk, at = NOW, raw = new IosStorage(disk)) {
  const storage = new GasStorage(raw);
  const records = openCases(storage, () => at);
  await records.load();
  const [pages, log, trash, filing] = [records.view("pages"), records.view("log"), records.view("trash"), records.view("filing")];
  const lists = (): CaseLists => ({
    pages: pages.snapshot().data,
    log: log.snapshot().data,
    trash: trash.snapshot().data,
    filing: filing.snapshot().data,
  });
  return { disk, raw, storage, records, cases: records, pages, log, trash, filing, lists, named: () => records.problems().unread.map((u) => u.n) };
}
export type Launch = Awaited<ReturnType<typeof launch>>;
/** The lists as text, to compare: every value and every order; receipts by label. */
export const same = (l: CaseLists) =>
  JSON.stringify([l.pages, l.log, l.trash, Object.entries(l.filing).sort(([a], [b]) => (a < b ? -1 : 1))]);
export const markerOf = (disk: Disk): Marker | null => JSON.parse(disk.text(MARKER) ?? "null");
/** The old stores' texts, byte for byte. */
export const oldTexts = (disk: Disk) =>
  JSON.stringify(Object.values(OLD_KEYS).flatMap((k) => [disk.text(k), disk.text(`${k}:previous`)]));
