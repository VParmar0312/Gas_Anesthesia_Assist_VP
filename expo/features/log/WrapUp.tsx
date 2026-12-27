/**
 * S-007 (06-FEATURES F09): the day wrap-up sheet. One card per open case, each with its open questions as chips; one
 * Log logs every case that then owes nothing. A case still owing a field is skipped and stays in the wrap-up (D-22).
 * Filing stays a separate tap on the ready list (D-13, D-49). S-244: each case also has "Not my case" (NotMine.tsx).
 * U3.6 (K-23a): a drawn sheet (CaseEditorSheet, inside a GuardedModal, so the lock covers it, B-14b), a section per open
 * day of the last seven, newest first. One footer: "Log 5 cases", or, while nothing is ready, a line naming what is left.
 * Fix pass: each day's cases are rows on one grouped surface (RowGroup), so the answer chips are the only bordered
 * controls; a case whose last question is answered folds to one row that a tap opens again (wrapUpReopenAfter).
 * Rebase fix pass (lead decisions, GAS2-S3-5): a case that owes nothing has a check and is logged only once checked, so
 * no case is logged unseen. Nothing is counted before the workspace and the case log have loaded (B-20b).
 * Fix pass 5 (lead review): only a case the Log can take has the check (wrapUpIncludable); a detail no chip gives is
 * typed on the case's own page (wrapUpFinishHref), after the wrap-up has closed.
 * S-178 to S-180: `answers` keeps of `given` what the cards still ask (wrapUpLive); the Log patches stored cases as
 * it finds them and leaves out a case changed since this render; every suggested value it files is marked (D-51).
 */
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { type Href, useRouter } from "expo-router";
import { Button, Check, Notice, Row, RowGroup, Skeleton, Txt } from "../../components/ui";
import { acgmeCaseStore, caseRecords, filingStore, maybeSent, useStore, workspaceStore } from "../../services/data";
import { editPages, saveToLog } from "../../services/workspaceLog";
import { feel } from "../../services/haptics";
import { useKnownNames } from "./useKnownNames";
import { useLocalDay } from "../../services/useServiceDay";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { useCountLine, withCount } from "./useCountLine";
import { useWrapOpen } from "./useWrapOpen";
import { IncludeValues, withValues } from "./IncludeValues";
import { NotMineButton, NotMineUndo, SharedCaseRule } from "./NotMine";
import { wrapUpHeld, wrapUpKeep, wrapUpWrite } from "./wrapUpWrite";
import { wrapUpChangedSaid } from "./wrapUpValues";
import {
  wrapUpFinishHref,
  wrapUpFolded,
  wrapUpFooter,
  wrapUpHeader,
  wrapUpIncludable,
  wrapUpLeft,
  wrapUpLive,
  wrapUpOpen,
  wrapUpOwing,
  wrapUpPlan,
  wrapUpReopenAfter,
  wrapUpSaid,
  wrapUpSections,
  wrapUpShownValues,
  wrapUpSuggestedHint,
  wrapUpSummary,
  wrapUpToggle,
  wrapUpTypes,
  type WrapAnswer,
  type WrapQuestion,
} from "./wrapUpModel";

