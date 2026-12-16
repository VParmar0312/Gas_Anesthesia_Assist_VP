/**
 * S-007: the older-log offer, as a one-time banner on the Log tab or as an entry behind ⋯ (olderLogModel.ts).
 * Its action is a secondary button, so Log a case stays the one filled button on the tab (04 §1).
 */
import React from "react";
import { View } from "react-native";
import { Button, Card, Txt } from "../../components/ui";
import {
  acgmeCaseStore,
  caseStore,
  preferencesStore,
  useStore,
} from "../../services/data";
import { fromCaseRecord, unmigrated } from "../../content/acgme/migrate";
import { olderLogOffer, type OlderLogPlace } from "./olderLogModel";

export function OlderLog({
  place,
  onFailure,
}: {
  place: OlderLogPlace;
  onFailure?: (message: string) => void;
}) {
  const older = useStore(caseStore);
  const { data: cases, loaded } = useStore(acgmeCaseStore);
  const { data: prefs } = useStore(preferencesStore);
  const count =
    older.loaded && loaded ? unmigrated(older.data, cases).length : 0;
  const offer = olderLogOffer(count, prefs.olderLogHidden === true, place);
  if (!offer) return null;
  const bringIn = async () => {
    try {
      // Recomputed inside the update, so a second tap cannot add the same record twice.
      await acgmeCaseStore.update((v) => [
        ...v,
        ...unmigrated(older.data, v).map((r) => fromCaseRecord(r)),
      ]);
    } catch (e) {
      onFailure?.((e as Error).message);
    }
  };
  const hide = () =>
    void preferencesStore.update((p) => ({ ...p, olderLogHidden: true }));
  const action = (
    <Button subtle title={offer.action} onPress={() => void bringIn()} />
  );
  if (place === "menu") return action;
  return (
    <Card>
      <Txt>{offer.text}</Txt>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {action}
        {offer.dismiss && (
          <Button subtle title={offer.dismiss} onPress={hide} />
        )}
      </View>
    </Card>
  );
}
