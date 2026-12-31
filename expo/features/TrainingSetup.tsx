/**
 * B-18: the residency form (shared by the Log tab and onboarding) and Today's optional "About your training" card.
 * Rules: content/onboarding.ts.
 */
import React, { useState } from "react";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Card,
  Choice,
  Field,
  Notice,
  Txt,
} from "../components/ui";
import { preferencesStore, usePreference } from "../services/data";
import {
  homeName,
  residencyAnswer,
  roleLabel,
  validResidencyStart,
  withTrainingDepth,
} from "../content/onboarding";
import type { Residency } from "../content/acgme/pace";
import { useLocalDay } from "../services/useServiceDay";
import { Private } from "./AppLock";

const NO_DATES = { start: "", length: "3 years" };
/** The exact start: also asked for on the first-run sheet. */
export const START_LABEL = "Residency start (YYYY-MM-DD)";
export const START_WRONG = "Use a real date that has already passed, written as year-month-day, for example 2026-07-01.";
/**
 * `saved` (S-301): the residency on file, to change; without it the form starts empty. `draft`: the owner's own state for
 * what is typed, for an owner that takes this form away while Gas is locked.
 */
export function ResidencyForm({
  saved,
  onSaved,
  draft,
}: {
  saved?: Residency;
  onSaved?: () => void;
  draft?: [typeof NO_DATES, (d: typeof NO_DATES) => void];
}) {
  const today = useLocalDay();
  const [ownStart, setStart] = useState(saved?.start ?? "");
  const [ownLength, setLength] = useState(saved?.years === 4 ? "4 years" : "3 years");
  const { start, length } = draft?.[0] ?? { start: ownStart, length: ownLength };
  // S-514: guarded here, not around it, so typed dates stay in this component while Gas is locked.
  return (
    <Private fallback={null}>
      <Field
        label={START_LABEL}
        value={start}
        onChange={draft ? (v) => draft[1]({ start: v, length }) : setStart}
      />
      <Choice
        label="Program length"
        options={["3 years", "4 years"]}
        value={length}
        onChange={draft ? (v) => draft[1]({ start, length: v }) : setLength}
      />
      {start.trim() !== "" && !validResidencyStart(start) && (
        <Txt muted role="secondary">
          {START_WRONG}
        </Txt>
      )}
      {validResidencyStart(start) ? (
        <AsyncButton
          title="Save"
          action={async () => {
            // S-010: the case checklist depth follows the training year (unless one was picked by hand).
            await preferencesStore.update((v) =>
              withTrainingDepth(
                { ...v, ...residencyAnswer(start, length) },
                today,
              ),
            );
            onSaved?.();
          }}
        />
      ) : (
        <Button title="Save" disabled onPress={() => {}} />
      )}
    </Private>
  );
}

export function TrainingQuestion() {
  const router = useRouter();
  // U1.4 (S-074): the fields it shows, so a write to another preference does not re-render the card.
  const p = { role: usePreference("role"), homeSite: usePreference("homeSite") };
  const today = useLocalDay();
  const [site, setSite] = useState(p.homeSite ?? "");
  const [problem, setProblem] = useState("");
  const dates = useState(NO_DATES);
  // S-010 (W-12 rescoped): kept when the field is left or Return is pressed; the first log's site until a case has one.
  // S-169: through the first-run sheet's rules (homeName: trimmed, at most 80, refused with the reason when it looks
  // like patient information); a refused site is not stored, and the line under the field starts "Not saved." so the
  // text still in the field is not taken for kept.
  const saveSite = () => {
    const kept = homeName(site);
    if (kept.problem) return setProblem(kept.problem);
    setProblem("");
    void preferencesStore.update((v) => ({ ...v, homeSite: kept.value }));
  };
  const done = () =>
    void preferencesStore.update((v) => ({ ...v, trainingAsked: true }));
  // S-173 (B-14b): it shows the stored site, so it hides while locked; from inside (S-515), so a typed one stays.
  return (
    <Private fallback={null}>
    <Card tone="slate">
      <Txt role="cardTitle">
        About your training
      </Txt>
      <Txt muted role="body">
        Optional. It sets your pace on the Log tab and in the weekly review, and
        how much of each case checklist shows; the Log tab, Preferences and the
        case page change it later.
      </Txt>
      <Choice
        label="I am"
        options={["resident", "attending", "student"]}
        value={p.role}
        onChange={(role) =>
          void preferencesStore.update((v) =>
            withTrainingDepth({ ...v, role: role as typeof v.role }, today),
          )
        }
        display={roleLabel}
      />
      <Field
        label="Main site (optional)"
        value={site}
        onChange={setSite}
        onBlur={saveSite}
        onSubmit={saveSite}
      />
      {problem ? <Notice error>{`Not saved. ${problem}`}</Notice> : null}
      {p.role === "resident" && <ResidencyForm onSaved={done} draft={dates} />}
      {p.role === "student" && (
        <Txt muted role="body">
          The Log tab keeps a personal log of the cases you take part in,
          without ACGME filing or minimums.
        </Txt>
      )}
      <Button
        subtle
        title="Set this rotation"
        hint="Opens Rotations, where the current service suggests templates when you log."
        onPress={() => router.push("/(tabs)/log/rotations")}
      />
      <Button
        subtle
        title={p.role === "resident" ? "Skip" : "Done"}
        onPress={done}
      />
      <Txt muted role="secondary">
        Nothing here is required, and every screen works without it.
      </Txt>
    </Card>
    </Private>
  );
}
