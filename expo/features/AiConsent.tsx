/**
 * E-05: the AI features section of Preferences. Lists each feature's disclosure (what is sent, where, what is kept) and
 * asks for an explicit yes or no; nothing is on by default, and a yes can be withdrawn at any time. When no feature may
 * ask yet (none live, or the provider facts not verified), it says plainly that nothing is sent.
 */
import React from "react";
import { View } from "react-native";
import { Button, Card, Heading, Notice, Txt } from "../components/ui";
import { aiConsentStore, useStore } from "../services/data";
import {
  AI_FEATURES,
  askableFeatures,
  canSend,
  grant,
  withdraw,
} from "../content/aiConsent";

export default function AiConsent() {
  const { data: consents } = useStore(aiConsentStore);
  const askable = askableFeatures();
  return (
    <>
      <Heading>AI features</Heading>
      {askable.length === 0 ? (
        <Notice>
          {`Nothing you type, paste or dictate is sent to an AI service in this version. Gas reads plans on this phone. Before any feature sends text, it will ask you here, feature by feature: ${AI_FEATURES.map((f) => f.title.toLowerCase()).join(", ")}.`}
        </Notice>
      ) : (
        askable.map((f) => {
          const on = canSend(f.id, consents);
          return (
            <Card key={f.id} tone={on ? "teal" : "blue"}>
              <Txt bold>{`${f.title}: ${on ? "allowed" : "not allowed"}`}</Txt>
              <View style={{ gap: 4 }}>
                <Txt size={15}>{`What is sent: ${f.sends}`}</Txt>
                <Txt size={15}>{`Where it goes: ${f.to}`}</Txt>
                <Txt size={15}>{`What is kept: ${f.kept}`}</Txt>
              </View>
              {on ? (
                <Button
                  title="Stop sending"
                  subtle
                  onPress={() =>
                    void aiConsentStore.update((c) => withdraw(c, f.id))
                  }
                />
              ) : (
                <Button
                  title="Allow"
                  onPress={() => void aiConsentStore.update((c) => grant(c, f))}
                />
              )}
            </Card>
          );
        })
      )}
    </>
  );
}
