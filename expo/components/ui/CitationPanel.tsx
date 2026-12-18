import React from "react";
import { Linking } from "react-native";
import { sources, contentVersion } from "../../content/sources";
import { Accordion } from "./Appear";
import { Button } from "./Button";
import { Card } from "./Card";
import { Txt } from "./Txt";
export function CitationPanel({ ids }: { ids: string[] }) {
  return (
    <Accordion title="Sources">
      <Txt muted>Content {contentVersion}.</Txt>
      {ids.length === 0 && (
        <Txt>Arithmetic or editorial content; no external source is cited.</Txt>
      )}
      {ids.map((id) => {
        const source = sources[id];
        return source ? (
          <Card key={id}>
            <Txt bold>{source.title}</Txt>
            <Txt>{source.version}</Txt>
            <Txt muted>
              {source.scope}. Source checked {source.checked}.
            </Txt>
            {source.url ? (
              <Button
                title="Open authoritative source ↗"
                subtle
                onPress={() => void Linking.openURL(source.url)}
              />
            ) : null}
          </Card>
        ) : null;
      })}
    </Accordion>
  );
}
