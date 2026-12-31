/**
 * U3.7 (S-083): the first-run sheet. Once the welcome sample is logged and its count line shown, Today offers one card,
 * "About your training", whose Set up opens one sheet that asks what the first real case needs, all optional: the role, the CA year (which sets the residency start for
 * pace and the checklist depth), the main site and the usual attending. Site and attending then fill the first real
 * case (defaultsFrom), so it logs without typing them there. Rules: content/onboarding.ts. It is the "About your
 * training" card in a sheet, so the card does not ask again (trainingAsked), and every check script dismisses it with
 * Skip as before.
 * S-173: while Gas is locked neither the card nor the sheet draws (both carry the stored site and attending). Today is a public page,
 * so the lock puts nothing over it: the drawn sheet asks for itself.
 * U3.7 second pass: the sheet never opens by itself. The card sits in Today's list under the Crisis chip, and the sheet opens
 * only on Set up.
 * T-C3.6c: the one sheet of the app (CaseEditorSheet): Skip leads, Crisis trails, as the sheet covers Today's chip (S-041, D-74),
 * and one teal Done below. On the iPhone it is a page of its own (app/first-run.tsx, a form sheet), drawn over Today elsewhere.
 * The role, the year and the length are saved as they are chosen; what is typed, and a year or length the phone refused, is in `hold`,
 * outside the sheet, so Crisis, the app lock and a pull down keep it. A pull down answers nothing: the card stays on Today.
 * S-888 (90, 91): what Done refuses is said under its box, as in Starting totals. The exact start is one more box under the one Program
 * length, and Done keeps it: no second Save.
 */
import React from "react";
import { AccessibilityInfo, Keyboard, Platform, View } from "react-native";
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
  residencyAnswer,
  roleChip,
  showFirstRunSheet,
  validResidencyStart,
  withTrainingDepth,
} from "../../content/onboarding";
import { sheetHold } from "../../content/sheetHold";
import { space } from "../../constants/theme";
import { useLocalDay } from "../../services/useServiceDay";
import { useLock } from "../AppLock";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { refusedText } from "../case/undoDelete";
import { RefusedAt } from "../Refused";
import { START_LABEL, START_WRONG } from "../TrainingSetup";
import { sheetIsPage, useSheetDraft, useSheetOwner, useSheetPage } from "../useSheetRoute";

type Answers = { site: string; attending: string; ca: string; length: string; start: string };
type Draft = {
  /** Only what was changed here, each with what was stored then. Everything else shows what is stored now. */
  changed: { [K in keyof Answers]?: { to: string; from: string; own?: string } };
  /** The exact start is asked for. */
  exact: boolean;
  /** Why the last thing was not kept, the box that is about ("" for none), how many times that was so, and which was the last with none. */
  problem: string;
  at: Box | "";
  refused: number;
  top: number;
};
const NOTHING: Draft = { changed: {}, exact: false, problem: "", at: "", refused: 0, top: 0 };
/** The boxes whose words Done may refuse. */
const BOXES = { site: "Main site", attending: "Usual attending", start: "Residency start" };
type Box = keyof typeof BOXES;
const wrongIn = (box: Box, text: string) =>
  box === "start" ? (text.trim() && !validResidencyStart(text) ? START_WRONG : undefined) : homeName(text).problem;
/** A box with its label, and the space under it: about as tall as they are drawn. */
const BOX_OVER = 92;
type Stored = ReturnType<typeof preferencesStore.snapshot>["data"];
/** What each answer is stored in. The year, the length and the exact start are one: the length moves the start that a year gives. */
const storedFor = ({ homeSite = "", homeAttending = "", residencyStart, residencyYears }: Stored): Answers => {
  const residency = `${residencyStart} ${residencyYears}`;
  return { site: homeSite, attending: homeAttending, ca: residency, length: residency, start: residency };
};
/**
 * U3.7 fix pass 3: a held answer is never drawn or written over a later one. It counts while what it was given over is still stored:
 * not once it is saved, nor once Preferences, the Log tab or a restored backup has stored another. A typed start also counts over
 * what this sheet itself stores (`own`, see startOver).
 */
const unsaved = ({ changed }: Pick<Draft, "changed">, data: Stored): Partial<Answers> => {
  const now = storedFor(data);
  return Object.fromEntries(
    (Object.keys(changed) as (keyof Answers)[])
      .filter((k) => changed[k] && [changed[k].from, changed[k].own].includes(now[k]))
      .map((k) => [k, changed[k]!.to]),
  );
};
/** The second is what a drawn sheet that was only put away leaves for the next Set up. */
const hold = sheetHold<Draft, Draft>(
  (draft) => draft.exact || Object.keys(unsaved(draft, preferencesStore.snapshot().data)).length > 0,
  { lapses: false, keeps: () => true },
);
/** On the newest draft: a write that the phone refuses says so a moment later. */
const set = (part: Partial<Draft>) => {
  const now = hold.draft();
  if (now) hold.change({ ...now, ...part });
};
/** What counts no more goes, with its reason, for good: a later write here may store again what it was given over. */
const prune = (data: Stored) => {
  const now = hold.draft();
  if (!now) return;
  const counts = unsaved(now, data);
  const over = !!now.at && !!now.changed[now.at] && !(now.at in counts);
  set({ changed: Object.fromEntries(Object.entries(now.changed).filter(([k]) => k in counts)), ...(over ? { problem: "", at: "" as const } : null) });
};
const answer = (key: keyof Answers, to: string) => {
  const { data } = preferencesStore.snapshot();
  prune(data);
  const changed = hold.draft()?.changed;
  set({ changed: { ...changed, [key]: { ...changed?.[key], to, from: storedFor(data)[key] } } });
};
/**
 * S-888 (91): the length chosen beside a typed start is saved at once and moves the stored start; what is typed stays. A start typed
 * over `was` stands over `from` from now on, and over `own`, which this sheet is about to store.
 */
