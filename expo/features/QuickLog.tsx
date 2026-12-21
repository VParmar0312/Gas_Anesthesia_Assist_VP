import { useFilingReviews } from "./filing/useFilingReviews";
/**
 * D-05 two-tap case entry (with D-06 "counts toward", D-07 starter templates, D-08 same as last case).
 * Tap 1: "Same as last case" or a template builds a draft. Tap 2: "Save case" on the confirm card.
 * Everything the ACGME form needs is visible on the card; details open only if something must change.
 */
import React, { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { canFileNow } from "../content/acgme/batch";
import { useFocusEffect, useRouter, useLocalSearchParams } from "expo-router";
import {
  Accordion,
  Button,
  Check,
  Choice,
  Field,
  Notice,
  Row,
  RowGroup,
  Txt,
} from "../components/ui";
import { CaseEditorSheet } from "./CaseEditorSheet";
import { Panel } from "../components/ui/clinical";
import {
  acgmeCaseStore,
  caseStore,
  filingStore,
  rotationStore,
  targetStore,
  templateStore,
  useStore,
  homeSite,
  homeAttending,
  homeResidency,
  calendarSite,
  scheduleStore,
} from "../services/data";
import { countMoves, moveLine } from "./log/logView";
import { countsTowardProgress } from "../content/cases";
import { TALLY_CAP, tallyRepeat, withoutBatch } from "./log/tally";
import { finishRow, finishWith, isToFinish } from "./log/toFinish";
import type { LogField } from "../content/logQuestions";
import { feel } from "../services/haptics";
import {
  rotationOn,
  templatesForService,
  usualCase,
} from "../content/rotations";
import { OlderLog } from "./log/OlderLog";
import {
  AcgmeCase,
  ageBands,
  AgeBand,
  caseTags,
  complications,
  minimumsCountedBy,
  procedureCategories,
  ProcedureCategory,
} from "../content/acgme/caseModel";
import TechniqueChips from "./TechniqueChips";
import CalendarAttending from "./CalendarAttending";
import {
  canSave,
  confirmDraft,
  defaultsFrom,
  draftFromCase,
  repeatSource,
  requiredStatus,
  draftFromTemplate,
  templateById,
  mostRecent,
  starterTemplates,
  templateFromCase,
  type Template,
  asUnfinished,
  cleanPrivateFields,
  staffNames,
  knownValues,
} from "../content/acgme/quickLog";
import { describeFindings } from "../utils/deidentify";
import { rules } from "../content/acgme/rules";

import { localDate } from "../content/serviceDay";
import { dayService } from "../content/scheduleFeeds";
import { useLocalDay } from "../services/useServiceDay";
export { localDate };

const NO_CATEGORY = "No listed category";

export function summary(c: AcgmeCase): string {
  if (c.kind === "pain") return `${c.pain} · ${c.ageBand}`;
  return [
    c.category,
    c.anesthesia.join(" + "),
    c.ageBand,
    `ASA ${c.asa}${c.emergency ? "E" : ""}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** S-007: the one-line count by the Save button: the minimums this case counts toward, or that it counts toward none. */
export function countsLine(c: AcgmeCase): string {
  return countsToward(c).join(" · ") || "no ACGME minimum (still logged)";
}

export function countsToward(c: AcgmeCase): string[] {
  const ids = minimumsCountedBy(c);
  return rules.minimums.filter((m) => ids.includes(m.id)).map((m) => m.label);
}

/** `acgme` false (a student, B-18a): the card does not show which ACGME minimums a case counts toward. */
export default function QuickLog({ acgme = true }: { acgme?: boolean }) {
  const { data: cases, loaded, error } = useStore(acgmeCaseStore);
  const [draft, setDraft] = useState<AcgmeCase | null>(null);
  // Decide where the two fields live once per draft. Moving a focused input
  // under Change details after its first character drops the rest of the name.
  const writing = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [teamOnCard, setTeamOnCard] = useState(false);
  const begin = useCallback((next: AcgmeCase) => {
    setDirty(false);
    setTeamOnCard(!next.site.trim() || !next.attending.trim());
    setDraft(next);
  }, []);
  const [editing, setEditing] = useState<AcgmeCase | null>(null);
  const [saved, setSaved] = useState<AcgmeCase | null>(null);
  // S-007 F16: a Repeat last × N batch. It belongs to the receipt only while `saved` is its last case, so any other
  // save or a cleared receipt leaves a one-case receipt without extra bookkeeping.
  const [batch, setBatch] = useState<AcgmeCase[]>([]);
  const [tally, setTally] = useState(1);
  const [copiesOpen, setCopiesOpen] = useState(false);
  const router = useRouter();
  const reviews = useFilingReviews();
  const filing = useStore(filingStore);
  // A local save still deserves a receipt when filing storage is unavailable.
  const currentReceipt = saved && cases.includes(saved);
  const savedAll =
    saved && batch.length > 1 && batch[batch.length - 1] === saved
      ? batch
      : saved
        ? [saved]
        : [];
  const savedLabel =
    savedAll.length > 1 ? `${savedAll.length} cases` : (saved?.caseId ?? "");
  const actionable =
    currentReceipt &&
    savedAll.length === 1 &&
    filing.loaded &&
    !filing.error &&
    canFileNow(saved, filing.data, reviews);
  const [failure, setFailure] = useState("");
  const today = useLocalDay();
  const last = mostRecent(cases);
  // D-10, D-11: today's rotation puts its templates first and, after 3 cases, offers the usual case.
  const rotation = rotationOn(useStore(rotationStore).data, today);
  const usual = rotation ? usualCase(cases, rotation) : undefined;
  // K-35: with no rotation covering today, the connected calendar's service for the day orders the templates.
  const schedule = useStore(scheduleStore);
  const service = rotation?.service ?? dayService(schedule.data.shifts, today);
  const first = service ? templatesForService[service] : [];
  const orderedTemplates = [
    ...starterTemplates.filter((t) => first.includes(t.id)),
    ...starterTemplates.filter((t) => !first.includes(t.id)),
  ];
  // W-09: Today's "Repeat last" opens this screen with the last case copied (D-08), still one tap from saved.
  const { repeat, template } = useLocalSearchParams<{
    repeat?: string;
    template?: string;
  }>();
  const own = useStore(templateStore);
  // The tab survives a switch to Today. Consume one incoming action, not
  // one action per template over the lifetime of this mounted screen.
  const consuming = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!repeat && !template) {
        consuming.current = false;
        return;
      }
      if (!loaded || (template && !own.loaded) || consuming.current) return;
      consuming.current = true;
      router.setParams({ repeat: undefined, template: undefined });
      // A crisis round trip or a second shortcut must never replace edits.
      if (draft || writing.current || error) return;
      const t = templateById(own.data, template);
      const source = repeatSource(repeat, cases);
      const date = localDate();
      const next = t
        ? draftFromTemplate(t, defaultsFrom(cases, date, homeSite(), calendarSite(cases, date), homeAttending(), homeResidency()))
        : source
          ? draftFromCase(source, date)
          : null;
      if (next) {
        setEditing(null);
        setSaved(null);
        begin(next);
      }
    }, [
      begin,
      cases,
      draft,
      error,
      loaded,
      own.data,
      own.loaded,
      repeat,
      router,
      template,
    ]),
  );
  const set = (patch: Partial<AcgmeCase>) => {
    if (writing.current) return;
    setDirty(true);
    setDraft((d) => (d ? ({ ...d, ...patch } as AcgmeCase) : d));
  };

  const older = useStore(caseStore);
  const targets = useStore(targetStore).data;
  const [note, setNote] = useState("");
  const saveTemplate = async (c: AcgmeCase) => {
    const t = templateFromCase(c);
    await templateStore.update((v) =>
      v.some((x) => x.id === t.id) ? v : [...v, t],
    );
    feel("templateSaved");
    setNote(`Template saved: ${t.title}`);
  };
  const toConfirm = cases.filter((c) => (c.reconcile ?? []).length > 0);
  // S-007: names the resident has used, for one-tap answers on a To finish row (never a guess, D-22).
  const finishContext = {
    attendings: knownValues(cases, "attending"),
    sites: knownValues(cases, "site"),
  };
  // S-007: one tap on a chip completes a case that owed one field, where it stands. The case already counted while
  // it was unfinished, so the note says it is complete rather than showing a count that did not move.
  const finishInPlace = (c: AcgmeCase, field: LogField, value: string) =>
    void write(async () => {
      const done = finishWith(c, field, value, new Date());
      if (!done) return;
      await acgmeCaseStore.update((v) =>
        v.map((x) => (x.caseId === c.caseId ? done : x)),
      );
      feel("caseSaved");
      setSaved(null);
      setNote(`Finished ${c.caseId}: ${value}. Ready to file.`);
    });
  // A second press can arrive before React paints the disabled button.
  const [busy, setBusy] = useState(false);
  const write = async (action: () => Promise<void>) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setFailure("");
    setNote("");
    try {
      await action();
    } catch (e) {
      feel("saveFailed");
      setFailure(e instanceof Error ? e.message : "Could not save. Try again.");
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  const save = async (later = false) => {
    if (!draft || (later ? editing || canSave(draft) : !canSave(draft))) return;
    // D-12: identifiers in the private label or note are replaced before anything is stored.
    const draftIn = draft;
    const cleaned = cleanPrivateFields(
      draftIn,
      staffNames(cases, draftIn),
    ).case;
    if (later) {
      await acgmeCaseStore.update((v) => [...v, asUnfinished(cleaned)]);
      feel("draftSaved");
      setDraft(null);
      setNote("Saved to finish later (under To confirm)");
      return;
    }
    if (editing) {
      // Saving a migrated case from the confirm card is the resident's confirmation: its flags clear (D-03).
      await acgmeCaseStore.update((v) => confirmDraft(v, editing, cleaned));
      feel("caseSaved");
      setEditing(null);
      setSaved(null);
      setDraft(null);
      setFailure("");
      return;
    }
    await acgmeCaseStore.update((v) => [...v, cleaned]);
    feel("caseSaved");
    setSaved(cleaned);
    setDraft(null);
    setFailure("");
  };
  // S-006: Today's template shortcuts moved here (packet 006). Press and hold a template to log it at once, as Repeat
  // last does (W-09): only a complete draft is saved; an incomplete one opens the confirm card, as a tap does.
  const holdTemplate = (t: Template) =>
    void write(async () => {
      if (draft) return;
      const next = draftFromTemplate(t, defaultsFrom(cases, localDate(), homeSite(), calendarSite(cases, localDate()), homeAttending(), homeResidency()));
      setSaved(null);
      if (!canSave(next)) {
        begin(next);
        return;
      }
      const cleaned = cleanPrivateFields(next, staffNames(cases, next)).case;
      await acgmeCaseStore.update((v) => [...v, cleaned]);
      feel("caseSaved");
      setSaved(cleaned);
    });
  // S-007 F16: × N logs N copies of the last case at once; an incomplete copy opens the confirm card instead.
  const logTally = () =>
    void write(async () => {
      if (draft) return;
      const out = tallyRepeat(cases, tally, localDate());
      setSaved(null);
      if (!out) {
        if (last) begin(draftFromCase(last, localDate()));
        return;
      }
      await acgmeCaseStore.update((v) => [...v, ...out]);
      feel("caseSaved");
      setBatch(out);
      setSaved(out[out.length - 1]);
      setTally(1);
    });
  const undo = async () => {
    if (!saved) return;
    const undone = savedAll;
    try {
      await acgmeCaseStore.update((v) => withoutBatch(v, undone));
      feel("caseUndone");
      setSaved(null);
    } catch (e) {
      // Y-07a: an undo that could not be saved says so; the case stays logged.
      feel("saveFailed");
      setFailure((e as Error).message);
    }
  };

  return (
    <Panel
      title="Log a case in two taps"
      tone="slate"
      icon="check"
    >
      {!draft && (error || failure) && (
        <Notice error appear>
          {error || failure}
        </Notice>
      )}
      {saved && currentReceipt && !draft && (
        <View style={{ gap: 8 }}>
          <Notice appear>{`Saved ${savedLabel} · ${summary(saved)}`}</Notice>
          {(() => {
            // F02 (S-007): the counts this save moved. They are Gas's own log until ACGME reads them back (D-13).
            // B-18a (stranger review, run 144): a student's card names no ACGME minimum, as the prop's comment says.
            const moves = acgme
              ? countMoves(older.data, cases, savedAll, targets)
              : [];
            // D-88: a case still owing a site or an attending does not count yet; say so rather than show nothing.
            const waiting = savedAll.filter((c) => !countsTowardProgress(c));
            if (moves.length > 0)
              return (
                <Txt>{`In your Gas log: ${moves.map(moveLine).join(" · ")}`}</Txt>
              );
            return acgme && waiting.length > 0 ? (
              <Txt muted>
                {waiting.length === 1
                  ? "Counts toward Progress once it is finished."
                  : `${waiting.length} count toward Progress once they are finished.`}
              </Txt>
            ) : null;
          })()}
          {acgme && actionable && (
            <Button
              title="File now on ACGME"
              hint="Opens this case for review before you submit."
              onPress={() => router.push(`/file/${saved.caseId}`)}
            />
          )}
          {(actionable || (savedAll.length > 1 && currentReceipt)) && (
            <Button
              disabled={busy}
              title={
                savedAll.length > 1 ? `Undo all ${savedAll.length}` : "Undo"
              }
              subtle
              onPress={() => void undo()}
            />
          )}
          <Button
            title="Save as template"
            subtle
            disabled={busy}
            onPress={() => void write(() => saveTemplate(saved))}
          />
        </View>
      )}
      {!draft && <OlderLog place="banner" onFailure={setFailure} />}
      {!draft && toConfirm.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt bold>{`To confirm (${toConfirm.length})`}</Txt>
          {toConfirm.slice(0, 10).map((c) => {
            const row = isToFinish(c) ? finishRow(c, finishContext) : null;
            return (
              <View key={c.caseId} style={{ gap: 8 }}>
                <Button
                  title={`Confirm ${c.caseId} · ${c.procedure ? `${c.procedure} · ` : ""}${summary(c)}`}
                  subtle
                  onPress={() => {
                    setSaved(null);
                    setEditing(c);
                    begin(c);
                  }}
                />
                {row?.field && (
                  <>
                    <Txt muted size={13}>
                      {row.question}
                    </Txt>
                    <View
                      style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                    >
                      {row.options.map((o) => (
                        <Button
                          key={o}
                          title={o}
                          subtle
                          disabled={busy}
                          label={`${row.question} ${o}. Completes ${c.caseId}.`}
                          onPress={() => finishInPlace(c, row.field!, o)}
                        />
                      ))}
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </View>
      )}
      {!draft && (
        <>
          {rotation && (
            <Txt
              muted
              size={13}
            >{`On ${rotation.name} (${rotation.service})`}</Txt>
          )}
          {usual && (
            <Button
              title={`Usual for ${rotation?.name} · ${summary(usual)}`}
              disabled={!loaded}
              onPress={() => {
                setSaved(null);
                begin(draftFromCase(usual, localDate()));
              }}
            />
          )}
          {last && (
            // U1.6b (rule 2): the last case and its copy count are two rows of one surface with a hairline between,
            // not two boxes inside the panel. The rows run to the panel's edges, so their text lines up with the rest.
            <View style={{ marginHorizontal: -16 }}>
              <RowGroup>
                <Row
                  title={
                    tally > 1
                      ? `Log ${tally} like last case · ${summary(last)}`
                      : `Same as last case · ${summary(last)}`
                  }
                  hint={
                    tally > 1
                      ? `Logs ${tally} copies of the last case now; Undo removes all of them.`
                      : undefined
                  }
                  disabled={!loaded || busy}
                  onPress={() => {
                    if (tally > 1) return logTally();
                    setSaved(null);
                    begin(draftFromCase(last, localDate()));
                  }}
                />
                {/* A value cell: the count and a chevron; a tap opens the choice of 1 to TALLY_CAP in place. */}
                <Row
                  title="Copies of the last case"
                  value={`× ${tally}`}
                  expanded={copiesOpen}
                  label={`Copies of the last case: ${tally}`}
                  hint={copiesOpen ? "Closes the choice." : `Opens a choice of 1 to ${TALLY_CAP} copies.`}
                  onPress={() => setCopiesOpen((open) => !open)}
                />
                {copiesOpen ? (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 8,
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                    }}
                  >
                    {Array.from({ length: TALLY_CAP }, (_, i) => i + 1).map((n) => (
                      <Button
                        key={n}
                        title={`${n}`}
                        label={`${n} ${n === 1 ? "copy" : "copies"}`}
                        subtle
                        selected={n === tally}
                        onPress={() => {
                          setTally(n);
                          setCopiesOpen(false);
                        }}
                      />
                    ))}
                  </View>
                ) : null}
              </RowGroup>
            </View>
          )}
          {note ? <Txt muted>{note}</Txt> : null}
          {own.data.length > 0 && (
            <>
              <Txt muted size={13}>
                Your templates
              </Txt>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {own.data.map((t) => (
                  <Button
                    key={t.id}
                    title={t.title}
                    subtle
                    disabled={!loaded}
                    hint="Tap to check the case before saving; press and hold to log it now."
                    onLongPress={() => holdTemplate(t)}
                    onPress={() => {
                      setSaved(null);
                      setNote("");
                      begin(
                        draftFromTemplate(t, defaultsFrom(cases, localDate(), homeSite(), calendarSite(cases, localDate()), homeAttending(), homeResidency())),
                      );
                    }}
                  />
                ))}
              </View>
              <Accordion title="Manage your templates" tone="slate">
                {own.data.map((t) => (
                  <Button
                    key={t.id}
                    title={`Remove ${t.title}`}
                    subtle
                    onPress={() =>
                      void templateStore.update((v) =>
                        v.filter((x) => x.id !== t.id),
                      )
                    }
                  />
                ))}
              </Accordion>
            </>
          )}
          <Txt muted size={13}>
            Templates
          </Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {orderedTemplates.map((t) => (
              <Button
                key={t.id}
                title={t.title}
                subtle
                disabled={!loaded}
                hint="Tap to check the case before saving; press and hold to log it now."
                onLongPress={() => holdTemplate(t)}
                onPress={() => {
                  setSaved(null);
                  begin(draftFromTemplate(t, defaultsFrom(cases, localDate(), homeSite(), calendarSite(cases, localDate()), homeAttending(), homeResidency())));
                }}
              />
            ))}
          </View>
        </>
      )}
      {draft && (
        <CaseEditorSheet
          key={draft.caseId}
          title={editing ? "Review saved case" : "Confirm case"}
          busy={busy}
          dirty={dirty}
          onCancel={() => {
            if (writing.current) return;
            setDraft(null);
            setEditing(null);
            setFailure("");
          }}
          actions={
            <>
              {(error || failure) && (
                <Notice error appear>
                  {error || failure}
                </Notice>
              )}
              <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
                {/* S-007 (04 §5.6): the count line sits by the button, so what the case counts toward is never scrolled away. */}
                {acgme && (
                  <>
                    <Txt bold>Counts toward: {countsLine(draft)}</Txt>
                  </>
                )}
                {(!acgme || !canSave(draft)) && (
                  <Txt muted size={13}>
                    {requiredStatus(draft)}
                  </Txt>
                )}
              </View>
              {!editing && !canSave(draft) ? (
                <Button
                  title="Save and finish later"
                  subtle
                  disabled={busy}
                  onPress={() => void write(() => save(true))}
                />
              ) : (
                <Button
                  title="Save case"
                  disabled={busy || !canSave(draft)}
                  onPress={() => void write(() => save())}
                />
              )}
            </>
          }
        >
          <Txt
            muted
            size={13}
          >{`${draft.caseId} · ${draft.date} · year ${draft.yearInProgram}`}</Txt>
          <Txt bold>{summary(draft)}</Txt>
          {!teamOnCard && (
            <Txt>{`${draft.site || "Site not set"} · ${draft.attending || "Attending not set"}`}</Txt>
          )}
          {/* K-35, D-79: an attending the calendar names for the case's day, only one already logged and in the logged
              spelling; a suggestion to tap, never filled in. */}
          <CalendarAttending
            cases={cases}
            date={draft.date}
            current={draft.attending}
            choose={(a) => set({ attending: a })}
          />
          {(draft.reconcile ?? []).length > 0 && (
            <Notice caution>{`From your older log. Please check: ${(draft.reconcile ?? []).join("; ")}. Saving confirms these.`}</Notice>
          )}
          {draft.procedure ? (
            <Txt muted>{`Private label: ${draft.procedure}`}</Txt>
          ) : null}
          {(() => {
            const check = cleanPrivateFields(draft, staffNames(cases, draft));
            return check.findings.length ? (
              <Notice caution>{`Possible patient identifiers in the private label or note (${describeFindings(check.findings)}). Saving replaces them: ${[check.case.procedure, check.case.note].filter(Boolean).join(" · ")}`}</Notice>
            ) : null;
          })()}
          {/* First use: the owed site and attending come first; once known they live under Change details. */}
          {teamOnCard && (
            <>
              {knownValues(cases, "site").length > 0 && (
                <Choice
                  label="Site"
                  options={knownValues(cases, "site")}
                  value={draft.site}
                  onChange={(v) => set({ site: v })}
                />
              )}
              {knownValues(cases, "attending").length > 0 && (
                <Choice
                  label="Attending"
                  options={knownValues(cases, "attending")}
                  value={draft.attending}
                  onChange={(v) => set({ attending: v })}
                />
              )}
              <Field
                label={acgme ? "Site (as on your ACGME list)" : "Site"}
                value={draft.site}
                onChange={(v) => set({ site: v })}
              />
              <Field
                label={
                  acgme ? "Attending (as on your ACGME list)" : "Attending"
                }
                value={draft.attending}
                onChange={(v) => set({ attending: v })}
              />
            </>
          )}
          {/* W-09, S-007 (04 §5.6): ASA, age and type first, as chips; the rest stay under Change details. */}
          {draft.kind === "procedure" && (
            <>
              <Choice
                label="ASA"
                options={["1", "2", "3", "4", "5", "6"]}
                value={String(draft.asa)}
                onChange={(v) =>
                  set({ asa: Number(v) as 1 | 2 | 3 | 4 | 5 | 6 })
                }
              />
              <Check
                label="Emergency (E)"
                checked={draft.emergency}
                onPress={() => set({ emergency: !draft.emergency })}
              />
            </>
          )}
          <Choice
            label="Patient age"
            options={ageBands}
            value={draft.ageBand}
            onChange={(v) => set({ ageBand: v as AgeBand })}
          />
          {draft.kind === "procedure" && (
            <>
              <Txt bold>Anesthesia</Txt>
              <TechniqueChips
                value={draft.anesthesia}
                onChange={(anesthesia) => set({ anesthesia })}
              />
            </>
          )}
          <Accordion title="Change details" tone="slate">
            <Field
              label="Case date (YYYY-MM-DD)"
              value={draft.date}
              onChange={(v) => set({ date: v })}
            />
            <Choice
              label="Year in program"
              options={["1", "2", "3", "4"]}
              value={String(draft.yearInProgram)}
              onChange={(v) =>
                set({ yearInProgram: Number(v) as 1 | 2 | 3 | 4 })
              }
            />
            <Field
              label="Private label (never sent; no patient identifiers)"
              value={draft.procedure ?? ""}
              onChange={(v) => set({ procedure: v.slice(0, 120) })}
            />
            <Field
              label="Private note (never sent; no patient identifiers)"
              value={draft.note ?? ""}
              onChange={(v) => set({ note: v.slice(0, 1000) })}
              multiline
            />
            <Txt bold>Private tags (never sent)</Txt>
            {caseTags.map((tag) => (
              <Check
                key={tag}
                label={tag}
                checked={(draft.tags ?? []).includes(tag)}
                onPress={() => {
                  const cur = draft.tags ?? [];
                  set({
                    tags: cur.includes(tag)
                      ? cur.filter((x) => x !== tag)
                      : [...cur, tag],
                  });
                }}
              />
            ))}
            <Txt bold>Complications (private, never sent)</Txt>
            {complications.map((c) => (
              <Check
                key={c}
                label={c}
                checked={(draft.complications ?? []).includes(c)}
                onPress={() => {
                  const cur = draft.complications ?? [];
                  set({
                    complications: cur.includes(c)
                      ? cur.filter((x) => x !== c)
                      : [...cur, c],
                  });
                }}
              />
            ))}
            {!teamOnCard && (
              <>
                {knownValues(cases, "site").length > 0 && (
                  <Choice
                    label="Recent sites"
                    options={knownValues(cases, "site")}
                    value={draft.site}
                    onChange={(v) => set({ site: v })}
                  />
                )}
                <Field
                  label="Site"
                  value={draft.site}
                  onChange={(v) => set({ site: v })}
                />
                {knownValues(cases, "attending").length > 0 && (
                  <Choice
                    label="Recent attendings"
                    options={knownValues(cases, "attending")}
                    value={draft.attending}
                    onChange={(v) => set({ attending: v })}
                  />
                )}
                <Field
                  label="Attending"
                  value={draft.attending}
                  onChange={(v) => set({ attending: v })}
                />
              </>
            )}
            {draft.kind === "procedure" && (
              <>
                <Choice
                  label="Procedure category"
                  options={[NO_CATEGORY, ...procedureCategories]}
                  value={draft.category ?? NO_CATEGORY}
                  onChange={(v) =>
                    set({
                      category:
                        v === NO_CATEGORY
                          ? undefined
                          : (v as ProcedureCategory),
                    })
                  }
                />
                <Choice
                  label="Life-threatening pathology"
                  options={["None", "Trauma", "Non-trauma"]}
                  value={draft.lifeThreatening}
                  onChange={(v) =>
                    set({
                      lifeThreatening: v as "None" | "Trauma" | "Non-trauma",
                    })
                  }
                />
                <Choice
                  label="Difficult airway"
                  options={["None", "Anticipated", "Unanticipated"]}
                  value={draft.difficultAirway}
                  onChange={(v) =>
                    set({
                      difficultAirway: v as
                        "None" | "Anticipated" | "Unanticipated",
                    })
                  }
                />
              </>
            )}
          </Accordion>
        </CaseEditorSheet>
      )}
    </Panel>
  );
}
