/**
 * D-34: import a case list from a CSV file (D-34a) or by pasting CSV or tab-separated text. The paste is held in memory only (ADR-002 P0);
 * identifier columns are dropped unread, every row is shown with what Gas would add, and nothing is written until
 * "Add N". Added cases go to "To confirm" so the resident checks each one. S-353: a resident first says which of them are
 * completely logged on ACGME. S-516: the same answer covers the cases of the list that are in Gas already and ready to file.
 */
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import {
  Accordion,
  AsyncButton,
  Button,
  Card,
  Check,
  Field,
  Notice,
} from "../components/ui";
import { FooterTextScale } from "../components/ui/Button";
import { acgmeCaseStore, acgmeSpellingStore, caseRecords, filingStore, homeResidency, maybeSent, trashStore, usePreference, useStore } from "../services/data";
import { addRows } from "../services/workspaceLog";
import { sayListedOnAcgme } from "../services/filingAttempt";
import {
  asListed,
  certain,
  readCaseList,
  similarCases,
  type CaseList,
  type ImportRow,
} from "../content/acgme/caseImport";
import {
  defaultsFrom,
  cleanPrivateFields,
  staffNames,
} from "../content/acgme/quickLog";
import { readyToFile } from "../content/acgme/batch";
import { asGiven, type AcgmeCase } from "../content/acgme/caseModel";
import { answeredTitle, doubtLine, doubts, leftLine, markedNote, saidOn, whyLeft, type Answer } from "../content/acgme/onAcgme";
import { optionLabelCap, wordFitCap } from "../content/toolLive";
import { logView } from "../content/onboarding";
import { knownFacts } from "../content/caseWorkspace";
import { dayTitleIn } from "../utils/dayTitle";
import { describeFindings } from "../utils/deidentify";
import { pickTextFile } from "../services/pickText";
import { feel } from "../services/haptics";
import { localDate } from "./QuickLog";
import { useFilingReviews } from "./filing/useFilingReviews";
import { cardTitle } from "./log/logListsModel";
import { OnAcgmeQuestion } from "./log/OnAcgmeQuestion";
import { useAddedNote } from "./log/useAddedNote";
import { BOX, CARD, useRoom, WholeTxt } from "./log/WholeTxt";

const SKIPPED: Record<Exclude<ImportRow["skip"], "not read" | "no date" | undefined>, string> = {
  "in log": "Already in your log: ",
  "in trash": "In your Trash: ",
  duplicate: "Skipped (duplicate): ",
};

const PASTE = "Or paste the case list";
const GONE = "It looked like a case that is no longer in your log.";
const CHANGED = "It looked like a case that has changed since. To compare them again, discard this list and read it again.";

