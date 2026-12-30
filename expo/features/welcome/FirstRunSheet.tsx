/**
 * U3.7 (S-083): the first-run sheet. Once the welcome sample is logged and its count line shown, Today offers one card,
 * "About your training", whose Set up opens one sheet that asks what the first real case needs, all optional: the role, the CA year (which sets the residency start for
 * pace and the checklist depth), the main site and the usual attending. Site and attending then fill the first real
 * case (defaultsFrom), so it logs without typing them there. Rules: content/onboarding.ts. It is the "About your
 * training" card in a sheet, so the card does not ask again (trainingAsked), and every check script dismisses it with
 * Skip as before.
 * S-173: while Gas is locked neither the card nor the sheet draws (both carry the stored site and attending).
 * U3.7 second pass: the sheet never opens by itself. The card sits in Today's list under the Crisis chip, and the sheet opens
 * only on Set up.
 * T-C3.6c: the one sheet of the app (CaseEditorSheet): Skip leads, Crisis trails, as the sheet covers Today's chip (S-041, D-74),
 * and one teal Done below. On the iPhone it is a page of its own (app/first-run.tsx, a form sheet), drawn over Today elsewhere.
 * The role, the year and the length are saved as they are chosen; what is typed, and a year or length the phone refused, is in `hold`,
 * outside the sheet, so Crisis, the app lock and a pull down keep it. A pull down answers nothing: the card stays on Today.
 */
import React from "react";
import { AccessibilityInfo, Keyboard, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Button, Card, Choice, Field, Notice, Txt } from "../../components/ui";
import {
  acgmeCaseStore,
  preferencesStore,
  usePreference,
  useStore,
  useStoreSelect,
} from "../../services/data";
import {
  CA_YEARS,
  caYearOf,
  caYearStart,
  homeName,
  roleChip,
  showFirstRunSheet,
  withTrainingDepth,
} from "../../content/onboarding";
import { sheetHold } from "../../content/sheetHold";
import { useLocalDay } from "../../services/useServiceDay";
import { useLock } from "../AppLock";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { refusedText } from "../case/undoDelete";
import { NO_DATES, ResidencyForm } from "../TrainingSetup";
import { sheetIsPage, useSheetDraft, useSheetOwner, useSheetPage } from "../useSheetRoute";

type Answers = { site: string; attending: string; ca: string; length: string };
type Draft = {
  /** Only what was changed here, each with what was stored then. Everything else shows what is stored now. */
  changed: { [K in keyof Answers]?: { to: string; from: string } };
  /** The exact start is asked for, and what is typed there. */
  exact: boolean;
  dates: typeof NO_DATES;
  /** Why the last thing was not kept, and how many times that was so. */
  problem: string;
  refused: number;
};
const NOTHING: Draft = { changed: {}, exact: false, dates: NO_DATES, problem: "", refused: 0 };
type Stored = ReturnType<typeof preferencesStore.snapshot>["data"];
/** What each answer is stored in. The year and the length are one: the length moves the start that a year gives. */
const storedFor = ({ homeSite = "", homeAttending = "", residencyStart, residencyYears }: Stored): Answers => {
  const residency = `${residencyStart} ${residencyYears}`;
  return { site: homeSite, attending: homeAttending, ca: residency, length: residency };
};
/**
 * U3.7 fix pass 3: a held answer is never drawn or written over a later one. It counts while what it was given over is still stored:
 * not once it is saved, nor once Preferences, the Log tab or a restored backup has stored another.
 */
