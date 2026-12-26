/**
 * D-57: the one-time ask for an AI feature, shown where the resident enters the plan instead of only in Preferences.
 * App Store Review Guideline 5.1.2(i) needs an explicit yes before anything goes to a third-party AI service, so the
 * disclosure is shown here in full with one Allow button. Once allowed, the next need is a signed-in account (the server
 * charges each call to the resident's monthly allowance, D-21); a signed-out resident gets a button to Account.
 */
import React from "react";
import { View } from "react-native";
import { useSheetExit } from "./CaseEditorSheet";
import { AsyncButton, Button, Card, Txt } from "../components/ui";
import {
  AI_FEATURES,
  AiFeatureId,
  askableFeatures,
  canSend,
  grant,
} from "../content/aiConsent";
import { aiConsentStore, useStore } from "../services/data";
import { useAccount } from "./useAccount";

export default function AiAsk({ feature }: { feature: AiFeatureId }) {
  // U2.2 fix: on the native Start a case sheet, Account opens on the way out of the sheet, not under it.
  const exit = useSheetExit();
  const { data: consents, loaded } = useStore(aiConsentStore);
  const account = useAccount();
  const f = AI_FEATURES.find((x) => x.id === feature);
  if (!f || !loaded || !askableFeatures().some((x) => x.id === feature))
    return null;
  if (!canSend(feature, consents))
    return (
      <Card>
        <Txt bold>Suggestions for this case</Txt>
        <Txt role="body">
          Gas can suggest checklist items, missing log fields and calculators
          from your plan. Your call: nothing is sent unless you allow it.
        </Txt>
        <View style={{ gap: 4 }}>
          <Txt role="body">{`What is sent: ${f.sends}`}</Txt>
          <Txt role="body">{`Where it goes: ${f.to}`}</Txt>
          <Txt role="body">{`What is kept: ${f.kept}`}</Txt>
        </View>
        <AsyncButton
          title="Allow suggestions"
          action={() => aiConsentStore.update((c) => grant(c, f))}
        />
        <Txt muted role="secondary">
          You can stop this any time in Preferences.
        </Txt>
      </Card>
    );
  if (!account.available)
    return (
      <Txt muted role="secondary">
        Suggestions need an account, and sign-in is not available in this version.
        The plan is read on this phone as usual.
      </Txt>
    );
  if (account.loaded && !account.email)
    return (
      <Button
        subtle
        title="Sign in to get suggestions"
        label="Sign in to get suggestions for this case"
        onPress={() => exit("/account")}
      />
    );
  return null;
}