export function WrapUp() {
  const router = useRouter();
  // U3.6, S-185, S-183: every /log?wrap= arrival opens the sheet, a repeated value too (useWrapOpen takes it away).
  const { wrap, openFor, setOpenFor } = useWrapOpen();
  const { data: workspace, loaded } = useStore(workspaceStore);
  const { data: log, loaded: logLoaded } = useStore(acgmeCaseStore);
  const names = useKnownNames(log);
  // The count, the empty line and the attending and site chips (known names from the case log) wait for both stores.
  const storesLoaded = loaded && logLoaded;
  const countLine = useCountLine();
  const today = useLocalDay();
  const open = openFor.wrap === wrap ? openFor.open : !!wrap, setOpen = (on: boolean) => setOpenFor({ open: on, wrap });
  const [given, setAnswers] = useState<Record<string, WrapAnswer[]>>({});
  // Finished cases the resident tapped open again; a single-choice answer folds the case back.
  const [reopened, setReopened] = useState<ReadonlySet<string>>(() => new Set());
  // Cases that owe nothing and that the resident checked: only these (and answered cases) are logged.
  const [included, setIncluded] = useState<ReadonlySet<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState(""), [toCheck, setToCheck] = useState(false); // S-872: cases to check on the ACGME list
  const [failed, setFailed] = useState("");
  // U3.6 review: a page opened from inside the sheet waits until the sheet is gone (no sheet over a sheet).
  const next = useRef<Href | null>(null);
  useEffect(() => {
    const href = next.current;
    if (open || !href) return;
    next.current = null;
    router.push(href);
  }, [open, router]);
  const list = storesLoaded ? workspace : [];
  const sections = wrapUpSections(list, today, names);
  const cards = sections.flatMap((s) => s.cards);
  const answers = wrapUpLive(cards, given);
  if (!cards.length && !said && !open) return null;
  // The one Log covers every case shown: every section is on the one list.
  const plan = wrapUpPlan(wrapUpOpen(list, today), answers, new Date(), included);
  const left = wrapUpLeft(cards, answers);
  const foot = wrapUpFooter(plan.log.length, left, plan.unchecked.length, wrapUpOwing(cards, answers));
  const empty = storesLoaded && cards.length === 0;
  const logAll = async () => {
    if (busy || !plan.log.length) return;
    setBusy(true);
    setFailed("");
    try {
      const now = new Date();
      // The answers go on first, so a case skipped here keeps them; each on the stored case, never a render snapshot
      // (S-180). saveToLog leaves out a case whose values differ from this render's (S-178).
      await filingStore.load(); // S-456: `maybeSent` reads it
      await editPages(caseRecords, (v) => wrapUpWrite(v, answers, now), maybeSent);
      const keep = wrapUpKeep(plan.cases);
      const result = await saveToLog(caseRecords, plan.log, now, "ready", keep, maybeSent);
      const held = wrapUpHeld(result.cases, plan.log, result.left, filingStore.snapshot().data);
      const changed = result.left.length;
      if (plan.log.length > changed) feel("caseSaved"); // Nothing logged (every case changed): no success haptic.
      setSaid(
        withCount(
          held ? wrapUpSaid(plan.log.length - changed, plan.skipped.length, held) + wrapUpChangedSaid(changed)
            : wrapUpSaid(plan.log.length - changed, plan.skipped.length) + wrapUpChangedSaid(changed),
          countLine(result.before, result.log)));
      setToCheck(held > 0);
      setAnswers({});
      setReopened(new Set());
      setIncluded(new Set());
      setOpen(false);
    } catch (e) {
      feel("saveFailed");
      setFailed(e instanceof Error ? e.message : "Could not log. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const chosen = (id: string, field: string) =>
    answers[id]?.find((a) => a.field === field)?.values ?? [];
  const reopen = (id: string, on: boolean) =>
    setReopened((all) => {
      const out = new Set(all);
      if (on) out.add(id);
      else out.delete(id);
      return out;
    });
  const choose = (id: string, q: WrapQuestion, option: string) => {
    feel("answerChosen");
    // A technique toggles and keeps the case open for the next one (fix pass: even a case it finishes); any other
    // answer folds it back.
    setReopened((all) => wrapUpReopenAfter(all, id, q));
    setAnswers((all) => {
      const mine = all[id] ?? [];
      const was = mine.find((a) => a.field === q.field)?.values ?? [];
      // Anesthesia type takes more than one technique: a chip toggles, with no Done.
      const values = q.multi
        ? was.includes(option)
          ? was.filter((v) => v !== option)
          : [...was, option]
        : [option];
      const rest = mine.filter((a) => a.field !== q.field);
      const nextAnswers = values.length ? [...rest, { field: q.field, values }] : rest;
      const out = { ...all, [id]: nextAnswers };
      if (!nextAnswers.length) delete out[id];
      return out;
    });
  };
  // U3.6: with cases, the footer is the sheet's one filled primary ("Log 5 cases"), or, with none ready, a plain line
  // naming what is left (no disabled button). Rebase fix pass: with nothing open, the bar's one filled primary is Log a
  // case (it closes the wrap-up first; the effect above opens the log sheet once this one is gone).
  const footer =
    failed || cards.length > 0 || empty ? (
      <>
        {failed ? (
          <Notice error appear>
            {failed}
          </Notice>
        ) : null}
        {cards.length > 0 && foot.note ? (
          <View accessibilityLiveRegion="polite" style={{ alignItems: "center" }}>
            <Txt muted role="body">
              {foot.note}
            </Txt>
          </View>
        ) : null}
        {cards.length > 0 && foot.log ? (
          <Button
            title={foot.log}
            disabled={busy}
            hint={
              plan.skipped.length
                ? `${plan.skipped.length} still ${plan.skipped.length === 1 ? "owes a field and stays" : "owe a field and stay"} in Wrap up.`
                : undefined
            }
            onPress={() => void logAll()}
          />
        ) : null}
        {empty ? (
          <Button
            title="Log a case"
            hint="Closes the wrap-up and opens a sheet to type or paste the case."
            onPress={() => {
              next.current = { pathname: "/capture", params: { mode: "log" } };
              setOpen(false);
            }}
          />
        ) : null}
      </>
    ) : undefined;
  // Fix pass 5: a detail no chip gives is typed on the case's own page, in its log sheet; the wrap-up closes first (the
  // effect above pushes once it is gone, no sheet over a sheet). Answers already tapped stay for when it is reopened.
  // The text button's own 16 pt inset lines its words up with the row's text.
  const casePage = (c: (typeof cards)[number]) => (
    <View style={{ alignItems: "flex-start" }}>
      <Button
        title="Open case page"
        subtle
        plain
        label={`Open ${c.title} to type a detail`}
        hint="Closes the wrap-up and opens this case's log sheet."
        onPress={() => {
          next.current = wrapUpFinishHref(c.id);
          setOpen(false);
        }}
      />
    </View>
  );
  const row = (c: (typeof cards)[number]) => {
    // A case that owes nothing: one check on its row; the Log takes it only once checked (never logged unseen). Fix
    // pass: the selection circle (Check round), and a hint that states the case's state; the footer alone says to check
    // it. Fix pass 5: only a case the Log can take (wrapUpIncludable); one that asks nothing yet is not ready (a problem
    // no question asks) names its case page instead.
    if (!c.questions.length && !wrapUpIncludable(c, plan.ready))
      return (
        <View key={c.id} style={{ gap: 4, paddingTop: 12 }}>
          <View style={{ gap: 2, paddingHorizontal: 16 }}>
            <Txt bold>{c.title}</Txt>
            <Txt muted role="secondary">
              Needs a detail typed in on its case page.
            </Txt>
          </View>
          {casePage(c)}
        </View>
      );
    if (wrapUpIncludable(c, plan.ready))
      return (
        <View key={c.id} style={{ paddingHorizontal: 16 }}>
          <Check
            flat
            round
            label={`Log ${c.title}. It owes nothing.`}
            labelNode={
              <View style={{ gap: 2 }}>
                <Txt>{c.title}</Txt>
                <Txt muted role="secondary">
                  {included.has(c.id) ? "Owes nothing. Logged when you tap Log." : "Owes nothing."}
                  {wrapUpSuggestedHint(c.values, included.has(c.id))}
                </Txt>
              </View>
            }
            checked={included.has(c.id)}
            onPress={() => {
              feel("answerChosen");
              setIncluded((all) => wrapUpToggle(all, c.id));
            }}
          />
          {/* S-179: what the Log would file, so no value is logged unseen; a suggested value says so (D-51). */}
          <IncludeValues values={c.values} />
        </View>
      );
    const summary = wrapUpSummary(c, answers[c.id]);
    const shown = wrapUpShownValues(plan.cases.find((x) => x.id === c.id));
    // Fix pass (native feel): an answered case's mark is a status, a plain checkmark in the row's muted ink (Row's
    // icon), never the circle or the accent of the include control above, so only that control reads as tappable.
    if (wrapUpFolded(c.id, plan.ready, reopened))
      return withValues(
        <Row
          key={c.id}
          title={summary}
          icon="tick"
          expanded={false}
          label={`${summary}. Ready to log.`}
          hint="Shows its questions again."
          onPress={() => reopen(c.id, true)}
        />,
        shown,
      );
    return (
      <View key={c.id} style={{ gap: 12, paddingBottom: 12 }}>
        {withValues(reopened.has(c.id) && plan.ready.includes(c.id) ? (
          <Row
            title={summary}
            icon="tick"
            expanded
            label={`${summary}. Ready to log.`}
            hint="Folds it to one row."
            onPress={() => reopen(c.id, false)}
          />
        ) : (
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <Txt bold>{c.title}</Txt>
          </View>
        ), shown)}
        {c.questions.map((q) => {
          const values = chosen(c.id, q.field);
          return (
            <View key={q.field} style={{ gap: 8, paddingHorizontal: 16 }}>
              {/* Fix pass (typography): the question in the label role, the text colour; only the help under it is grey. */}
              <Txt role="label">{q.question}</Txt>
              {!q.options.length ? (
                <Txt muted role="secondary">
                  Type it on the case page.
                </Txt>
              ) : null}
              {q.options.length > 0 && q.hint ? (
                <Txt muted role="secondary">
                  {q.hint}
                </Txt>
              ) : null}
              {q.options.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {q.options.map((o) => (
                    <Button
                      key={o}
                      title={o}
                      subtle
                      wrap
                      selected={values.includes(o)}
                      label={`${c.title}: ${q.question} ${o}`}
                      onPress={() => choose(c.id, q, o)}
                    />
                  ))}
                </View>
              ) : null}
              {q.options.length > 0 && q.allowOther ? (
                <Txt muted role="secondary">
                  Not listed? Type it on the case page.
                </Txt>
              ) : null}
            </View>
          );
        })}
        {wrapUpTypes(c, plan.ready) ? casePage(c) : null}
      </View>
    );
  };
  const card = (c: (typeof cards)[number]) => (
    <View key={c.id}>
      {row(c)}
      {/* S-244: after Undo a case waits for its check again, so it is never logged unseen. */}
      <NotMineButton id={c.id} name={c.title} disabled={busy} onDone={() => setIncluded((all) => new Set([...all].filter((id) => id !== c.id)))} />
    </View>
  );
  const undo = <NotMineUndo />; // S-244: in view at every text size, unlike the footer
  const sheet = open ? (
    <CaseEditorSheet
      title="Wrap up"
      closeLabel="Close"
      nativeSheet={false}
      busy={busy}
      dirty={Object.keys(answers).length > 0 || included.size > 0}
      toast={undo}
      onCancel={() => {
        setAnswers({});
        setReopened(new Set());
        setIncluded(new Set());
        setOpen(false);
      }}
      actions={footer}
    >
      {cards.length ? (
        sections.map((s) => (
          <View key={s.day} style={{ gap: 8 }}>
            <View accessibilityRole="header">
              <Txt bold>{wrapUpHeader(s)}</Txt>
            </View>
            <RowGroup>{s.cards.map(card)}</RowGroup>
          </View>
        ))
      ) : storesLoaded ? (
        <Txt muted role="body">
          Nothing to wrap up. Cases you did and have not logged show here.
        </Txt>
      ) : (
        <Skeleton widths={["90%", "60%"]} label="Loading cases to wrap up" />
      )}
      {cards.length ? <SharedCaseRule /> : null}
    </CaseEditorSheet>
  ) : null;
  return (
    <View style={{ gap: 8 }}>
      {said ? <Notice appear caution={toCheck}>{said}</Notice> : null}
      {storesLoaded && cards.length > 0 && (
        <RowGroup>
          <Row
            title="Wrap up"
            icon="check"
            value={`${cards.length}`}
            numeral
            label={`Wrap up: ${cards.length} open ${cards.length === 1 ? "case" : "cases"}`}
            hint="Every case from the last seven days you have not logged, by day, with its open questions."
            onPress={() => {
              setSaid("");
              setFailed("");
              setOpen(true);
            }}
          />
        </RowGroup>
      )}
      {sheet}
    </View>
  );
}
