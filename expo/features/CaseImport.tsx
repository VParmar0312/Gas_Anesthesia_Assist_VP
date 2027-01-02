/**
 * D-34: import a case list from a CSV file (D-34a) or by pasting CSV or tab-separated text. The paste is held in memory only (ADR-002 P0);
 * identifier columns are dropped unread, every row is shown with what Gas would add, and nothing is written until
 * "Add N". Added cases go to "To confirm" so the resident checks each one. S-353: a resident first says which of them are
 * completely logged on ACGME. S-516: the same answer covers the cases of the list that are in Gas already and ready to file.
 * S-568: when the dates can be read two ways the resident says which first. S-574: a row that by the time of Add looks like a
 * case logged since is asked about first. For both the text stays in memory until Add or Discard.
 */
import React, { type ComponentRef, useMemo, useRef, useState } from "react";
import { type TextInput, View } from "react-native";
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
  asksAgain,
  asListed,
  certain,
  likeCases,
  readCaseList,
  readColumn,
  similarCases,
  type CaseList,
  type ImportRow,
} from "../content/acgme/caseImport";
import {
  defaultsFrom,
  cleanPrivateFields,
  staffNames,
} from "../content/acgme/quickLog";
import { isByWord } from "../content/acgme/filingStatus";
import { readyToFile } from "../content/acgme/batch";
import { asGiven, type AcgmeCase } from "../content/acgme/caseModel";
import { describeRemoved } from "../content/acgme/listCells";
import type { DateOrder } from "../content/acgme/listDays";
import { stillInTrash } from "../content/acgme/trash";
import { CHANGED, GONE, LEFT, notYet, nowHere, SKIPPED } from "../content/acgme/importLine";
import { ANOTHER_LINE, answeredTitle, doubtLine, doubts, leftLine, markedNote, saidOn, whyLeft, type Answer } from "../content/acgme/onAcgme";
import { optionLabelCap, wordFitCap } from "../content/toolLive";
import { logView } from "../content/onboarding";
import { dayTitleIn } from "../utils/dayTitle";
import { pickTextFile } from "../services/pickText";
import { feel } from "../services/haptics";
import { localDate } from "./QuickLog";
import { useFilingReviews } from "./filing/useFilingReviews";
import { showTogether } from "./useFieldInView";
import { cardTitle, factsLine as facts } from "./log/logListsModel";
import { AtTop } from "./log/AtTop";
import { DatesQuestion } from "./log/DatesQuestion";
import { OnAcgmeQuestion } from "./log/OnAcgmeQuestion";
import { useAddedNote } from "./log/useAddedNote";
import { BOX, CARD, useRoom, WholeTxt } from "./log/WholeTxt";

const PASTE = "Or paste the case list";

/** A check in a card, its label whole at every text size. */
function CardCheck(p: { label: string; spoken: string; checked: boolean; onPress: () => void }) {
  return <Check flat {...p} labelNode={<WholeTxt less={CARD + BOX}>{p.label}</WholeTxt>} />;
}