/** One case on one line, its day in words (S-517). `owes`: it is said too when the attending or the site is still to set. */
function facts(c: AcgmeCase, today: string, owes = true): string {
  const { asa, ageBand } = knownFacts(c);
  return [
    c.date ? dayTitleIn(c.date, today) : "no date",
    ageBand,
    asa,
    c.kind === "procedure" ? c.anesthesia.join(" + ") || "technique to set" : null,
    c.kind === "procedure" ? c.category : null,
    c.attending || (owes && "attending to set"),
    c.site || (owes && "site to set"),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** A check in a card, its label whole at every text size. */
function CardCheck(p: { label: string; spoken: string; checked: boolean; onPress: () => void }) {
  return <Check flat {...p} labelNode={<WholeTxt less={CARD + BOX}>{p.label}</WholeTxt>} />;
}

export default function CaseImport() {
  const { data: cases } = useStore(acgmeCaseStore);
  const { data: trash } = useStore(trashStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const [pasted, setPasted] = useState("");
  // With the log it was read against, so that the rows and the cases named on them change only by a tap here.
  const [read, setRead] = useState<(CaseList & { log: AcgmeCase[] }) | null>(null);
  const [note, tell] = useAddedNote("added");
  const filed = useStore(filingStore);
  const reviews = useFilingReviews();
  const [anyway, setAnyway] = useState<ImportRow[]>([]);
  // S-434: rows the resident says are the similar case already in the log.
  const [same, setSame] = useState<ImportRow[]>([]);
  // S-353: a student has no ACGME log, so is not asked.
  const asks = logView(usePreference("role")).acgme;
  const [answer, setAnswer] = useState<Answer>("");
  const [picked, setPicked] = useState<ImportRow[]>([]);
  const say = (a: Answer) => {
    setAnswer(a);
    setPicked([]);
  };
  const toggle = (xs: ImportRow[], r: ImportRow) => (xs.includes(r) ? xs.filter((x) => x !== r) : [...xs, r]);
  const readList = (text: string) => {
    const list = readCaseList(text, cases, defaultsFrom(cases, localDate()), undefined, trash.map((t) => t.case.caseId), homeResidency(), pairs);
    setRead({ ...list, log: cases });
    setPasted("");
    tell(null);
    setAnyway([]);
    setSame([]);
    say("");
  };
  const similar = useMemo(() => similarCases(read?.rows ?? [], read?.log ?? [], anyway), [read, anyway]);
  /** Changes whether a row is added; an answer given for it as it was goes. */
  const leaveOut = (r: ImportRow) => {
    setSame((xs) => toggle(xs, r));
    setPicked((xs) => xs.filter((x) => x !== r));
  };
  /**
   * The case it was taken for is then free, so another row may be that one (similarCases). A row said to be the same as a
   * case that it is no longer compared with is open again.
   */
  const addAnyway = (r: ImportRow) => {
    const now = toggle(anyway, r);
    const next = similarCases(read?.rows ?? [], read?.log ?? [], now);
    const open = same.filter((x) => next.get(x)?.is !== similar.get(x)?.is);
    setAnyway(now);
    setSame((xs) => xs.filter((x) => !open.includes(x)));
    setPicked((xs) => xs.filter((x) => x !== r && !open.includes(x)));
  };
  const today = localDate();
  const adding = read ? read.rows.filter((r) => !same.includes(r) && (!r.skip || anyway.includes(r))) : [];
  const on = saidOn(answer, adding, picked);
  // S-516: the case in the log that a row is. The word can go on one in Ready to file that no other there is like.
  const caseOfRow = (r: ImportRow) => (same.includes(r) ? similar.get(r) : anyway.includes(r) ? undefined : r.logged);
  const known = asks && filed.loaded && !filed.error && reviews;
  const inLogNow = new Map(cases.map((c) => [c.caseId, c]));
  // The rows were compared with the log as it was: a case edited since may be none of them, so it takes no word from here.
  const asRead = new Map((read?.log ?? []).map((c) => [c.caseId, JSON.stringify(c)]));
  const changed = (label: string) => inLogNow.has(label) && JSON.stringify(inLogNow.get(label)) !== asRead.get(label);
  // Of rows said to be one case, the first stands for it. A case that left the log since the list was read is not asked about.
  const byLabel = new Map<string, ImportRow>();
  for (const r of (known && read?.rows) || []) {
    const label = caseOfRow(r)?.is;
    if (label && inLogNow.has(label) && !byLabel.has(label)) byLabel.set(label, r);
  }
  const inGas = [...byLabel.values()];
  const together = (rows: readonly ImportRow[]) => certain(rows.map((row) => ({ row, logged: caseOfRow(row)! }))).map((x) => x.row);
  const ready = new Set(inGas.length && known ? readyToFile(cases, filed.data, known, today).map((c) => c.caseId) : []);
  const can = together(inGas.filter((r) => ready.has(caseOfRow(r)!.is) && !changed(caseOfRow(r)!.is)));
  // Under Some, one of two alike is not marked unless the other is too.
  const mark = together(saidOn(answer, can, picked));
  const stays = inGas.filter((r) => !can.includes(r) || (answer === "Some" && picked.includes(r) && !mark.includes(r)));
  const why = (r: ImportRow) =>
    whyLeft(caseOfRow(r)!.could.flatMap((l) => (inLogNow.has(l) ? [{ c: inLogNow.get(l)!, state: filed.data[l], ready: ready.has(l), changed: changed(l) }] : [])), today);
  const left = leftLine(stays.map(why));
  // A guessed site or attending is drawn only where Gas would add it.
  const caseOf = (r: ImportRow) => (on.includes(r) || !adding.includes(r) ? asListed(r) : r.draft);
  const likeCase = (says: string, label: string | undefined) => {
    const c = inLogNow.get(label ?? "");
    if (c && changed(c.caseId)) return CHANGED;
    return c ? `${says} already in your log: ${[c.procedure ?? cardTitle(c), facts(asGiven(c), today)].join(" · ")}` : "";
  };
  // S-299: a case already here, by its Gas ID, is counted apart from the rows skipped for another reason.
  const inLog = read ? read.rows.filter((r) => r.skip === "in log").length : 0;
  const inTrash = read ? read.rows.filter((r) => r.skip === "in trash").length : 0;
  const unread = read ? read.rows.filter((r) => r.skip === "not read").length : 0;
  const skipped = read ? read.rows.length - adding.length - inLog - inTrash - unread : 0;
  const fromGas = read?.columns.some((c) => c.as === "gas");
  const dropped = read
    ? read.columns.filter((c) => c.as === "dropped").map((c) => c.header)
    : [];
  const findings = read ? read.rows.flatMap((r) => r.findings) : [];
  const inCard = useRoom(CARD);
  const go = adding.length
    ? `${answeredTitle(`Add ${adding.length}`, answer, adding.length, on.length)}${mark.length ? ` · mark ${mark.length} already in Gas` : ""}`
    : `Mark ${mark.length} on ACGME`;
  return (
    <Accordion title="Import a case list">
      {/* S-517: at the largest text sizes no word on this screen breaks inside itself. */}
      <FooterTextScale.Provider value={optionLabelCap([go, "Choose", "Discard"], inCard)}>
      {note ? <Notice>{note}</Notice> : null}
      {!read ? (
        <Card>
          <WholeTxt less={CARD} muted size={13}>
            Choose or paste a spreadsheet or another app’s export (CSV or tab-separated, with a header row). It stays on this phone and is never saved: columns such as name, MRN or date of birth are dropped without being read, and every other cell is checked for identifiers. You see every row before anything is added.
          </WholeTxt>
          <AsyncButton
            title="Choose a CSV file"
            action={async () => {
              const f = await pickTextFile("caseList");
              if (f) readList(f.text);
            }}
          />
          <Field
            label={PASTE}
            labelCap={(width, size) => wordFitCap([PASTE], width, size)}
            value={pasted}
            onChange={setPasted}
            multiline
          />
          <Button
            title="Read the list"
            disabled={!pasted.trim()}
            onPress={() => readList(pasted)}
          />
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          <Card tone={dropped.length || findings.length || unread ? "amber" : "blue"}>
            <WholeTxt less={CARD} bold>
              {[
                `${adding.length} to add`,
                inLog ? `${inLog} already in your log` : "",
                inTrash ? `${inTrash} in your Trash` : "",
                skipped || !(inLog || inTrash || unread) ? `${skipped} skipped` : "",
                unread ? `${unread} not read` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </WholeTxt>
            {dropped.length ? <WholeTxt less={CARD} size={13}>{`Columns dropped unread: ${dropped.join(", ")}`}</WholeTxt> : null}
            {findings.length ? (
              <WholeTxt less={CARD} size={13}>{`Removed from other cells: ${describeFindings(findings)}`}</WholeTxt>
            ) : null}
            <WholeTxt less={CARD} muted size={13}>
              {fromGas
                ? "Read as a case list exported from Gas."
                : `Read as: ${read.columns
                    .filter((c) => c.as !== "dropped" && c.as !== "ignored")
                    .map((c) => `${c.header} → ${c.as}`)
                    .join(", ")}`}
            </WholeTxt>
          </Card>
          {asks && adding.length + can.length ? (
            <OnAcgmeQuestion n={adding.length + can.length} here={can.length} doubt={doubtLine(adding.map(asListed))} answer={answer} onAnswer={say} />
          ) : null}
          {left ? <WholeTxt muted size={13}>{left}</WholeTxt> : null}
          {read.rows.map((r, i) => {
            const c = asGiven(caseOf(r));
            if (r.skip === "not read")
              return (
                <Card key={i}>
                  <WholeTxt less={CARD} bold>{`Not read: line ${r.line}`}</WholeTxt>
                  <WholeTxt less={CARD} muted size={13}>
                    Its cells do not line up with the header, so none of it was kept. Check its commas and quotes, or log the case yourself.
                  </WholeTxt>
                </Card>
              );
            // S-371: a line with no date may be a broken one, with a name where the case should be: say only where it is.
            if (r.skip === "no date")
              return (
                <Card key={i}>
                  <WholeTxt less={CARD} bold>{`Skipped (no date): line ${r.line}`}</WholeTxt>
                  <WholeTxt less={CARD} muted size={13}>Give it a date in the list, or log the case yourself.</WholeTxt>
                </Card>
              );
            const title = c.procedure ?? (fromGas ? cardTitle(c) : "No procedure");
            const alike = r.skip ? "" : likeCase("Similar case", similar.get(r)?.is) || (same.includes(r) ? GONE : "");
            const twin = same.includes(r) && same.find((x) => x !== r && similar.get(x)?.is === similar.get(r)?.is);
            const owed = adding.includes(r) ? doubts(c) : [];
            return (
              <Card key={i} tone={adding.includes(r) ? "green" : undefined}>
                <WholeTxt less={CARD} bold>
                  {`${same.includes(r) ? "Left out: " : r.skip && !anyway.includes(r) ? SKIPPED[r.skip] : ""}${title}`}
                </WholeTxt>
                <WholeTxt less={CARD} muted size={13}>{facts(c, today, adding.includes(r))}</WholeTxt>
                {owed.length ? <WholeTxt less={CARD} muted size={13}>{`To check: ${owed.join(", ")}.`}</WholeTxt> : null}
                {/* S-390: a row that looks like another case may still be another patient. */}
                {r.skip === "duplicate" ? (
                  <>
                    <WholeTxt less={CARD} muted size={13}>
                      {r.sameAs
                        ? fromGas
                          ? `Same case ID as line ${r.sameAs}.`
                          : `Same as line ${r.sameAs} in the columns Gas reads.`
                        : likeCase("Looks like a case", r.logged?.is) || GONE}
                    </WholeTxt>
                    <CardCheck
                      label="Another patient: add it"
                      spoken={`Another patient: add it. Line ${r.line}, ${title}`}
                      checked={anyway.includes(r)}
                      onPress={() => addAnyway(r)}
                    />
                  </>
                ) : null}
                {/* S-434: said, never decided here: two patients may well have the same operation on one day. */}
                {alike ? (
                  <>
                    <WholeTxt less={CARD} muted size={13}>{alike}</WholeTxt>
                    <CardCheck
                      label="Same case: leave it out"
                      spoken={`Same case: leave it out. Line ${r.line}, ${title}`}
                      checked={same.includes(r)}
                      onPress={() => leaveOut(r)}
                    />
                  </>
                ) : null}
                {twin ? <WholeTxt less={CARD} muted size={13}>{`Line ${twin.line} is left out as the same case too.`}</WholeTxt> : null}
                {stays.includes(r) ? (
                  <WholeTxt less={CARD} muted size={13}>{`Stays as it is: ${why(r)}.`}</WholeTxt>
                ) : null}
                {answer === "Some" && (adding.includes(r) || can.includes(r)) ? (
                  <CardCheck
                    label="On ACGME"
                    spoken={`On ACGME, completely logged. Line ${r.line}, ${title}`}
                    checked={picked.includes(r)}
                    onPress={() => setPicked((xs) => toggle(xs, r))}
                  />
                ) : null}
              </Card>
            );
          })}
          {asks && !answer && adding.length + can.length ? (
            <WholeTxt muted size={13}>{`Answer the question above to ${adding.length ? "add" : "mark"} them.`}</WholeTxt>
          ) : null}
          {asks && answer && can.length && !adding.length && !mark.length ? <WholeTxt muted size={13}>Nothing to add or to mark.</WholeTxt> : null}
          {adding.length || mark.length ? (
            <AsyncButton
              title={go}
              disabled={asks && !!adding.length && !answer}
              action={async () => {
                // The cases already here first: if one write fails, none is in Gas twice.
                const marked = mark.length ? await sayListedOnAcgme(caseRecords, mark.map((r) => caseOfRow(r)!.is), new Date(), today) : [];
                const clean = adding.map((r) => cleanPrivateFields(caseOf(r), staffNames(cases, r.draft)).case);
                await filingStore.load();
                const said = on.map((r) => r.draft.caseId);
                await addRows(caseRecords, clean, maybeSent, said);
                feel("caseImported");
                setRead(null);
                tell({ ids: clean.map((c) => c.caseId), said, also: [markedNote(marked.length), answer === "No" ? "" : left].filter(Boolean).join(" ") });
              }}
            />
          ) : null}
          <Button subtle title="Discard" onPress={() => setRead(null)} />
        </View>
      )}
      </FooterTextScale.Provider>
    </Accordion>
  );
}
