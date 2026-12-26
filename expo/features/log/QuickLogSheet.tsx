/**
 * D-05 two-tap case entry, the confirm sheet (U3.5 split it out of features/QuickLog.tsx). S-007 (04 §5.6): ASA, age
 * and anesthesia type first as chips, the rest under Change details, and the count line by Save. The owner
 * (features/log/QuickLog.tsx) holds the draft and runs the save; this file draws the sheet.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { Accordion, Button, Check, Choice, Field, Notice, Txt } from "../../components/ui";
import { StatusRow } from "../../components/flow";
import { CaseEditorSheet } from "../CaseEditorSheet";
import {
  AcgmeCase,
  ageBands,
  AgeBand,
  FINISH,
  LIST_NOTE,
  caseTags,
  complications,
  procedureCategories,
  ProcedureCategory,
} from "../../content/acgme/caseModel";
import { WORD_FIELDS, wordChoices, wordFields, wordsOf } from "../../content/acgme/caseWords";
import TechniqueChips from "../TechniqueChips";
import CalendarAttending from "../CalendarAttending";
import {
  canSave,
  requiredStatus,
  cleanPrivateFields,
  staffNames,
} from "../../content/acgme/quickLog";
import { describeFindings } from "../../utils/deidentify";
import { yearFault } from "../../content/acgme/graduation";
import { homeResidency } from "../../services/data";
import { countsLine, summary } from "./caseLine";
import { useKnownNames } from "./useKnownNames";
import { NO_CATEGORY, recentDays } from "../../content/logQuestions";
import { dayTitleIn } from "../../utils/dayTitle";

/** S-376: not a "Finish: …" note, which says only what the status line by Save already says is blank. */
const older = (note: string) => !note.startsWith(FINISH);
/** S-575: a note of an imported list or a pasted plan says itself where the case came from. */
const from = (notes: string[]) => (notes.some((n) => LIST_NOTE.test(n) || n.startsWith("Planned from ")) ? "Please check." : "From your older log. Please check:");

export function QuickLogSheet({
  draft,
  cases,
  today,
  editing,
  acgme,
  busy,
  dirty,
  teamOnCard,
  wordsOpen,
  onAcgme,
  failure,
  set,
  onCancel,
  onSave,
}: {
  draft: AcgmeCase;
  cases: AcgmeCase[];
  /** The phone's local day, for the date chips (Today, Yesterday, then the day as Today's title writes it). */
  today: string;
  /** A saved case is being reviewed (the To finish list), not a new one. */
  editing: boolean;
  acgme: boolean;
  busy: boolean;
  dirty: boolean;
  /** First use: the owed site and attending sit on the card; once known they live under Change details. */
  teamOnCard: boolean;
  /** S-523: false for a case that is, or may be, on ACGME: its airway, line and monitor words stay. */
  wordsOpen: boolean;
  /** S-397: read on ACGME's list, so saving changes Gas's copy only. */
  onAcgme: boolean;
  failure: string;
  set: (patch: Partial<AcgmeCase>) => void;
  onCancel: () => void;
  /** `later` saves an incomplete draft to finish later (under To finish). */
  onSave: (later: boolean) => void;
}) {
  const days = recentDays(today);
  // S-523: a word taken off by a slip can still be ticked again.
  const [opened] = useState(draft);
  // S-239: said here, before Save, in the log sheet's words.
  const yearSays = yearFault(draft, homeResidency());
  const names = useKnownNames(cases);
  return (
    <CaseEditorSheet
      title={editing ? "Review saved case" : "Confirm case"}
      busy={busy}
      dirty={dirty}
      onCancel={onCancel}
      actions={
        <>
          {failure ? (
            <Notice error appear>
              {failure}
            </Notice>
          ) : null}
          <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
            {/* S-007 (04 §5.6): the count line sits by the button, so what the case counts toward is never scrolled away. */}
            {acgme && (
              <>
                <Txt bold>Counts toward: {countsLine(draft)}</Txt>
              </>
            )}
            {(!acgme || !canSave(draft)) && (
              <Txt muted role="secondary">
                {requiredStatus(draft)}
              </Txt>
            )}
          </View>
          {!editing && !canSave(draft) ? (
            <Button
              title="Save and finish later"
              subtle
              disabled={busy}
              onPress={() => onSave(true)}
            />
          ) : (
            <Button
              title="Save case"
              disabled={busy || !canSave(draft)}
              onPress={() => onSave(false)}
            />
          )}
        </>
      }
    >
      {onAcgme ? <Txt>{"Changes Gas's copy, not your ACGME entry"}</Txt> : null}
      <Txt
        muted
        role="secondary"
      >{`${draft.caseId} · ${dayTitleIn(draft.date, today)} · year ${draft.yearInProgram}`}</Txt>
      {yearSays ? <StatusRow title={yearSays} /> : null}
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
      {(draft.reconcile ?? []).some(older) && (
        <Notice caution>{`${from(draft.reconcile ?? [])} ${(draft.reconcile ?? []).filter(older).join("; ")}. Saving confirms these.`}</Notice>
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
          {names.sites.length > 0 && (
            <Choice
              label="Site"
              options={names.sites}
              value={draft.site}
              onChange={(v) => set({ site: v })}
            />
          )}
          {names.attendings.length > 0 && (
            <Choice
              label="Attending"
              options={names.attendings}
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
            value={draft.asa ? String(draft.asa) : ""}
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
      {/* U3.5 (S-007): the case date as chips, today first; any other day is typed under Change details. The draft's
          date was fixed when it was made (a sheet left open past midnight keeps it); a chip only sets it. */}
      <Choice
        label="Case date"
        options={days.map((d) => d.day)}
        display={(d) => days.find((x) => x.day === d)?.label ?? d}
        value={draft.date}
        onChange={(v) => set({ date: v })}
      />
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
            {names.sites.length > 0 && (
              <Choice
                label="Recent sites"
                options={names.sites}
                value={draft.site}
                onChange={(v) => set({ site: v })}
              />
            )}
            <Field
              label="Site"
              value={draft.site}
              onChange={(v) => set({ site: v })}
            />
            {names.attendings.length > 0 && (
              <Choice
                label="Recent attendings"
                options={names.attendings}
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
            {(wordsOpen ? wordFields : []).map((field) => (
              <React.Fragment key={field}>
                <Txt bold>{WORD_FIELDS[field]}</Txt>
                {wordChoices(field, [...wordsOf(opened, field), ...draft[field]]).map((w) => (
                  <Check
                    key={w}
                    label={w}
                    spoken={`${w}, ${WORD_FIELDS[field]}`}
                    checked={draft[field].includes(w)}
                    onPress={() =>
                      set({
                        [field]: draft[field].includes(w)
                          ? draft[field].filter((x) => x !== w)
                          : [...draft[field], w],
                      })
                    }
                  />
                ))}
              </React.Fragment>
            ))}
          </>
        )}
      </Accordion>
    </CaseEditorSheet>
  );
}
