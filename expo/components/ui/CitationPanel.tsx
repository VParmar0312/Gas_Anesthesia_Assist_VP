import React, { type ReactNode } from "react";
import { Linking } from "react-native";
import { sources, contentVersion } from "../../content/sources";
import { Accordion } from "./Appear";
import { Button } from "./Button";
import { Card } from "./Card";
import { Txt } from "./Txt";
export function CitationPanel({
  ids,
  icon,
}: {
  ids: string[];
  /**
   * U2.3b (S-077, D-60): where a page tells its folds apart by icon (the drug page), it passes Sources one too.
   * The glyph comes from the caller: this file cannot import ./clinical, which imports the kit index.
   */
  icon?: ReactNode;
}) {
  return (
    // U2.3b (D-60): a reference fold carries no colour meaning, so slate (Accordion's default is blue).
    <Accordion title="Sources" tone="slate" icon={icon}>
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
