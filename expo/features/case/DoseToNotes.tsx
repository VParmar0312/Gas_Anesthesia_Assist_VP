import React, { useContext, useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice, Txt } from "../../components/ui";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { caseStaff } from "../../content/caseWorkspace";
import { staffNames } from "../../content/acgme/quickLog";
import { useLocalDay } from "../../services/useServiceDay";
import { caseName } from "../../content/caseName";
import {
  addLineToCase,
  caseForPage,
  doseNoteLine,
  lineKeptAsIs,
  lineOnNotes,
} from "../../content/caseNow";
import { feel } from "../../services/haptics";
import { Private } from "../AppLock";
import { markRoom } from "./saveCase";
import { useKeptCases } from "./useKeptCases";
import { usePageCase } from "./usePageCase";
import { InRoom } from "./usePageState";

/**
 * S-054 (owner feedback run 137): on a drug page, while today's case is open, one tap copies the page's dose line into
 * the case notes, word for word. Nothing is added without the tap (D-51); once there, the button opens the case. S-478:
 * the case is the one the page was opened from, if any.
 */
export function DoseToNotes({
  drug,
}: {
  drug: { name: string; dose: string };
}) {
  return (
    <Private fallback={null}>
      <DoseButton drug={drug} />
    </Private>
  );
}

/** S-054: the ABG worksheet's typed values into the case notes (content/caseNow.ts abgNoteLine); same rules. */
export function ReadingToNotes({ line }: { line: string | null }) {
  return (
    <Private fallback={null}>
      <ReadingButton line={line} />
    </Private>
  );
}

/**
 * U4.6 (S-090): a calculator opened from a case puts its result line (content/toolLive.ts toolNoteLine) into that
 * case's notes, not the open case's; same rules as the dose (addLineToCase: once, never past the cap, written only if
 * the notes already there stay byte for byte). No case, nothing.
 */
export function ResultToNotes({
  line,
  caseId,
}: {
  line: string | null;
  caseId?: string;
}) {
  if (!caseId) return null;
  return (
    <Private fallback={null}>
      <ResultButton line={line} caseId={caseId} />
    </Private>
  );
}

/**
 * The case (the one named, else the open case), whether the line is already in its notes, and the tap that adds it
 * (once; never past the cap).
 * S-193: the de-identifier keeps the same staff names the case page's notes field keeps (CasePage `staff`), and the
 * line is written only if every earlier character of the notes stays as it was; otherwise nothing is written.
 */
function useLineToNotes(line: string | null, caseId?: string) {
  const router = useRouter();
  const { data: saved, loaded, error } = useStore(workspaceStore);
  const cases = useKeptCases(saved);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const today = useLocalDay();
  const [said, setSaid] = useState("");
  const c = caseForPage(cases, today, caseId);
  const inRoom = useContext(InRoom);
  if (!loaded || error || !c) return null;
  if (!line) return null;
  const add = async () => {
    let reason: string | undefined;
    void markRoom(c.id, inRoom);
    try {
      await workspaceStore.update((all) => {
        const x = all.find((y) => y.id === c.id);
        const staff = x
          ? [...staffNames(logged, x.draft), ...caseStaff(all, prefs)]
          : [];
        const r = addLineToCase(all, c.id, line, new Date(), staff);
        reason = r.reason;
        return r.cases;
      });
      const failed =
        reason === "full" || reason === "altered" || reason === "missing";
      setSaid(
        reason === "full"
          ? "Not added: the case notes are full. Shorten them on the case page."
          : reason === "altered"
            ? "Not added: the notes could not take this line unchanged. Type it in the notes yourself."
            : reason === "missing"
              ? "Not added: the case is no longer on this phone."
              : "",
      );
      feel(failed ? "saveFailed" : "draftSaved");
    } catch {
      setSaid("Not added: the case could not be saved. Try again.");
      feel("saveFailed");
    }
  };
  return {
    name: caseName(c, cases, today),
    on: lineOnNotes(c, line),
    open: () => router.push(`/case/${c.id}`),
    add,
    said,
  };
}

function DoseButton({ drug }: { drug: { name: string; dose: string } }) {
  const n = useLineToNotes(doseNoteLine(drug), usePageCase());
  if (!n) return null;
  const { name } = n;
  if (n.on)
    return (
      <Button
        subtle
        title={`Dose in case notes · open ${name}`}
        onPress={n.open}
      />
    );
  return (
    <>
      <Button
        subtle
        title={`Dose to case notes · ${name}`}
        hint="Copies this page's dose line, word for word, into the case notes."
        onPress={() => void n.add()}
      />
      {n.said ? <Notice error>{n.said}</Notice> : null}
    </>
  );
}

function ReadingButton({ line }: { line: string | null }) {
  const n = useLineToNotes(line, usePageCase());
  if (!n) return null;
  const { name } = n;
  return (
    <LineButton
      n={n}
      onTitle={`Values in case notes · open ${name}`}
      title={`Values to case notes · ${name}`}
      hint="Copies the values you typed, as typed, into the case notes. The arithmetic stays here."
    />
  );
}

function ResultButton({ line, caseId }: { line: string | null; caseId: string }) {
  const n = useLineToNotes(line, caseId);
  if (!n) return null;
  // U4.6 review (D-07): a result the de-identifier would change (a long decimal reads as an ID number) is not added,
  // so the notes never hold a redacted number in place of the result. In the button's place, what is safe to do.
  if (line && !lineKeptAsIs(line))
    return (
      <Txt muted>
        Not added automatically: type the result into the case notes yourself.
      </Txt>
    );
  const { name } = n;
  return (
    <LineButton
      // The case is the page the resident came from, so once the line is there it offers no "open".
      n={{ ...n, open: null }}
      onTitle="Result in case notes"
      title={`Add result to notes · ${name}`}
      hint="Copies the inputs, the result and its source names into this case's notes."
      // U4.6 fix 7 (hierarchy): the sheet's one focal action (the action colour's label and hairline).
      focal
    />
  );
}

/** The add button, or once the line is there: a button to the case, or (on the case itself) a plain line. */
function LineButton({
  n,
  onTitle,
  title,
  hint,
  focal = false,
}: {
  n: Omit<NonNullable<ReturnType<typeof useLineToNotes>>, "open"> & { open: (() => void) | null };
  onTitle: string;
  title: string;
  hint: string;
  focal?: boolean;
}) {
  if (n.on)
    return n.open ? (
      <Button subtle title={onTitle} onPress={n.open} />
    ) : (
      <Txt muted>{onTitle}.</Txt>
    );
  return (
    <>
      <Button subtle focal={focal} title={title} hint={hint} onPress={() => void n.add()} />
      {n.said ? <Notice error>{n.said}</Notice> : null}
    </>
  );
}
