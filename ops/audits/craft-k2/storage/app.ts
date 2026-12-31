/** One launch of Gas over a disk, with Preferences to restore from (as tests/restore-orders-s614.test.ts). Synthetic data only. */
import type { TestContext } from "node:test";
import { minimumsCountedBy, type AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import { acgmeCasesJson } from "../../../../expo/content/acgme/exportCases";
import { countsTowardProgress, progressLog } from "../../../../expo/content/cases";
import { confirmAsks, openRequiredAsks, type GasCase } from "../../../../expo/content/caseWorkspace";
import { recordKey, recordNumber, type CaseLists } from "../../../../expo/content/storedCase";
import { workspaceJson } from "../../../../expo/content/workspaceBackup";
import { finishLogged } from "../../../../expo/services/workspaceLog";
import { NOW, page } from "../../../../expo/tests/helpers/cases";
import { Disk, IosStorage } from "../../../../expo/tests/helpers/iosStorage";
import { appStores, press, screen, textIn } from "../../../../expo/tests/helpers/screen";

export const at = (t: TestContext, time: Date) => {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: time });
};
/** `old`: the move to case records is refused at every launch, so Gas stays on the four old stores. */
export async function open(t: TestContext, disk = new Disk(), old = false) {
  const { data } = appStores(t, disk, new IosStorage(disk, Infinity, old ? (_, __, key) => !!recordNumber(key) : undefined));
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await finishLogged(data.caseRecords, new Date()).catch(() => {});
  const picked = { text: "", made: "" };
  const about = screen("app/(tabs)/today/about.tsx", data, {
    "services/export": { exportText: async (_: string, text: string) => ((picked.made = text), true) },
    "services/pickText": { pickTextFile: async () => ({ name: "backup.json", text: picked.text }) },
    "expo-print": { printAsync: async () => {} },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}), useFocusEffect: () => {} },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
  });
  const lists = (): CaseLists => ({
    pages: data.workspaceStore.snapshot().data,
    log: data.acgmeCaseStore.snapshot().data,
    trash: data.trashStore.snapshot().data,
    filing: data.filingStore.snapshot().data,
  });
  return {
    disk, data, lists,
    /** A backup file chosen in Preferences; the last notice it shows. */
    choose: async (text: string) => {
      picked.text = text;
      await press(about.draw(), "Choose a backup file");
      return about.draw().filter((n) => n.type === "Notice").map((n) => textIn(n).replace(/\s+/g, " ").trim()).at(-1) ?? "";
    },
    backUp: async () => {
      picked.made = "";
      await press(about.draw(), "Back up Gas");
      return picked.made;
    },
    /** Every word on the page. */
    said: () => about.draw().map((n) => textIn(n).replace(/\s+/g, " ").trim()).filter(Boolean).join(" | "),
  };
}
export const read = <T,>(data: T) => ({ data, loaded: true, error: null });
export const cesareans = (l: CaseLists) =>
  progressLog(l.log, read(l.pages), read(l.filing)).filter((c) => countsTowardProgress(c) && minimumsCountedBy(c).includes("cesarean")).length;
export const DAY1 = "2026-12-01T18:00:00.000Z";
/** A cesarean logged on the TestFlight build: that Gas wrote what was owed only on the page. */
export const cesarean = (id: string, asks: ("asa" | "ageBand")[]): GasCase => {
  const p = page(`p-${id}`, id);
  const words = asks.map((a) => (a === "asa" ? "asa class" : "patient age band")).join(", ");
  return {
    ...p,
    loggedAt: DAY1,
    draft: { ...p.draft, category: "Cesarean section" } as AcgmeCase,
    ...(asks.length ? { asks: confirmAsks(asks) } : {}),
    status: asks.length ? "done" : "ready",
    history: [...p.history, { at: DAY1, input: "manual", added: words ? `logged; still owed: ${words}` : "logged; ready to file" }],
  };
};
/** The same page before it was logged. */
export const planned = (id: string): GasCase => {
  const { loggedAt: _, ...c } = cesarean(id, ["asa", "ageBand"]);
  return { ...c, status: "planned", history: c.history.slice(0, 1) } as GasCase;
};
export const plansOf = (pages: GasCase[], now = NOW) => workspaceJson(pages, [], [], now);
export const logOf = (rows: AcgmeCase[], now = NOW) => acgmeCasesJson(rows, now);
export const BOTH = ["ASA class", "Patient age band"];
/** [what each page asks, cesareans counted, rows, pages] */
export const asksAndCounts = (l: CaseLists) => [l.pages.map((p) => openRequiredAsks(p)), cesareans(l), l.log.length, l.pages.length];
/** Record n as a build that does not know its version reads it; gives the text that reads again. */
export function hide(disk: Disk, n = 1): string {
  const text = disk.text(recordKey(n))!;
  disk.files.set(recordKey(n), text.replace('"version":1', '"version":9'));
  return text;
}
