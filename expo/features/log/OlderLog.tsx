/**
 * S-007: the older-log offer, as a one-time banner on the Log tab or as an entry behind ⋯ (olderLogModel.ts).
 * Its action is a secondary button, so Log a case stays the one filled button on the tab (04 §1).
 * S-353: for a resident that button first asks, in the same place, which of the cases are completely logged on ACGME.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { Button, Check, Notice, Txt } from "../../components/ui";
import { usePagedCount } from "../../components/ui/usePagedCount";
import {
  acgmeCaseStore,
  caseRecords,
  caseStore,
  homeResidency,
  preferencesStore,
  trashStore,
  useCaseProblems,
  useStore,
} from "../../services/data";
import { mustKnow } from "../../services/caseChange";
import { yearByDate } from "../../content/acgme/graduation";
import { fromCaseRecord, heldAgain, unmigrated } from "../../content/acgme/migrate";
import { answeredTitle, saidOn, withWord, type Answer } from "../../content/acgme/onAcgme";
import { logView } from "../../content/onboarding";
import { monthTitle } from "../../utils/dayTitle";
import { loggedInV1, olderLogOffer, type OlderLogPlace } from "./olderLogModel";
import { OnAcgmeQuestion } from "./OnAcgmeQuestion";
import { useAddedNote } from "./useAddedNote";
import { BOX, WholeTxt } from "./WholeTxt";

/** How many cases to choose from show at a time under Some. */
const PAGE = 30;

export function OlderLog({
  place,
  onFailure,
}: {
  place: OlderLogPlace;
  onFailure?: (message: string) => void;
}) {
  const older = useStore(caseStore);
  const cases = useStore(acgmeCaseStore);
  const trash = useStore(trashStore);
  const { unread } = useCaseProblems();
  const { data: prefs } = useStore(preferencesStore);
  // Stranger review (run 144): with no screen handler (the ⋯ entry), a failed move or "Not now" is shown here.
  const [failed, setFailed] = useState("");
  const fail = (e: unknown) => {
    const message = (e as Error)?.message || "Could not save. Try again.";
    if (onFailure) onFailure(message);
    else setFailed(message);
  };
  // S-488: a case in Trash, or one that could not be read, is not offered as a new one.
  const known = [older, cases, trash].every((s) => s.loaded && !s.error);
  const offered = known ? unmigrated(older.data, cases.data, trash.data, unread) : [];
  const count = offered.length;
  // S-353: a student has no ACGME log, so is not asked.
  const asks = logView(prefs.role).acgme;
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<Answer>("");
  const [picked, setPicked] = useState<string[]>([]);
  const [done, tell] = useAddedNote("brought in");
  const [shown, more] = usePagedCount(answer, PAGE);
  const ask = (open: boolean, a: Answer = "") => {
    setAsking(open);
    setAnswer(a);
    setPicked([]);
  };
  const offer = olderLogOffer(count, prefs.olderLogHidden === true, place);
  if (!offer) return done ? <Notice>{done}</Notice> : null;
  const on = saidOn(answer, offered.map((r) => r.id), picked);
  const bringIn = async () => {
    setFailed("");
    try {
      // Recomputed inside the update, so a second tap cannot add the same record twice.
      const added = await caseRecords.change((lists) => {
        mustKnow(lists, "trash", "log", "filing");
        const left = unmigrated(older.data, lists.log, lists.trash, caseRecords.problems().unread);
        const brought = left.map((r) => fromCaseRecord(r)).map((c) => yearByDate(c, homeResidency()));
        const now = new Date();
        const there = brought.filter((c) => on.includes(c.legacyId!)).map((c) => c.caseId);
        const filing = withWord({ ...lists.filing, ...heldAgain(brought, lists, now) }, there, now);
        return { next: { ...lists, log: [...lists.log, ...brought], filing }, result: { ids: brought.map((c) => c.caseId), said: there } };
      });
      if (added.ids.length) tell(added);
      ask(false);
    } catch (e) {
      fail(e);
    }
  };
  const hide = () =>
    void preferencesStore
      .update((p) => ({ ...p, olderLogHidden: true }))
      .catch(fail);
  const action = (
    <Button subtle wrap title={offer.action} onPress={() => (asks ? ask(true) : void bringIn())} />
  );
  const error = failed ? <Notice error>{failed}</Notice> : null;
  if (asking)
    return (
      <View style={{ gap: 8 }}>
        {error}
        <OnAcgmeQuestion n={count} answer={answer} onAnswer={(a) => ask(true, a)} />
        {answer === "Some"
          ? [...offered].sort((a, b) => b.month.localeCompare(a.month)).slice(0, shown).map((r) => {
              const about = [monthTitle(r.month), loggedInV1(r)].filter(Boolean).join(" · ");
              return (
                <Check
                  key={r.id}
                  flat
                  label={r.procedure}
                  spoken={`${r.procedure}, ${about}: completely logged on ACGME`}
                  labelNode={
                    <View>
                      <WholeTxt less={BOX}>{r.procedure}</WholeTxt>
                      <WholeTxt less={BOX} muted size={13}>{about}</WholeTxt>
                    </View>
                  }
                  checked={on.includes(r.id)}
                  onPress={() => setPicked((xs) => (xs.includes(r.id) ? xs.filter((x) => x !== r.id) : [...xs, r.id]))}
                />
              );
            })
          : null}
        {answer === "Some" && count > shown ? (
          <Button subtle title={`Show more cases (${shown} of ${count} shown)`} onPress={more} />
        ) : null}
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Button
            subtle
            wrap
            title={answeredTitle(`Bring ${count} in`, answer, count, on.length)}
            disabled={!answer}
            onPress={() => void bringIn()}
          />
          <Button subtle title="Cancel" onPress={() => ask(false)} />
        </View>
      </View>
    );
  if (place === "menu")
    return (
      <>
        {action}
        {error}
      </>
    );
  // U3.5 design fix (rules 2, 9): the banner sits right under the Logged list it would fill and reads as part of it,
  // with no card of its own, so its two buttons share one line at iPhone SE width.
  return (
    <View style={{ gap: 8 }}>
      {error}
      <Txt>{offer.text}</Txt>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {action}
        {offer.dismiss && (
          <Button subtle title={offer.dismiss} onPress={hide} />
        )}
      </View>
    </View>
  );
}
