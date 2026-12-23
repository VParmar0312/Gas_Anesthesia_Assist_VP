/**
 * S-007 (06-FEATURES F09): the day wrap-up sheet. One card per open case, each with its open questions as chips; one
 * Log logs every case that then owes nothing. A case still owing a field is skipped and stays in the wrap-up (D-22).
 * Filing stays a separate tap on the ready list (D-13, D-49).
 * U3.6 (K-23a): a drawn sheet (CaseEditorSheet, inside a GuardedModal, so the lock covers it, B-14b) with every open
 * day in one scrolling list, a section per day ("Yesterday · 2"), newest first; a day with no open case has no section,
 * and a case dated after today is left out (planned work lives on Plan and OR). One footer: "Log 5 cases", or, while
 * nothing is ready, a plain line naming what is left.
 * Fix pass: each day's cases are rows on one grouped surface (RowGroup: a fill, no border, hairlines between), so the
 * answer chips are the only bordered controls; a case whose last question is answered folds to one row ("Cesarean ·
 * General", a check) that a tap opens again, so the questions still open stand out.
 * Fix pass 3: a technique tap keeps its case open for the next technique (wrapUpReopenAfter), with the question's hint
 * ("Choose every major technique used.") under it; a fixed-list field offers every accepted value (no truncated list
 * with no "Other"), and a typed field's known names end with where to finish a name not listed.
 * Rebase fix pass (lead decisions, GAS2-S3-5): the list is the last seven days; a case that owes nothing has a check
 * and is logged only once checked (an answered case is included by its answers), so no case is logged unseen. The
 * entry is one row on a grouped surface ("Wrap up", the count, a chevron), drawn, like the empty line and the attending
 * chips, only once the workspace and the case log have loaded (no false zero, B-20b). The empty sheet's one filled
 * primary is Log a case, in the bar.
 * Fix pass 5 (lead review): only a case the Log can take has the include check (wrapUpIncludable); a detail no chip
 * gives is typed on the case's own page, which "Open case page" opens with its log sheet (wrapUpFinishHref), after the
 * wrap-up has closed. The Log tab's finish list holds logged cases only, never these, so no line sends a case there.
 * S-178 to S-180: `answers` keeps of `given` what the cards still ask (wrapUpLive); the Log patches stored cases as
 * it finds them (wrapUpWrite) and leaves out a case changed since this render (wrapUpKeep); every suggested value the
 * Log files is on screen, marked (D-51, withValues).
 */
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { type Href, useRouter } from "expo-router";
import { Button, Check, Notice, Row, RowGroup, Skeleton, Txt } from "../../components/ui";
import { acgmeCaseStore, filingStore, maybeSent, useStore, workspaceStore } from "../../services/data";
import { editPages, saveToLog } from "../../services/workspaceLog";
import { feel } from "../../services/haptics";
import { knownValues } from "../../content/acgme/quickLog";
import { useLocalDay } from "../../services/useServiceDay";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { useCountLine, withCount } from "./useCountLine";
import { useWrapOpen } from "./useWrapOpen";
import { IncludeValues, withValues } from "./IncludeValues";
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
  const [said, setSaid] = useState("");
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
  const sections = wrapUpSections(list, today, {
    attendings: knownValues(log, "attending"),
    sites: knownValues(log, "site"),
  });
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
      await editPages(workspaceStore, acgmeCaseStore, (v) => wrapUpWrite(v, answers, now), maybeSent);
      const keep = wrapUpKeep(plan.cases);
      const result = await saveToLog(workspaceStore, acgmeCaseStore, plan.log, now, "ready", keep, undefined, maybeSent);
      const held = wrapUpHeld(result.cases, plan.log, result.left, filingStore.snapshot().data);
      const changed = result.left.length;
      if (plan.log.length > changed) feel("caseSaved"); // Nothing logged (every case changed): no success haptic.
      setSaid(
        withCount(
          held ? wrapUpSaid(plan.log.length - changed, plan.skipped.length, held) + wrapUpChangedSaid(changed)
            : wrapUpSaid(plan.log.length - changed, plan.skipped.length) + wrapUpChangedSaid(changed),
          countLine(result.before, result.log)));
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
            <Txt muted size={15}>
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
  const card = (c: (typeof cards)[number]) => {
    // A case that owes nothing: one check on its row; the Log takes it only once checked (never logged unseen). Fix
    // pass: the selection circle (Check round), and a hint that states the case's state; the footer alone says to check
    // it. Fix pass 5: only a case the Log can take (wrapUpIncludable); one that asks nothing yet is not ready (a problem
    // no question asks) names its case page instead.
    if (!c.questions.length && !wrapUpIncludable(c, plan.ready))
      return (
        <View key={c.id} style={{ gap: 4, paddingTop: 12 }}>
          <View style={{ gap: 2, paddingHorizontal: 16 }}>
            <Txt bold>{c.title}</Txt>
            <Txt muted size={13}>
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
                <Txt muted size={13}>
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
                <Txt muted size={13}>
                  Type it on the case page.
                </Txt>
              ) : null}
              {q.options.length > 0 && q.hint ? (
                <Txt muted size={13}>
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
                      selected={values.includes(o)}
                      label={`${c.title}: ${q.question} ${o}`}
                      onPress={() => choose(c.id, q, o)}
                    />
                  ))}
                </View>
              ) : null}
              {q.options.length > 0 && q.allowOther ? (
                <Txt muted size={13}>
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
  const sheet = open ? (
    <CaseEditorSheet
      title="Wrap up"
      closeLabel="Close"
      nativeSheet={false}
      busy={busy}
      dirty={Object.keys(answers).length > 0 || included.size > 0}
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
        <Txt muted size={15}>
          Nothing to wrap up. Cases you did and have not logged show here.
        </Txt>
      ) : (
        <Skeleton widths={["90%", "60%"]} label="Loading cases to wrap up" />
      )}
    </CaseEditorSheet>
  ) : null;
  return (
    <View style={{ gap: 8 }}>
      {said ? <Notice appear>{said}</Notice> : null}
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
