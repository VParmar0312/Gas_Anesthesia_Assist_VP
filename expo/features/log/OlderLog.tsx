/**
 * S-007: the older-log offer, as a one-time banner on the Log tab or as an entry behind ⋯ (olderLogModel.ts).
 * Its action is a secondary button, so Log a case stays the one filled button on the tab (04 §1).
 * S-353: for a resident that button first asks, in the same place, which of the cases are completely logged on ACGME.
 * S-588: an older case that may be in the log already is asked about first, for a student too.
 */
import React, { useMemo, useState } from "react";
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
import { similarOlder } from "../../content/acgme/caseImport";
import { asGiven } from "../../content/acgme/caseModel";
import { fromCaseRecord, heldAgain, linkOlder, unmigrated } from "../../content/acgme/migrate";
import { answeredTitle, saidOn, withWord, type Answer } from "../../content/acgme/onAcgme";
import type { CaseRecord } from "../../content/cases";
import { logView } from "../../content/onboarding";
import { localDate } from "../../content/serviceDay";
import { monthTitle } from "../../utils/dayTitle";
import { spot } from "../../utils/tapGuard";
import { cardTitle, factsLine } from "./logListsModel";
import { loggedInV1, olderLogOffer, type OlderLogPlace } from "./olderLogModel";
import { OnAcgmeQuestion } from "./OnAcgmeQuestion";
import { useAddedNote } from "./useAddedNote";
import { BOX, WholeTxt } from "./WholeTxt";