export default function CaseImport() {
  const { data: cases } = useStore(acgmeCaseStore);
  const { data: binned } = useStore(trashStore);
  const trash = useMemo(() => stillInTrash(binned, new Date()), [binned]);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const [pasted, setPasted] = useState("");
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const paste = useRef<ComponentRef<typeof View>>(null);
  // With the log it was read against, so that the rows and the cases named on them change only by a tap here.
  const [read, setRead] = useState<(CaseList & { log: AcgmeCase[]; trash: typeof trash; text: string; order?: DateOrder; again?: string; tried?: string[]; earlier?: Map<string, number> }) | null>(null);
  const [added, tell] = useAddedNote("added");
  const note = read?.again || added;
  /** S-582: the taps on Add that were answered: each answer is brought into view. */
  const [taps, setTaps] = useState(0);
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
  const readNow = (text: string, order?: DateOrder, log = cases) => readCaseList(text, log, defaultsFrom(log, localDate()), undefined, trash.map((t) => t.case.caseId), homeResidency(), pairs, order);
  /** Without the rows of this list that a try to add them has saved: adding one of them again changes nothing. */
  const others = useMemo(() => cases.filter((c) => !read?.tried?.includes(c.caseId)), [cases, read]);
  /** S-607: the rows against the log and the Trash of now, for what is said of them. Which are added changes only by a tap. */
  const now = useMemo(
    () => (read && (read.log !== cases || read.trash !== trash) ? readNow(read.text, read.order, others).rows : read?.rows) ?? [],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the rest of what readNow reads is as it was when the list was read
    [read, cases, trash, others],
  );
  const likeNow = useMemo(() => likeCases(now, others), [now, others]);
  const readList = (text: string, order?: DateOrder, again = "", earlier?: Map<string, number>) => {
    const list = readNow(text, order);
    // Only a second review of the open list keeps previously saved line numbers (S-1003).
    setRead({ ...list, log: cases, trash, text, order, again, earlier });
    setPasted("");
    tell(null);
    setAnyway([]);
    setSame([]);
    say("");
    return list.rows;
  };
  const like = useMemo(() => likeCases(read?.rows ?? [], read?.log ?? []), [read]);
  const similar = useMemo(() => similarCases(read?.rows ?? [], read?.log ?? [], anyway, like), [read, anyway, like]);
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
    const next = similarCases(read?.rows ?? [], read?.log ?? [], now, like);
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
  /** The dates first: the answer reads the list again, and the rows of the other answers with it. */
  const open = !!read?.question && !read.order;
  const known = asks && !open && filed.loaded && !filed.error && reviews;
  const inLogNow = new Map(cases.map((c) => [c.caseId, c]));
  // The rows were compared with the log as it was: a case edited since may be none of them, so it takes no word from here.
  const asRead = new Map((read?.log ?? []).map((c) => [c.caseId, JSON.stringify(c)]));
  const changed = (label: string) => inLogNow.has(label) && JSON.stringify(inLogNow.get(label)) !== asRead.get(label);
  // Of rows said to be one case, the one that the resident said is it stands for it, else the first. A case that left the
  // log since the list was read is not asked about.
  const byLabel = new Map<string, ImportRow>();
  for (const r of known && read ? [...read.rows.filter((x) => same.includes(x)), ...read.rows] : []) {
    const label = caseOfRow(r)?.is;
    if (label && inLogNow.has(label) && !byLabel.has(label)) byLabel.set(label, r);
  }
  const standing = new Set(byLabel.values());
  const inGas = read?.rows.filter((r) => standing.has(r)) ?? [];
  const sureOf = (rows: readonly ImportRow[], others?: ReadonlySet<string>) =>
    certain(rows.map((row) => ({ row, logged: caseOfRow(row)!, said: same.includes(row) })), others).map((x) => x.row);
  const ready = new Set(inGas.length && known ? readyToFile(cases, filed.data, known, today).map((c) => c.caseId) : []);
  const isReady = (r: ImportRow) => ready.has(caseOfRow(r)!.is) && !changed(caseOfRow(r)!.is);
  const sure = sureOf(inGas);
  const can = sure.filter(isReady);
  // Under Some, one of two alike is not marked unless the other is too, nor a case that a row not switched on may be (S-567).
  const said = saidOn(answer, sure, picked);
  const notSaid = answer === "Some" ? [...adding, ...inGas].filter((r) => !on.includes(r) && !said.includes(r)) : [];
  const mark = sureOf(said, new Set(notSaid.flatMap((r) => like.get(r)?.map((c) => c.label) ?? []))).filter(isReady);
  const held = can.filter((r) => said.includes(r) && !mark.includes(r));
  const stays = inGas.filter((r) => !can.includes(r) || held.includes(r));
  const alone = sureOf(said);
  const why = (r: ImportRow) => {
    if (held.includes(r) && alone.includes(r)) return ANOTHER_LINE;
    const { is, could } = caseOfRow(r)!;
    // Each case it could be is a row of its own: how its own stands is what counts.
    const labels = sure.includes(r) && !held.includes(r) ? [is] : could;
    return whyLeft(labels.flatMap((l) => (inLogNow.has(l) ? [{ c: inLogNow.get(l)!, state: filed.data[l], ready: ready.has(l), changed: changed(l) }] : [])), today);
  };
  const left = leftLine(stays.map(why));
  // A guessed site or attending is drawn only where Gas would add it.
  const caseOf = (r: ImportRow) => (on.includes(r) || !adding.includes(r) ? asListed(r) : r.draft);
  const named = (says: string, label: string | undefined) => {
    const c = inLogNow.get(label ?? "");
    return c ? `${says} already in your log: ${[c.procedure ?? cardTitle(c), facts(asGiven(c), today)].join(" · ")}` : "";
  };
  const likeCase = (says: string, label: string | undefined) => (label && changed(label) ? CHANGED : named(says, label));
  /** The cases that a row of the list is taken for; how a case reads on a card. */
  const isRowOf = new Set(read?.rows.map((r) => caseOfRow(r)?.is));
  const looks = (label: string) => likeCase("", label);
  /** Whether the log or the Trash holds the row's case now: of a row skipped for that when the list was read. */
  const byId = (r: ImportRow) => {
    if (r.skip !== "in log" && r.skip !== "in trash") return undefined;
    const skip = now[read!.rows.indexOf(r)]?.skip;
    return skip === "in log" || skip === "in trash" ? skip : "left";
  };
  const since = (label: string) => !asRead.has(label) || changed(label);
  /** The rows to add that the log has come to hold a case like, which Add asks about first; and what is said of one. */
  const asked = !read || now === read.rows ? [] : asksAgain(adding, read.rows, now, others, since, likeNow);
  const nowLine = (r: ImportRow, alike: string) => {
    const row = asked.includes(r) ? now[read!.rows.indexOf(r)] : undefined;
    if (!row || (alike && !row.skip)) return "";
    return nowHere(row.skip, row.logged ? named("Looks like a case", row.logged.is) : named("Similar case", likeNow.get(row)?.find((c) => since(c.label))?.label));
  };
  // S-299: a case already here, by its Gas ID, is counted apart from the rows skipped for another reason.
  const inLog = read ? read.rows.filter((r) => byId(r) === "in log").length : 0;
  const inTrash = read ? read.rows.filter((r) => byId(r) === "in trash").length : 0;
  const undated = read ? read.rows.filter((r) => r.skip === "two days").length : 0;
  const unread = read ? read.rows.filter((r) => r.skip === "not read").length : 0;
  const skipped = read ? read.rows.length - adding.length - inLog - inTrash - undated - unread : 0;
  const counts = [
    `${adding.length} to add`,
    inLog ? `${inLog} already in your log` : "",
    inTrash ? `${inTrash} in your Trash` : "",
    undated ? `${undated} with an unclear date` : "",
    skipped || !(inLog || inTrash || undated || unread) ? `${skipped} skipped` : "",
    unread ? `${unread} not read` : "",
  ].filter(Boolean).join(" · ");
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
      {note ? <AtTop key={taps} say={note} below={12}><Notice><WholeTxt less={CARD}>{note}</WholeTxt></Notice></AtTop> : null}
      {!read ? (
        <Card>
          <WholeTxt less={CARD} muted role="secondary">
            Choose or paste a spreadsheet or another app’s export (CSV or tab-separated, with a header row). It stays on this phone and is never saved: columns such as name, MRN or date of birth are dropped without being read, and every other cell is checked for identifiers. You see every row before anything is added.
          </WholeTxt>
          <AsyncButton
            title="Choose a CSV file"
            action={async () => {
              const f = await pickTextFile("caseList");
              if (f) readList(f.text);
            }}
          />
          <View ref={paste} style={{ gap: 12 }}>
          <Field
            label={PASTE}
            inputRef={field}
            // S-462: Read the list comes into view with the field, not behind the bar above the keyboard.
            onFocus={() => showTogether(field.current?.parentElement ?? null, paste.current)}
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
          </View>
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          {/* S-618: a pasted list was read far down the page, at the end of what was pasted. */}
          <AtTop say={counts}>
          <Card tone={dropped.length || findings.length || unread ? "amber" : "blue"}>
            <WholeTxt less={CARD} bold>
              {counts}
            </WholeTxt>
            {dropped.length ? <WholeTxt less={CARD} role="secondary">{`Columns dropped unread: ${dropped.join(", ")}`}</WholeTxt> : null}
            {findings.length ? (
              <WholeTxt less={CARD} role="secondary">{`Removed from other cells: ${describeRemoved(findings)}`}</WholeTxt>
            ) : null}
            <WholeTxt less={CARD} muted role="secondary">
              {fromGas
                ? "Read as a case list exported from Gas."
                : `Read as: ${read.columns
                    .filter((c, i) => c.as !== "dropped" && c.as !== "ignored" && i === readColumn(read.columns, c.as))
                    .map((c) => `${c.header} → ${c.as}`)
                    .join(", ")}`}
            </WholeTxt>
            {read.because ? <WholeTxt less={CARD} muted role="secondary">{`Read as ${read.because.order} first, because of ${read.because.written}.`}</WholeTxt> : null}
          </Card>
          </AtTop>
          {read.question ? <DatesQuestion {...read.question} answer={read.order} onAnswer={(order) => (order === read.order ? undefined : readList(read.text, order, "", read.earlier))} /> : null}
          {asks && !open && adding.length + can.length ? (
            <OnAcgmeQuestion n={adding.length + can.length} here={can.length} doubt={doubtLine(adding.map(asListed))} answer={answer} onAnswer={say} />
          ) : null}
          {left ? <WholeTxt muted role="secondary">{left}</WholeTxt> : null}
          {read.rows.map((r, i) => {
            const c = asGiven(caseOf(r));
            if (r.skip === "not read")
              return (
                <Card key={i}>
                  <WholeTxt less={CARD} bold>{`Not read: line ${r.line}`}</WholeTxt>
                  <WholeTxt less={CARD} muted role="secondary">
                    Its cells do not line up with the header, so none of it was kept. Check its commas and quotes, or log the case yourself.
                  </WholeTxt>
                </Card>
              );
            // S-371: a line with no date may be a broken one, with a name where the case should be: say only where it is.
            if (r.skip === "no date")
              return (
                <Card key={i}>
                  <WholeTxt less={CARD} bold>{`Skipped (no date): line ${r.line}`}</WholeTxt>
                  <WholeTxt less={CARD} muted role="secondary">Give it a date such as 1 Dec 2026 in the list, or log the case yourself.</WholeTxt>
                </Card>
              );
            if (r.skip === "two days")
              return (
                <Card key={i}>
                  <WholeTxt less={CARD} bold>{`Unclear date: line ${r.line}`}</WholeTxt>
                  <WholeTxt less={CARD} muted role="secondary">
                    {`It can be ${r.days!.map((d) => dayTitleIn(d, today)).join(" or ")}. ${open ? "Answer the question above." : "Write the day as 1 Dec 2026 in the list, or log the case yourself."}`}
                  </WholeTxt>
                </Card>
              );
            const title = c.procedure ?? (fromGas ? cardTitle(c) : "No procedure");
            const its = similar.get(r);
            const alike = r.skip ? "" : likeCase("Similar case", its && [its.is, ...its.could].find((l) => inLogNow.has(l))) || (same.includes(r) ? GONE : "");
            const lineNow = nowLine(r, alike);
            const here = byId(r);
            const mine = caseOfRow(r)?.is;
            const twin = mine && read.rows.find((x) => x !== r && (same.includes(x) || same.includes(r)) && caseOfRow(x)?.is === mine);
            const other = !r.skip || r.sameAs || !mine ? undefined : r.logged?.could.find((l) => l !== mine && !isRowOf.has(l) && looks(l) !== looks(mine));
            const owed = adding.includes(r) ? doubts(c) : [];
            return (
              <Card key={i} tone={adding.includes(r) ? "green" : undefined}>
                <WholeTxt less={CARD} bold>
                  {`${same.includes(r) ? "Left out: " : r.skip && !anyway.includes(r) ? (here === "left" ? "Skipped: " : SKIPPED[here ?? r.skip]) : ""}${title}`}
                </WholeTxt>
                <WholeTxt less={CARD} muted role="secondary">{facts(c, today, adding.includes(r))}</WholeTxt>
                {owed.length ? <WholeTxt less={CARD} muted role="secondary">{`To check: ${owed.join(", ")}.`}</WholeTxt> : null}
                {adding.includes(r) && r.lost?.length ? (
                  <WholeTxt less={CARD} muted role="secondary">
                    {`The list’s ${r.lost.join(" and ")} ${r.lost.length > 1 ? "were" : "was"} not kept: Gas takes out what could identify a patient, place names too. Set ${r.lost.length > 1 ? "them" : "it"} when you finish the case.`}
                  </WholeTxt>
                ) : null}
                {/* S-390: a row that looks like another case may still be another patient. */}
                {r.skip === "duplicate" ? (
                  <>
                    <WholeTxt less={CARD} muted role="secondary">
                      {r.sameAs
                        ? fromGas
                          ? `Same case ID as line ${r.sameAs}.`
                          : `Same as line ${r.sameAs} in the columns Gas reads.`
                        : likeCase("Looks like a case", r.logged?.is) || GONE}
                    </WholeTxt>
                    {other ? <WholeTxt less={CARD} muted role="secondary">{likeCase("It could also be a case", other)}</WholeTxt> : null}
                    {open ? null : (
                      <CardCheck
                        label="Another patient: add it"
                        spoken={`Another patient: add it. Line ${r.line}, ${title}`}
                        checked={anyway.includes(r)}
                        onPress={() => addAnyway(r)}
                      />
                    )}
                  </>
                ) : null}
                {here === "left" ? <WholeTxt less={CARD} muted role="secondary">{LEFT}</WholeTxt> : null}
                {lineNow && !alike ? <WholeTxt less={CARD} muted role="secondary">{lineNow}</WholeTxt> : null}
                {/* S-434: said, never decided here: two patients may well have the same operation on one day. */}
                {alike ? (
                  <>
                    <WholeTxt less={CARD} muted role="secondary">{lineNow ? lineNow : its?.line && alike !== CHANGED && alike !== GONE ? `${alike}. Line ${its.line} looks like it too.` : alike}</WholeTxt>
                    {open ? null : (
                      <CardCheck
                        label="Same case: leave it out"
                        spoken={`Same case: leave it out. Line ${r.line}, ${title}`}
                        checked={same.includes(r)}
                        onPress={() => leaveOut(r)}
                      />
                    )}
                  </>
                ) : null}
                {twin ? <WholeTxt less={CARD} muted role="secondary">{`Line ${twin.line} is left out as the same case too.`}</WholeTxt> : null}
                {stays.includes(r) ? (
                  <WholeTxt less={CARD} muted role="secondary">{`Stays as it is: ${why(r)}.`}</WholeTxt>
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
          {open ? <WholeTxt muted role="secondary">Answer the question about the dates to go on.</WholeTxt> : null}
          {asks && !open && !answer && adding.length + can.length ? (
            <WholeTxt muted role="secondary">{`Answer the question above to ${adding.length ? "add" : "mark"} them.`}</WholeTxt>
          ) : null}
          {asks && answer && can.length && !adding.length && !mark.length ? <WholeTxt muted role="secondary">Nothing to add or to mark.</WholeTxt> : null}
          {!open && (adding.length || mark.length) ? (
            <AsyncButton
              title={go}
              disabled={asks && !!adding.length && !answer}
              action={async () => {
                if (asked.length) {
                  // What was said of the other rows still holds, while the case it was said of is as it was. A row that a try before
                  // this one saved is in the log now: left ticked it would be added a second time.
                  const rows = readList(read.text, read.order, notYet(asked), read.earlier);
                  const again = (r: ImportRow) => rows[read.rows.indexOf(r)];
                  const another = anyway.filter((r) => !asked.includes(r) && !inLogNow.has(r.draft.caseId)).map(again).filter((r) => r.skip === "duplicate");
                  const next = similarCases(rows, cases, another);
                  setAnyway(another);
                  setSame(same.filter((r) => { const is = similar.get(r)?.is; return !!is && !since(is) && next.get(again(r))?.is === is; }).map(again));
                  return setTaps((n) => n + 1);
                }
                // S-654: either write can stop part way. Only keep line numbers for marks the store saved.
                const before = filingStore.snapshot().data;
                const clean = adding.map((r) => cleanPrivateFields(caseOf(r), staffNames(cases, r.draft)).case);
                let saved: { marked: string[]; said: string[] };
                try {
                  // The cases already here first: if one write fails, none is in Gas twice.
                  const marked = mark.length ? await sayListedOnAcgme(caseRecords, mark.map((r) => caseOfRow(r)!.is), new Date(), today) : [];
                  await filingStore.load();
                  const said = on.map((r) => r.draft.caseId);
                  await addRows(caseRecords, clean, maybeSent, said);
                  saved = { marked, said };
                } catch (error) {
                  const after = filingStore.snapshot().data;
                  const earlier = new Map(read.earlier);
                  const remember = (id: string, line: number) => {
                    if (!isByWord(before[id]) && isByWord(after[id])) earlier.set(id, line);
                  };
                  for (const r of mark) remember(caseOfRow(r)!.is, r.line);
                  for (const r of on) remember(r.draft.caseId, r.line);
                  const tried = [...(read.tried ?? []), ...clean.map((c) => c.caseId)];
                  setRead((current) => current === read ? { ...read, earlier, tried } : current);
                  throw error;
                }
                const { marked, said } = saved;
                feel("caseImported");
                setRead(null);
                const kept = new Map(read.earlier);
                for (const id of [...said, ...marked]) kept.delete(id);
                tell({ ids: clean.map((c) => c.caseId), said, earlier: kept, also: [markedNote(marked.length), answer === "No" ? "" : left].filter(Boolean).join(" ") });
                setTaps((n) => n + 1);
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
