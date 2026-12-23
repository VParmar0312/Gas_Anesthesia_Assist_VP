/**
 * S-007: the older-log offer, as a one-time banner on the Log tab or as an entry behind ⋯ (olderLogModel.ts).
 * Its action is a secondary button, so Log a case stays the one filled button on the tab (04 §1).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { Button, Notice, Txt } from "../../components/ui";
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
import { olderLogOffer, type OlderLogPlace } from "./olderLogModel";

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
  const count = known ? unmigrated(older.data, cases.data, trash.data, unread).length : 0;
  const offer = olderLogOffer(count, prefs.olderLogHidden === true, place);
  if (!offer) return null;
  const bringIn = async () => {
    try {
      // Recomputed inside the update, so a second tap cannot add the same record twice.
      await caseRecords.change((lists) => {
        mustKnow(lists, "trash", "log", "filing");
        const left = unmigrated(older.data, lists.log, lists.trash, caseRecords.problems().unread);
        const brought = left.map((r) => fromCaseRecord(r)).map((c) => yearByDate(c, homeResidency()));
        const filing = { ...lists.filing, ...heldAgain(brought, lists, new Date()) };
        return { next: { ...lists, log: [...lists.log, ...brought], filing }, result: undefined };
      });
    } catch (e) {
      fail(e);
    }
  };
  const hide = () =>
    void preferencesStore
      .update((p) => ({ ...p, olderLogHidden: true }))
      .catch(fail);
  const action = (
    <Button subtle title={offer.action} onPress={() => void bringIn()} />
  );
  const error = failed ? <Notice error>{failed}</Notice> : null;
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
