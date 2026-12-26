/**
 * E-05: the AI features section of Preferences. Lists each feature's disclosure (what is sent, where, what is kept) and
 * asks for an explicit yes or no; nothing is on by default, and a yes can be withdrawn at any time. When no feature may
 * ask yet (none live, or the provider facts not verified), it says plainly that nothing is sent.
 */
import React from "react";
import { View } from "react-native";
import { AsyncButton, Card, Heading, Notice, Txt } from "../components/ui";
import { aiConsentStore, useStore } from "../services/data";
import {
  AI_FEATURES,
  askableFeatures,
  canSend,
  grant,
  withdraw,
} from "../content/aiConsent";
import { DICTATION_ENABLED } from "../content/dictation";

export default function AiConsent() {
  const { data: consents } = useStore(aiConsentStore);
  const askable = askableFeatures();
  // D-82: dictated pre-charting is not named while it is off (it returns in 3.0-1).
  const named = AI_FEATURES.filter(
    (f) => DICTATION_ENABLED || f.id !== "dictation",
  )
    .map((f) => f.title.toLowerCase())
    .join(", ");
  return (
    <>
      <Heading>AI features</Heading>
      {askable.length === 0 ? (
        <Notice>
          {`Nothing you type or paste is sent to an AI service in this version. Gas reads plans on this phone. Before any feature sends text, it will ask you here, feature by feature: ${named}.`}
        </Notice>
      ) : (
        askable.map((f) => {
          const on = canSend(f.id, consents);
          // U2.3c (D-60): allowed and not allowed are a state, not the action, so every feature card is slate and the
          // words "allowed" and "not allowed" carry the difference.
          return (
            <Card key={f.id} tone="slate">
              <Txt bold>{`${f.title}: ${on ? "allowed" : "not allowed"}`}</Txt>
              <View style={{ gap: 4 }}>
                <Txt role="body">{`What is sent: ${f.sends}`}</Txt>
                <Txt role="body">{`Where it goes: ${f.to}`}</Txt>
                <Txt role="body">{`What is kept: ${f.kept}`}</Txt>
              </View>
              {on ? (
                <AsyncButton
                  title="Stop sending"
                  subtle
                  action={() =>
                    aiConsentStore.update((c) => withdraw(c, f.id))
                  }
                />
              ) : (
                <AsyncButton
                  title="Allow"
                  action={() => aiConsentStore.update((c) => grant(c, f))}
                />
              )}
            </Card>
          );
        })
      )}
    </>
  );
}