const unsaved = ({ changed }: Draft, data: Stored): Partial<Answers> => {
  const now = storedFor(data);
  return Object.fromEntries(
    (Object.keys(changed) as (keyof Answers)[]).filter((k) => changed[k]!.from === now[k]).map((k) => [k, changed[k]!.to]),
  );
};
/** The second is what a drawn sheet that was only put away leaves for the next Set up. */
const hold = sheetHold<Draft, Draft>(
  (draft) => draft.exact || Object.keys(unsaved(draft, preferencesStore.snapshot().data)).length > 0,
  { lapses: false },
);
/** On the newest draft: a write that the phone refuses says so a moment later. */
const set = (part: Partial<Draft>) => {
  const now = hold.draft();
  if (now) hold.change({ ...now, ...part });
};
const answer = (key: keyof Answers, to: string) => {
  const from = storedFor(preferencesStore.snapshot().data)[key];
  set({ changed: { ...hold.draft()?.changed, [key]: { to, from } } });
};

/** S-596: the sheet covers Today and its notice, so a write the phone refused is said here and the sheet stays. */
function useKeep() {
  // S-897: the reason stands first in the form, which goes to it, and stays until the next press: gone as a name is typed, it would
  // take the field up with it. In the pinned footer it covered the whole form at the large text sizes.
  const refuse = (problem: string) => {
    // The field typed in lies under the reason then, and would hold the form where it is.
    Keyboard.dismiss();
    set({ problem, refused: (hold.draft()?.refused ?? 0) + 1 });
    if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(problem);
  };
  const keep = (change: Parameters<typeof preferencesStore.update>[0]) => {
    set({ problem: "" });
    return preferencesStore.update(change).then(
      () => true,
      (e) => {
        refuse(refusedText(e));
        return false;
      },
    );
  };
  return { refuse, keep };
}
/** Leaving any way but Done keeps what was chosen and asks nothing again. */
const SKIPPED = <P extends object>(v: P) => ({ ...v, trainingAsked: true });

/** The card on Today, and the sheet itself where it is no page of its own. */
export function FirstRunSheet() {
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  const log = useStore(acgmeCaseStore);
  const { locked } = useLock();
  const trainingAsked = usePreference("trainingAsked");
  const { open, said, drawn } = useSheetOwner(hold, "/first-run");
  const card = !locked && loaded && log.loaded && showFirstRunSheet({ trainingAsked }, log.data);
  return (
    <>
      {card ? (
        <Card tone="slate">
          <Txt role="cardTitle">
            About your training
          </Txt>
          <Txt muted role="body">
            Optional. Your year, main site and usual attending, so your first
            real case logs without typing them.
          </Txt>
          <Button title="Set up" onPress={() => open(() => (said ? { ...said, problem: "" } : NOTHING))} />
          <Button plain title="Skip" onPress={() => void preferencesStore.update(SKIPPED).then(hold.forget, () => {})} />
        </Card>
      ) : null}
      {drawn ? <TrainingSheet native={false} /> : null}
    </>
  );
}

/** The route's page. */
export default function FirstRunPage() {
  useSheetPage(hold, "/today");
  return sheetIsPage() ? <TrainingSheet native /> : null;
}

function TrainingSheet({ native }: { native: boolean }) {
  const { draft } = useSheetDraft(hold);
  return draft ? <Training native={native} draft={draft} /> : null;
}

