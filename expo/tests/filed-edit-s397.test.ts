/** S-397, S-188: a case on ACGME's list is corrected in Gas, and its case page keeps what is still asked. Synthetic cases only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readyToFile } from "../content/acgme/batch";
import { currentFilings } from "../content/acgme/currentFilings";
import { intendedValues } from "../content/acgme/fieldmap";
import { fingerprint, type FilingState } from "../content/acgme/filingStatus";
import * as caseLine from "../features/log/caseLine";
import * as logListsModel from "../features/log/logListsModel";
import * as receiptModel from "../features/log/receiptModel";
import type { GasCase } from "../content/caseWorkspace";
import { filed, oldPhone, page, row, submitted } from "./helpers/cases";
import { IosStorage } from "./helpers/iosStorage";
import { appStores, button, DRAWN, press, screen, textIn } from "./helpers/screen";

const ID = "G-AAAAA";
const COPY = "Changes Gas's copy, not your ACGME entry";

test("S-397: a filed case with no case page is corrected on the Log tab's sheet, which says what it changes; it reads Changed since filing and is not offered for filing", async (t) => {
  const c = row(ID);
  const receipt = { ...filed(), fingerprint: fingerprint(intendedValues(c)) } as FilingState;
  for (const [state, opens, says] of [[receipt, true, true], [{ ...receipt, status: "changed" }, true, true], [submitted, false, false], [undefined, true, false]] as const) {
    const { data } = appStores(t, await oldPhone({ pages: [], log: [c], filing: state ? { [ID]: state as FilingState } : {} }));
    await Promise.all(data.allStores.map(({ store }) => store.load()));
    const tab = screen("features/log/QuickLog.tsx", data, {
      "expo-router": { useRouter: () => ({ setParams() {} }), useNavigation: () => ({ setParams() {} }), useLocalSearchParams: () => ({ edit: ID }), useFocusEffect: (f: () => unknown) => void f() },
      "features/log/quickLogState": DRAWN,
      "features/log/QuickLogSheet": DRAWN,
      "features/log/logListsModel": logListsModel,
      "features/log/receiptModel": receiptModel,
      "features/log/caseLine": caseLine,
      "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
    });
    const draw = () => tab.draw("QuickLogProvider", { children: null });
    draw();
    const what = String(state?.status);
    assert.equal(draw().some((n) => n.type === "Accordion" && n.props.title === "Change details"), opens, what);
    assert.equal(draw().some((n) => textIn(n) === COPY), says, what);
    if (!says) continue;
    draw().find((n) => n.props.label === "ASA")!.props.onChange("3");
    assert.ok(!button(draw(), "Save case").disabled);
    await press(draw(), "Save case");
    await new Promise((r) => setTimeout(r, 50));
    const log = data.acgmeCaseStore.snapshot().data;
    const now = currentFilings(log, data.filingStore.snapshot().data);
    assert.deepEqual([(log[0] as unknown as { asa: number }).asa, now[ID].status, readyToFile(log, now, undefined, "2026-12-23").length], [3, "changed", 0]);
  }
});

const asks: GasCase["asks"] = [{ field: "asa", question: "ASA class?", options: ["1", "2", "3"], board: true }];

test("S-188: the page of a case on ACGME still shows what the board asked and nobody answered, once, and no preparation line; one submitted and not yet read there waits", async (t) => {
  const { data } = appStores(t, await oldPhone({ pages: [], log: [], filing: {} }));
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  for (const place of ["page", "or"])
    for (const status of ["filed", "changed", "submitted", "ready"])
      for (const open of [asks, undefined]) {
        const sent = status !== "ready";
        const body = screen("features/case/CasePage.tsx", data, {
          "expo-router": { useRouter: () => ({ push() {} }), useIsFocused: () => true },
          "features/case/usePageState": { useFeedback: () => ({ shown: {}, say() {}, hush() {} }), useOpenedInRoom() {}, usePendingDelete: () => ({}), CaseSay: { Provider: "Provider" }, InRoom: { Provider: "Provider" }, ShownCase: { Provider: "Provider" } },
          "features/case/caseView": createRequire(__filename)("../features/case/caseView"),
          "features/case/FinishCase": { useLogStatus: () => ({ sent, status }) },
          "features/case/usePageSettled": { usePageSettled: (x: boolean) => x },
          "features/case/BoardAsks": DRAWN,
          "features/case/CasePrep": DRAWN,
        });
        const c: GasCase = { ...page("p1", ID), ...(open ? { asks: open } : {}) };
        const tree = body.draw("CasePage", { c, place, initialStage: "prep" });
        const what: string = `${place}, ${status}, asks ${!!open}`;
        const asked = tree.map((n) => String(n.props.title ?? textIn(n))).filter((x) => /^(Not answered yet|Before logging)/.test(x));
        const shown = place === "or" ? ["Before logging\nASA"] : status === "submitted" ? [] : [sent ? "Not answered yet\nASA" : "Before logging: ASA4 prep steps left"];
        assert.deepEqual(asked.slice(0, 1), open ? shown : [], what);
        assert.equal(tree.some((n) => /prep steps? left|Preparation/.test(textIn(n))), !sent, what);
      }
});

test("S-188: one tap on that question answers a case read on ACGME's list, in Gas only: page and row take it, the case reads Changed since filing, and it is not asked again", async (t) => {
  const FINISH_ASA = "Finish: ASA class";
  for (const old of [false, true])
    for (const from of ["filed", "changed"] as const)
      for (const owes of [false, true])
        for (const typed of ["3", "2"]) {
          const c = row(ID, undefined, owes ? { reconcile: [FINISH_ASA] } : {});
          const receipt = { ...filed(), status: from, fingerprint: from === "changed" ? "a" : fingerprint(intendedValues(c)) } as FilingState;
          const raw = new IosStorage(await oldPhone({ pages: [{ ...page("p1", ID), asks }], log: [c], filing: { [ID]: receipt } }));
          const { data } = appStores(t, raw.disk, raw);
          raw.refuse = () => old;
          await data.caseRecords.load();
          raw.refuse = () => false;
          await Promise.all(data.allStores.map(({ store }) => store.load()));
          const shown = () => data.workspaceStore.snapshot().data[0];
          const lines = shown().history.length;
          const s = screen("features/case/BoardAsks.tsx", data, { "features/case/AskChoice": DRAWN, "features/case/Details": { Details: "Details" }, "features/case/usePageState": { InRoom: undefined }, "features/case/saveCase": DRAWN });
          s.draw("BoardAsks", { c: shown() }).find((n) => n.type === "Choice")!.props.onChange(typed);
          await new Promise((r) => setTimeout(r, 50));
          const log = data.acgmeCaseStore.snapshot().data;
          const now = currentFilings(log, data.filingStore.snapshot().data);
          const what = `${from}, owes ${owes}, old stores ${old}, ${typed}`;
          assert.deepEqual([(log[0] as unknown as { asa: number }).asa, (shown().draft as unknown as { asa: number }).asa], [Number(typed), Number(typed)], what);
          assert.deepEqual([shown().asks ?? [], log[0].reconcile ?? [], shown().history.length], [[], [], lines], what);
          assert.deepEqual([now[ID].status, "acgmeCaseNumber" in now[ID] && now[ID].acgmeCaseNumber], [typed === "3" || from === "changed" ? "changed" : "filed", "M-1"], what);
          assert.deepEqual(readyToFile(log, now, undefined, "2026-12-23"), [], what);
        }
});