/** S-588: the resident's word on an older case and the case of the log it was like; `not`: each one said to be another patient's. */
type Told = { like: string; same: boolean; not: readonly string[] };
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
  const offered = useMemo(
    () => (known ? unmigrated(older.data, cases.data, trash.data, unread).sort((a, b) => b.month.localeCompare(a.month)) : []),
    [known, older.data, cases.data, trash.data, unread],
  );
  // S-353: a student has no ACGME log, so is not asked.
  const asks = logView(prefs.role).acgme;
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<Answer>("");
  const [picked, setPicked] = useState<string[]>([]);
  const [told, setTold] = useState<Record<string, Told>>({});
  const [done, tell] = useAddedNote("brought in");
  const [shown, more] = usePagedCount(answer, PAGE);
  const turned = useMemo(() => (asking ? offered.map((r) => fromCaseRecord(r)) : []), [asking, offered]);
  const ask = (open: boolean, a: Answer = "") => {
    setAsking(open);
    setAnswer(a);
    setPicked([]);
    if (!open) setTold({});
  };
  const offer = olderLogOffer(offered.length, prefs.olderLogHidden === true, place);
  if (!offer) return done ? <Notice>{done}</Notice> : null;
  // An answer stands while the case it is about is in the log, and that case is then no other older one.
  const inLog = new Map(asking ? cases.data.map((c) => [c.caseId, c]) : []);
  const saidOf = (id: string) => (inLog.has(told[id]?.like) ? told[id] : undefined);
  const same = new Map(offered.flatMap((r) => (saidOf(r.id)?.same ? [[told[r.id].like, r.id]] : [])));
  // After "Another patient" the next case it is like is asked about, till one is the same or none is left.
  const similar = similarOlder(
    turned.filter((c) => !saidOf(c.legacyId!)?.same),
    cases.data.filter((c) => !same.has(c.caseId)),
    (id) => told[id]?.not ?? [],
  );
  const alike = offered.flatMap((r) => {
    const c = inLog.get(similar.get(r.id) ?? saidOf(r.id)?.like ?? "");
    return c ? [{ r, c }] : [];
  });
  /**
   * Of two older cases, one at most is the same as a case of the log: the other is then compared with the rest. After
   * "Another patient" the next look-alike stands under the finger, and after "Same case" the card of the other may go and
   * the next one move up: the second tap of a bounce is no answer about it.
   */
  const say = (id: string, like: string, is: boolean) => {
    spot.changed();
    setTold((xs) => ({ ...Object.fromEntries(Object.entries(xs).filter(([, t]) => !is || t.like !== like)), [id]: { like, same: is, not: is ? [] : [...(xs[id]?.not ?? []), like] } }));
  };
  const adding = offered.filter((r) => !saidOf(r.id)?.same);
  const count = adding.length;
  const on = saidOn(answer, adding.map((r) => r.id), picked);
  const unsaid = similar.size;
  const about = (r: CaseRecord) => [monthTitle(r.month), loggedInV1(r)].filter(Boolean).join(" · ");
  const leftOut = new Set(same.values());
  const bringIn = async () => {
    setFailed("");
    try {
      // Recomputed inside the update, so a second tap cannot add the same record twice.
      const added = await caseRecords.change((lists) => {
        mustKnow(lists, "trash", "log", "filing");
        const left = unmigrated(older.data, lists.log, lists.trash, caseRecords.problems().unread);
        const brought = left.filter((r) => !leftOut.has(r.id)).map((r) => fromCaseRecord(r)).map((c) => yearByDate(c, homeResidency()));
        const log = linkOlder(lists.log, same);
        const now = new Date();
        const there = brought.filter((c) => on.includes(c.legacyId!)).map((c) => c.caseId);
        const filing = withWord({ ...lists.filing, ...heldAgain(brought, lists, now) }, there, now);
        const n = log.filter((c, i) => c !== lists.log[i]).length;
        const also = n ? `${n} left out: already in your log.` : "";
        return { next: { ...lists, log: [...log, ...brought], filing }, result: { ids: brought.map((c) => c.caseId), said: there, also } };
      });
      if (added.ids.length || added.also) tell(added);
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
    <Button subtle wrap title={offer.action} onPress={() => (asks || similarOlder(offered.map((r) => fromCaseRecord(r)), cases.data).size ? ask(true) : void bringIn())} />
  );
  const error = failed ? <Notice error>{failed}</Notice> : null;
  if (asking)
    return (
      <View style={{ gap: 8 }}>
        {error}
        {alike.map(({ r, c }) => (
          <View key={r.id} style={{ gap: 4 }}>
            <WholeTxt bold>{r.procedure}</WholeTxt>
            <WholeTxt muted role="secondary">{about(r)}</WholeTxt>
            <WholeTxt muted role="secondary">
              {`Similar case already in your log: ${[c.procedure ?? cardTitle(c), factsLine(asGiven(c), localDate())].join(" · ")}`}
            </WholeTxt>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {[true, false].map((is) => {
                const title = is ? "Same case" : "Another patient";
                return (
                  <Button
                    key={title}
                    subtle
                    wrap
                    title={title}
                    label={`${title}: ${r.procedure}, ${about(r)}`}
                    selected={!similar.has(r.id) && saidOf(r.id)?.same === is}
                    onPress={() => say(r.id, c.caseId, is)}
                  />
                );
              })}
            </View>
          </View>
        ))}
        {asks && count ? <OnAcgmeQuestion n={count} answer={answer} onAnswer={(a) => ask(true, a)} /> : null}
        {answer === "Some"
          ? adding.slice(0, shown).map((r) => (
              <Check
                key={r.id}
                flat
                label={r.procedure}
                spoken={`${r.procedure}, ${about(r)}: completely logged on ACGME`}
                labelNode={
                  <View>
                    <WholeTxt less={BOX}>{r.procedure}</WholeTxt>
                    <WholeTxt less={BOX} muted role="secondary">{about(r)}</WholeTxt>
                  </View>
                }
                checked={on.includes(r.id)}
                onPress={() => setPicked((xs) => (xs.includes(r.id) ? xs.filter((x) => x !== r.id) : [...xs, r.id]))}
              />
            ))
          : null}
        {answer === "Some" && count > shown ? (
          <Button subtle title={`Show more cases (${shown} of ${count} shown)`} onPress={more} />
        ) : null}
        {unsaid ? <WholeTxt muted role="secondary">{`Answer Same case or Another patient above to go on: ${unsaid} left.`}</WholeTxt> : null}
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Button
            subtle
            wrap
            title={count ? answeredTitle(`Bring ${count} in`, answer, count, on.length) : `Leave ${same.size} out`}
            disabled={(asks && !!count && !answer) || !!unsaid}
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
