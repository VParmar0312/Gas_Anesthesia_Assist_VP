import React, { useState, type ReactNode } from "react";
import { Linking, Text, View } from "react-native";
import { metrics, textRoles } from "../../constants/theme";
import { sources } from "../../content/sources";
import { dateTitle, datesInWords } from "../../utils/dayTitle";
import { Accordion, Appear } from "./Appear";
import { Button } from "./Button";
import { Card } from "./Card";
import { PressableScale } from "./PressableScale";
import { Row, RowGroup } from "./Row";
import { useGlove, useTheme } from "./theme";
import { Txt } from "./Txt";
/** S-200: a source's text inside the Sources group, inset as a Row is (16 pt sides). */
const SOURCE_ROW = { paddingHorizontal: 16, paddingVertical: 12, gap: 4 } as const;
/**
 * S-200 fix (hierarchy, colour meaning): a source's link, inside its own source's block under the "Source checked" line
 * (no hairline above it, so it reads as that source's link): a pressable line at least 48 pt tall (64 in glove mode),
 * its text in the teal tint the header Back control uses (t.accent: teal is the action), the text colour only, no fill
 * and no border.
 */
function SourceLink({ url }: { url: string }) {
  const t = useTheme();
  const glove = useGlove();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => void Linking.openURL(url)}
      style={{ minHeight: glove ? metrics.gloveTarget : metrics.target, justifyContent: "center", paddingHorizontal: 16 }}
    >
      <Text style={{ ...textRoles.body, color: t.accent }}>Open authoritative source ↗</Text>
    </PressableScale>
  );
}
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
  if (row) {
    // S-200 (rule 2): open, each source is a row of the Sources row's own surface (RowGroup: a fill, no border), not a
    // card with a border and a fill under it: the bold title, the version and the checked date, then its "Open
    // authoritative source" link inside the same block (SourceLink), a hairline only between sources. Each source is
    // one direct child of RowGroup (its hairlines go between children), and each fades in as the fold did (Appear,
    // Reduce Motion respected). The words, dates and links are the body's above, unchanged.
    const opened = !open
      ? []
      : ids.length === 0
        ? [
            <Appear key="none">
              <View style={SOURCE_ROW}>
                <Txt>Arithmetic or editorial content; no external source is cited.</Txt>
              </View>
            </Appear>,
          ]
        : ids.flatMap((id) => {
            const source = sources[id];
            if (!source) return [];
            return [
              <Appear key={id}>
                <View style={source.url ? { ...SOURCE_ROW, paddingBottom: 0 } : SOURCE_ROW}>
                  <Txt bold>{source.title}</Txt>
                  <Txt>{datesInWords(source.version)}</Txt>
                  <Txt muted>
                    {source.scope}. Source checked {dateTitle(source.checked)}.
                  </Txt>
                </View>
                {source.url ? <SourceLink url={source.url} /> : null}
              </Appear>,
            ];
          });
    return (
      <RowGroup>
        <Row title="Sources" expanded={open} onPress={() => setOpen(!open)} />
        {opened}
      </RowGroup>
    );
  }
  return (
    // U2.3b (D-60): a reference fold carries no colour meaning, so slate (Accordion's default is blue).
    <Accordion title="Sources" tone="slate" icon={icon}>
      {body}
    </Accordion>
  );
}