function Training({ native, draft }: { native: boolean; draft: Draft }) {
  const { exact, dates, problem, refused } = draft;
  const router = useRouter();
  const today = useLocalDay();
  const { data } = useStore(preferencesStore);
  const { role, homeSite = "", homeAttending = "", residencyStart, residencyYears } = data;
  const mine = unsaved(draft, data);
  const { site = homeSite, attending = homeAttending, length = residencyYears === "4" ? "4 years" : "3 years" } = mine;
  const ca = mine.ca ?? caYearOf(residencyStart, residencyYears === "4" ? 4 : 3, today);
  const { refuse, keep } = useKeep();
  /** The year and the length, saved together; a length alone goes with the start there is, or waits for one. */
  const withYear = (label: string, programLength: string) => <P extends Stored>(v: P) => {
    const n = (CA_YEARS.indexOf(label as (typeof CA_YEARS)[number]) + 1) as 0 | 1 | 2 | 3;
    const programYears = programLength.startsWith("4") ? 4 : 3;
    // The depth follows the training year, as the residency form's Save does (S-010).
    return withTrainingDepth(
      {
        ...v,
        ...(n ? { residencyStart: caYearStart(n, programYears, today) } : null),
        residencyYears: programYears === 4 ? ("4" as const) : ("3" as const),
      },
      today,
    );
  };
  // A year or a length that the phone refused as it was chosen goes with the next save: it is still drawn as chosen.
  const withChosen = <P extends Stored>(v: P) => (mine.ca || mine.length ? withYear(ca, length)(v) : v);
  const skip = () => void keep((v) => SKIPPED(withChosen(v))).then((kept) => kept && hold.done());
  // Done keeps the site and attending under the log sheet's rules for typed names; one that looks like patient
  // information is refused with the reason, and the sheet stays open.
  const done = () => {
    const kept = { site: homeName(site), attending: homeName(role === "student" ? "" : attending) };
    const wrong = kept.site.problem ?? kept.attending.problem;
    if (wrong) return refuse(wrong);
    void keep((v) => ({
      ...withChosen(v),
      homeSite: kept.site.value,
      homeAttending: kept.attending.value,
      trainingAsked: true,
    })).then((saved) => saved && hold.done());
  };
  return (
    <CaseEditorSheet
      title="About your training"
      closeLabel="Skip"
      nativeSheet={native}
      // Nothing is asked before it closes: Skip and a pull down are both answers.
      dirty={false}
      onCancel={skip}
      onEscape={native ? () => router.back() : () => hold.done(draft)}
      shows={`refused ${refused}`}
      actions={<Button title="Done" onPress={done} />}
    >
      {problem ? <Notice key={refused} error appear>{problem}</Notice> : null}
      {/* U3.7 fix pass 2 (density): one line of intro and the three roles on one row, so the Year chips sit
          fully above the Done bar at 375×667 and the default text size. Where to change it later is the last
          line of the sheet. */}
      <Txt muted role="body">
        Optional. Fills your first case for you.
      </Txt>
      <Choice
        label="I am"
        options={["resident", "attending", "student"]}
        value={role}
        onChange={(chosen) =>
          void keep((v) =>
            withTrainingDepth({ ...v, role: chosen as typeof v.role }, today),
          )
        }
        display={roleChip}
      />
      {/* The two answers the first real case needs come first, above the fold at 375×667. */}
      <Field
        label="Main site (optional)"
        value={site}
        onChange={(v) => answer("site", v)}
        placeholder="As on your ACGME list"
      />
      {role === "student" ? null : (
        <Field
          label="Usual attending (optional)"
          value={attending}
          onChange={(v) => answer("attending", v)}
          placeholder="As on your ACGME list"
        />
      )}
      {role === "resident" ? (
        <>
          <Choice
            label="Year"
            options={CA_YEARS}
            value={ca}
            onChange={(v) => {
              answer("ca", v);
              void keep(withYear(v, length));
            }}
          />
          <Choice
            label="Program length"
            options={["3 years", "4 years"]}
            value={length}
            onChange={(v) => {
              answer("length", v);
              void keep(withYear(ca, v));
            }}
          />
          {exact ? (
            <ResidencyForm onSaved={() => set({ exact: false })} draft={[dates, (typed) => set({ dates: typed })]} />
          ) : (
            <Button
              subtle
              title="Enter the exact start date"
              hint="For a residency that did not start on 1 July."
              // It starts empty, with the length chosen above.
              onPress={() => set({ dates: { ...NO_DATES, length }, exact: true })}
            />
          )}
        </>
      ) : null}
      {role === "student" ? (
        <Txt muted role="body">
          The Log tab keeps a personal log of the cases you take part in,
          without ACGME filing or minimums.
        </Txt>
      ) : null}
      <Txt muted role="secondary">
        Later: site and attending in Preferences, year on the Log tab.
      </Txt>
    </CaseEditorSheet>
  );
}
