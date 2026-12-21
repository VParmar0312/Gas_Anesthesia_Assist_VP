import React, { useState, type ReactNode } from "react";
import { Linking, View } from "react-native";
import { sources } from "../../content/sources";
import { dateTitle, datesInWords } from "../../utils/dayTitle";
import { Accordion, Appear } from "./Appear";
import { Button } from "./Button";
import { Card } from "./Card";
import { Row, RowGroup } from "./Row";
import { Txt } from "./Txt";
export function CitationPanel({
  ids,
  icon,
  row = false,
}: {
  ids: string[];
  /**
   * U2.3b (S-077, D-60): where a page tells its folds apart by icon (the drug page), it passes Sources one too.
   * The glyph comes from the caller: this file cannot import ./clinical, which imports the kit index.
   */
  icon?: ReactNode;
  /**
   * U4.5 fix (native feel): a grouped disclosure row (RowGroup's one surface, "Sources" with a trailing chevron that
   * points down when closed and up when open) in place of the +/− fold. The crisis protocol page.
   */
  row?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // U4.5 fix (copy, rule 8): no build label ("Content 2026.09.26-rc2") on an everyday screen (About keeps it), and every
  // date in words ("Source checked 24 Sep 2026", "effective 26 May 2025"); the stored source text is unchanged.
  const body = (
    <>
      {ids.length === 0 && (
        <Txt>Arithmetic or editorial content; no external source is cited.</Txt>
      )}
      {ids.map((id) => {
        const source = sources[id];
        return source ? (
          <Card key={id}>
            <Txt bold>{source.title}</Txt>
            <Txt>{datesInWords(source.version)}</Txt>
            <Txt muted>
              {source.scope}. Source checked {dateTitle(source.checked)}.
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
    </>
  );
  if (row)
    return (
      <View style={{ gap: 8 }}>
        <RowGroup>
          <Row title="Sources" expanded={open} onPress={() => setOpen(!open)} />
        </RowGroup>
        {open && (
          <Appear>
            <View style={{ gap: 8 }}>{body}</View>
          </Appear>
        )}
      </View>
    );
  return (
    // U2.3b (D-60): a reference fold carries no colour meaning, so slate (Accordion's default is blue).
    <Accordion title="Sources" tone="slate" icon={icon}>
      {body}
    </Accordion>
  );
}