const startOver = (was: string, from: string, own = from) => {
  const changed = hold.draft()?.changed;
  if (changed?.start && [changed.start.from, changed.start.own].includes(was)) set({ changed: { ...changed, start: { ...changed.start, from, own } } });
};

/** Put right, the reason under a box is over. It stands under what is typed in, so nothing there moves. */
const typed = (box: Box, text: string) => {
  const now = hold.draft();
  if (now?.problem && now.at === box && !wrongIn(box, text)) set({ problem: "", at: "" });
};

/** S-596: the sheet covers Today and its notice, so a write the phone refused is said here and the sheet stays. */
function useKeep() {
  // S-897: the reason stands first in the form, which goes to it, and stays until the next press: gone as a name is typed, it would
  // take the field up with it. In the pinned footer it covered the whole form at the large text sizes.
  // One that is about a box stands under it (S-888, 90), and the form goes there.
  const refuse = (problem: string, at: Box | "" = "") => {
    // The field typed in lies under the reason then, and would hold the form where it is.
    Keyboard.dismiss();
    const refused = (hold.draft()?.refused ?? 0) + 1;
    set({ problem, at, refused, ...(at ? null : { top: refused }) });
    if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(at ? `${BOXES[at]}: ${problem}` : problem);
  };
  const keep = (to: Parameters<typeof preferencesStore.update>[0]) => {
    set({ problem: "", at: "" });
    let was = "", own = "";
    const change: typeof to = (v) => {
      const next = to(v);
      [was, own] = [storedFor(v).start, storedFor(next).start];
      startOver(was, was, own);
      return next;
    };
    const saved = preferencesStore.update(change).then(
      () => true,
      (e) => {
        refuse(refusedText(e));
        return false;
      },
    );
    void saved.then((kept) => {
      startOver(was, kept ? own : was);
      prune(preferencesStore.snapshot().data);
    });
    return saved;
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
      {drawn && !locked ? <TrainingSheet native={false} /> : null}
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
  const { exact, problem, at, refused, top } = draft;
  const router = useRouter();
  const today = useLocalDay();
  const { data } = useStore(preferencesStore);
  const { role, homeSite = "", homeAttending = "", residencyStart, residencyYears } = data;
  const mine = unsaved(draft, data);
  const { site = homeSite, attending = homeAttending, length = residencyYears === "4" ? "4 years" : "3 years", start = "" } = mine;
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
  // information is refused with the reason, and the sheet stays open. So is an exact start that is no date.
  const done = () => {
    const kept = { site: homeName(site), attending: homeName(role === "student" ? "" : attending) };
    const given = role === "resident" && exact ? start.trim() : "";
    const wrong = kept.site.problem ? "site" : kept.attending.problem ? "attending" : wrongIn("start", given) ? "start" : null;
    if (wrong) return refuse(wrongIn(wrong, { site, attending, start }[wrong])!, wrong);
    // The depth follows the training year, as the residency form's Save does (S-010).
    const withStart = <P extends Stored>(v: P) => (given ? withTrainingDepth({ ...v, ...residencyAnswer(given, length) }, today) : v);
    void keep((v) => ({
      ...withStart(withChosen(v)),
      homeSite: kept.site.value,
      homeAttending: kept.attending.value,
      trainingAsked: true,
    })).then((saved) => saved && hold.done());
  };
  const why = (box: Box) =>
    problem && at === box && wrongIn(box, { site, attending, start }[box]) ? <RefusedAt key={refused} ask={refused} name={BOXES[box]} reason={problem} over={BOX_OVER} /> : null;
  return (
    <CaseEditorSheet
      title="About your training"
      closeLabel="Skip"
      nativeSheet={native}
      // Nothing is asked before it closes: Skip and a pull down are both answers.
      dirty={false}
      onCancel={skip}
      onEscape={native ? () => router.back() : () => hold.done(draft)}
      shows={`refused ${top}`}
      actions={<Button title="Done" onPress={done} />}
      // S-834: a site, an attending or a start typed and not saved yet.
      typed={hold.worth(draft)}
    >
      {problem && !at ? <Notice key={refused} error appear>{problem}</Notice> : null}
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
      <View style={{ gap: space.sm }}>
        <Field
          label="Main site (optional)"
          value={site}
          onChange={(v) => {
            answer("site", v);
            typed("site", v);
          }}
          placeholder="As on your ACGME list"
        />
        {why("site")}
      </View>
      {role === "student" ? null : (
        <View style={{ gap: space.sm }}>
          <Field
            label="Usual attending (optional)"
            value={attending}
            onChange={(v) => {
              answer("attending", v);
              typed("attending", v);
            }}
            placeholder="As on your ACGME list"
          />
          {why("attending")}
        </View>
      )}
      {role === "resident" ? (
        <>
          <Choice
            label="Year"
            options={CA_YEARS}
            value={ca}
            onChange={(v) => {
              answer("ca", v);
              // The year answers the start too: the last one given counts.
              set({ exact: false, changed: { ...hold.draft()?.changed, start: undefined } });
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
            <View style={{ gap: space.sm }}>
              <Field
                label={START_LABEL}
                value={start}
                onChange={(v) => {
                  answer("start", v);
                  typed("start", v);
                }}
              />
              {why("start") ?? (wrongIn("start", start) ? <Txt muted role="secondary">{START_WRONG}</Txt> : null)}
            </View>
          ) : (
            <Button
              subtle
              title="Enter the exact start date"
              hint="For a residency that did not start on 1 July."
              // It starts empty; the length is the one chosen above.
              onPress={() => set({ exact: true })}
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
