/**
 * D-07, D-08, D-10, D-11, S-006, S-007 F16: the Log tab's shortcuts (U3.5 split them out of features/QuickLog.tsx).
 * The usual case for today's rotation, the last case again (× N copies at once), the resident's own templates and the
 * starter templates. A tap opens the confirm sheet; press and hold on one of the resident's own templates logs a complete
 * one at once.
 */
import React, { useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { Accordion, Button, Row, RowGroup, Txt } from "../../components/ui";
import { PAGE_SIDES, useFactLines } from "../../components/ui/useFactLines";
import { scaledIconSize } from "../../components/ui/Icon";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import type { Template } from "../../content/acgme/quickLog";
import { TALLY_CAP } from "./tally";
import { summary } from "./caseLine";

/** What the shortcut copies, after its name; nothing more for a case that was given no category, type, age or class. */
const named = (name: string, c: AcgmeCase) => [name, summary(c)].filter(Boolean).join(" · ");

export function Shortcuts({
  loaded,
  busy,
  rotation,
  usual,
  last,
  tally,
  setTally,
  own,
  orderedTemplates,
  startUsual,
  startLast,
  startTemplate,
  holdTemplate,
  removeTemplate,
  saveLastTemplate,
}: {
  loaded: boolean;
  busy: boolean;
  rotation?: { name: string; service: string };
  usual?: AcgmeCase;
  last?: AcgmeCase;
  tally: number;
  setTally: (n: number) => void;
  own: Template[];
  orderedTemplates: Template[];
  startUsual: () => void;
  /** With tally > 1 this logs the copies at once; otherwise it opens the sheet with the last case copied. */
  startLast: () => void;
  /** `own`: one of the resident's templates; the line under the shortcuts clears. */
  startTemplate: (t: Template, own?: boolean) => void;
  holdTemplate: (t: Template) => void;
  removeTemplate: (t: Template) => void;
  /** U3.5: Save as template left the save receipt (a toast holds Undo and one action); it keeps the last case here. */
  saveLastTemplate: () => void;
}) {
  const [copiesOpen, setCopiesOpen] = useState(false);
  // C2.R (S-863 item 10): what the row copies breaks between two facts; it is spoken as one line. Beside it stand the row's
  // sides (32), its chevron and their gap (12).
  const { fontScale } = useWindowDimensions();
  const factLines = useFactLines(PAGE_SIDES + 44 + scaledIconSize(20, fontScale));
  const lastTitle = last ? named(tally > 1 ? `Log ${tally} like last case` : "Same as last case", last) : "";
  // U3.5 design fix (rule 2): the templates are one horizontal row of chips each on the page background, not a wall of
  // wrapped pills under a second label. The resident's own templates
  // are their own row above the starters, so no label is needed to tell them apart. Playwright and VoiceOver reach a
  // chip past the edge by scrolling the row.
  const ownRow =
    own.length > 0 ? (
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        accessibilityLabel="Your templates"
        style={chipScroll}
        contentContainerStyle={chipRow}
      >
        {own.map((t) => (
          <Button
            key={t.id}
            title={t.title}
            subtle
            disabled={!loaded}
            hint="Tap to check the case before saving; press and hold to log it now."
            onLongPress={() => holdTemplate(t)}
            onPress={() => startTemplate(t, true)}
          />
        ))}
      </ScrollView>
    ) : null;
  const starterRow = (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator={false}
      accessibilityLabel="Templates"
      style={chipScroll}
      contentContainerStyle={chipRow}
    >
      {orderedTemplates.map((t) => (
        <Button
          key={t.id}
          title={t.title}
          subtle
          disabled={!loaded}
          // S-436: a starter never holds an ASA class or age, so a hold opens the case too.
          hint="Opens the case to answer the ASA class and age, then save."
          onLongPress={() => holdTemplate(t)}
          onPress={() => startTemplate(t)}
        />
      ))}
    </ScrollView>
  );
  return (
    <>
      {rotation && (
        <Txt
          muted
          role="secondary"
        >{`On ${rotation.name} (${rotation.service})`}</Txt>
      )}
      {usual && (
        // U3.5: secondary, so Log a case stays the Log tab's one filled button.
        <Button
          title={named(`Usual for ${rotation?.name}`, usual)}
          subtle
          disabled={!loaded}
          onPress={startUsual}
        />
      )}
      {last ? (
        // U1.6b (rule 2): the last case and its copy count are two rows of one surface with a hairline between, not
        // two boxes; the template chip rows follow on the page background.
        <RowGroup>
          <Row
            title={factLines(lastTitle)}
            label={lastTitle}
            hint={
              tally > 1
                ? `Logs ${tally} copies of the last case now; Undo removes all of them.`
                : undefined
            }
            disabled={!loaded || busy}
            onPress={startLast}
          />
          {/* A value cell: the count and a chevron; a tap opens the choice of 1 to TALLY_CAP in place. */}
          <Row
            title="Copies of the last case"
            value={`× ${tally}`}
            expanded={copiesOpen}
            label={`Copies of the last case: ${tally}`}
            hint={copiesOpen ? "Closes the choice." : `Opens a choice of 1 to ${TALLY_CAP} copies.`}
            onPress={() => setCopiesOpen((open) => !open)}
          />
          {copiesOpen ? (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 8,
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}
            >
              {Array.from({ length: TALLY_CAP }, (_, i) => i + 1).map((n) => (
                <Button
                  key={n}
                  title={`${n}`}
                  label={`${n} ${n === 1 ? "copy" : "copies"}`}
                  subtle
                  selected={n === tally}
                  onPress={() => {
                    setTally(n);
                    setCopiesOpen(false);
                  }}
                />
              ))}
            </View>
          ) : null}
        </RowGroup>
      ) : null}
      {/* U3.5 critic fix (rule 2): the chip rows sit on the page background with their own chip borders, not inside
          the rows' filled surface (no box in a box). */}
      {ownRow}
      {starterRow}
      {own.length > 0 && (
        <Accordion title="Manage your templates" tone="slate">
          {own.map((t) => (
            <Button
              key={t.id}
              title={`Remove ${t.title}`}
              subtle
              onPress={() => removeTemplate(t)}
            />
          ))}
        </Accordion>
      )}
      {last ? (
        <Button
          title="Save the last case as a template"
          subtle
          disabled={!loaded || busy}
          onPress={saveLastTemplate}
        />
      ) : null}
    </>
  );
}

/** S-886 (7): a chip row scrolls to the screen's edges, over the page's sides. */
const chipScroll = { marginHorizontal: -PAGE_SIDES / 2 } as const;
/** A chip row on the page: the page's own side inset, so the first chip lines up with the label above it. */
const chipRow = { gap: 8, paddingVertical: 4, paddingHorizontal: PAGE_SIDES / 2 } as const;
