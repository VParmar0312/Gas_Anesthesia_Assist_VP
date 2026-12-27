import React, { useState, type PropsWithChildren, type ReactNode } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import type { DrugReference } from "../content/drugs";
import type { Drug } from "../content/appstore/types";
import { categoryIcon, categoryTone, rowFill, textRoles, type Tone } from "../constants/theme";
import {
  Screen,
  Txt,
  Choice,
  Notice,
  CitationPanel,
  Heading,
  useDoseRoom,
  usePageWidth,
  useTheme,
} from "../components/ui";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { useBoldText } from "../components/ui/useBoldText";
import { PAGE_SIDES, useFactLines } from "../components/ui/useFactLines";
import { capAt, useRoleProps, useRoleStyle } from "../components/ui/Txt";
import { useMeasuredRoom } from "../components/ui/useMeasuredRoom";
import { Panel, PanelRows, SymbolGlyph, type SymbolName } from "../components/ui/clinical";
import { NumberChip } from "../components/flow/NumberChip";
import { preferencesStore, useStore } from "../services/data";
import { AddToCase } from "./case/AddToCase";
import { DoseToNotes } from "./case/DoseToNotes";
import { catalog, type Entry } from "../content/catalog";
import { wordFitCap } from "../content/toolLive";
import { RelatedRow, RelatedRows } from "./Discovery";
import { bodyLines } from "../content/bodyLines";
import { CITE_KEY } from "../content/citeLabel";
import { Highlighted } from "./CaseChecklist";
import { EntryNoteCard, NoteIcon, useNoteItem } from "./EntryNote";
import { FavoriteIcon, FavoriteRefused, useStarItem } from "./FavoriteIcon";
import { DoseForWeight } from "./DoseForWeight";
import { DoseLine, DoseRows } from "./DoseLine";
import { chipLineIn, drugPage } from "./drugPage";
import { lineShare, slashLines, textWidth } from "../utils/factLines";
import { doseChipSpan, keepPlain, openDoses, spokenIfOpened, type DoseChip } from "../utils/highlight";

/**
 * U2.8c (S-080, W-14a): a body drawn as its lines (content/bodyLines.ts), each whole: never clamped (D-91) and never
 * folded (rule 14). Numbers with units take the numeral role and never split from their units.
 * A dose chip cut from the body is drawn in place of its span, in the line that holds it, and the line runs on after it;
 * that line's own words are then its spoken label (Highlighted), so a screen reader still reads the amount.
 * `dose`: the body is a dose itself (S-148).
 */
function Body({ text, chip, dose }: { text: string; chip?: { of: DoseChip; view: ReactNode }; dose?: boolean }) {
  const lines = bodyLines(text);
  const at = chip ? chipLineIn(lines, chip.of) : -1;
  return (
    <View style={{ gap: 8 }}>
      {lines.map((l, i) => {
        const span = i === at ? doseChipSpan(l) : null;
        return (
          <Highlighted
            key={i}
            tone="slate"
            numeral={dose ? "dose" : "amounts"}
            text={span ? span.after : l}
            accessibilityLabel={span ? l : undefined}
            // U2.8c fix: the words before the chip go through the same parts as the rest of the line.
            lead={span ? span.before : undefined}
            before={span ? chip?.view : undefined}
          />
        );
      })}
    </View>
  );
}

/**
 * s5-a (U5.1): a textbook note's title ("Gas follows: 200 mcg/kg/min for rate"). From AX1 its dose breaks only where a
 * dose may (openDoses); as a plain line it was cut as "mcg/kg/mi" / "n" on an iPhone SE. On the phone it is spoken as
 * written, without the break marks.
 */
function NoteTitle({ text }: { text: string }) {
  const t = useTheme();
  const { fontSize } = textRoles.cardTitle;
  // C1.3: at accessibility sizes the line is the width this title was laid out in (useMeasuredRoom).
  // S-830: the title is semibold, so its ratios, ranges and units are measured at 600 (textWeight).
  const [room, onLayout] = useMeasuredRoom({ ...useDoseRoom(fontSize, fontSize), textWeight: "600" });
  const style = useRoleStyle("cardTitle");
  const props = useRoleProps("cardTitle");
  return (
    <Text
      {...props}
      onLayout={onLayout}
      accessibilityLabel={Platform.OS === "web" ? undefined : spokenIfOpened(text, room)}
      style={[style, { color: t.text }]}
    >
      {keepPlain(openDoses(text, room), room)}
    </Text>
  );
}

/** D-86: where a dose comes from, in a few words, right under it; the full references are under Sources. */
function Cite({ line }: { line: string | null }) {
  return line ? (
    <Txt role="secondary" muted>
      {line}
    </Txt>
  ) : null;
}

/**
 * U2.8c fix (critic, density): the page's sections drawn as one surface, not a panel each: a section is a row (below),
 * with a hairline between rows (PanelRows), so there is no filled header over a one-line body and no card in a card.
 * Every row is open (rule 14).
 */
function Sections({ children }: PropsWithChildren) {
  const t = useTheme();
  return (
    <View style={{ borderRadius: 22, backgroundColor: t.surface, overflow: "hidden" }}>
      <PanelRows inset={16}>{children}</PanelRows>
    </View>
  );
}

/** What a section title's column leaves of the page: the page's own sides (40) and the row's padding (32). */
const TITLE_SIDES = 72;

/**
 * One section of the surface: its glyph in its tone (slate; Contraindications amber with the caution icon, D-60) and
 * its title in the cardTitle role, read as a header; its lines and source line beneath. The glyph is hidden from
 * screen readers. S-716: at the large text sizes the glyph stands above the title, as a Notice's does, and the title grows
 * no further than its longest word fits ("Contraindications" ran out of the card).
 */
function SectionRow({
  title,
  tone,
  icon,
  children,
}: PropsWithChildren<{ title: string; tone: Tone; icon: SymbolName }>) {
  const t = useTheme(),
    titleStyle = useRoleStyle("cardTitle"),
    titleProps = useRoleProps("cardTitle"),
    stacked = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE,
    fits = wordFitCap([title], usePageWidth() - TITLE_SIDES, textRoles.cardTitle.fontSize),
    capProps = stacked && fits ? capAt(Math.min(fits, titleProps.maxFontSizeMultiplier ?? fits)) : titleProps;
  return (
    <View style={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: stacked ? "column" : "row", alignItems: stacked ? "flex-start" : "center", gap: 8 }}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
          <SymbolGlyph icon={icon} tone={tone} />
        </View>
        <Text accessibilityRole="header" {...capProps} style={{ ...titleStyle, color: t.text, ...(stacked ? null : rowFill) }}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

/**
 * C2.P (papercuts-c2r 12): the line under the title, broken only between two facts or before a slash (utils/factLines.ts),
 * for the page's room and the drawn size as useFactLines has them.
 */
function useSubtitleLines(): (line: string) => string {
  const { fontScale } = useWindowDimensions();
  const factLines = useFactLines();
  const room = usePageWidth() - PAGE_SIDES;
  const size = textRoles.body.fontSize * fontScale;
  const share = useBoldText() ? 1 : lineShare(size);
  return (line) => factLines(slashLines(line, room, (text) => textWidth(text, size) * share));
}

/**
 * U2.8c (S-080): one layout for every drug page. A refurbished page (drug-N) and a v1.0.0 monograph page (rx-…, routed
 * here by app/library/[id].tsx with its own monograph) are drawn from features/drugPage.ts: the dose first, its caution,
 * the actions on it, then every section open.
 */
export default function DrugDetail(
  props: { drug: DrugReference } | { entry: Entry; v1: Drug },
) {
  const { data: p } = useStore(preferencesStore),
    // W-13: follow the saved depth (loaded after the first render) until the reader picks a view.
    [picked, setMode] = useState<"quick" | "learn">(),
    mode = picked ?? p.mode;
  const subtitleLines = useSubtitleLines();
  const page = drugPage(props),
    { id, v1, chip } = page,
    // S-054: what Add dose to notes copies, word for word; its warning is the standing caution.
    drug = page.dose,
    tone = categoryTone(page.category),
    comparesDose = [page.v1Cite, page.contraindications?.cite, ...page.sections.map((s) => s.cite)].some((c) =>
      c?.startsWith("Checked against"),
    );
  // U2.8c (04 §5.13): the chip is the line's first dose with the route as the line gives it ("0.2–0.3 mg/kg IV"). It is
  // drawn in place of the span it was cut from, inside the line, so the amount shows once and every word around it stays.
  const chipView = chip ? (
    <NumberChip
      testID="dose-chip"
      value={chip.value}
      unit={chip.unit}
      route={chip.route}
    />
  ) : null;
  const barActions = [useNoteItem(id), useStarItem(id)];
  const doseIcon = categoryIcon(page.category, "pill");
  const doses = (
    <>
      {/* U2.8c: the label's amount, unit and route as given (never computed) in a chip; words before the amount
          ("approximately") stay plain text beside it, unchanged, in one line of text so both share a baseline (S-153: DoseLine). */}
      {page.labelRows.map((d) => (
        <View key={d.population} style={{ gap: 8 }}>
          {/* C2.R (S-863 item 21): the words are the label's; "ASA" and its class are only drawn as one piece. */}
          <Txt role="cardTitle">{d.text.replace(/\bASA (?=[IV]+\b)/g, "ASA\u00a0")}</Txt>
          <DoseLine
            text={`${d.amount} ${d.unit} ${d.route}`}
            noHero
            chip={<NumberChip testID="dose-chip" value={d.value} unit={d.unit} route={d.route} />}
          />
          <Txt>{d.titration}</Txt>
          {mode === "learn" && (
            <Txt role="secondary" muted>
              {d.formulation} · {d.indication} · Weight basis:{" "}
              {d.weightBasis}. Label §{d.sourceSection}.
            </Txt>
          )}
        </View>
      ))}
      {page.labelDose ? (
        <Body
          text={page.labelDose}
          chip={page.chipOn === "label" && chip ? { of: chip, view: chipView } : undefined}
        />
      ) : null}
      {/* D-86: the label or guideline text names the page's own recorded source. */}
      <Cite line={page.labelCite} />
      {v1 && (
        <View style={{ gap: 8 }}>
          {/* U1.6b (rule 3): v1.dose verbatim as one flowing line; only its first number is the hero. U2.8c: on a page
              with any chip the chip is the one focal number, so the line draws no hero (its numbers stay numerals),
              and a chip cut from this line is drawn in place of its span. S-361: a page in the ROW_STARTS table draws
              the same words as one row per use, the chip in the row that holds it. */}
          {page.rows ? (
            <DoseRows
              rows={page.rows}
              noHero={page.labelRows.length > 0 || page.chipOn !== null}
              chip={chipView}
              chipRow={page.chipOn === "v1" && chip ? chipLineIn(page.rows, chip) : -1}
            />
          ) : (
            <DoseLine
              text={v1.dose}
              noHero={page.labelRows.length > 0 || page.chipOn !== null}
              chip={page.chipOn === "v1" ? chipView : undefined}
            />
          )}
          {/* S-098: behind the doseForWeight flag (off): nothing is drawn unless it is on. */}
          <DoseForWeight page={page} />
          {v1.maxDose ? (
            <View style={{ gap: 4 }}>
              <Txt role="cardTitle">Maximum dose</Txt>
              <Body text={v1.maxDose} />
            </View>
          ) : null}
          {/* D-86: the source of this dose and its maximum, in a few words. */}
          <Cite line={page.v1Cite} />
        </View>
      )}
      {page.labelRows.length > 0 && (
        <Txt role="secondary" muted>
          Induction only. Maintenance, MAC and ICU sedation have separate
          label instructions. No universal regimen or cap is supplied.
        </Txt>
      )}
    </>
  );
  return (
    <Screen
      title={page.name}
      back
      actions={
        <>
          <NoteIcon entryId={id} />
          <FavoriteIcon id={id} />
        </>
      }
      barActions={barActions}
    >
      {/* C2.P (papercuts-c2r 12): the line under the title, drawn where Screen draws a subtitle, with no dot or slash left at
          a line's end. Drawn so only; the phone speaks the page's own words. */}
      {page.subtitle ? (
        <View accessible={Platform.OS !== "web"} accessibilityLabel={Platform.OS === "web" ? undefined : page.subtitle}>
          <Txt muted>{subtitleLines(page.subtitle)}</Txt>
        </View>
      ) : null}
      <FavoriteRefused id={id} />
      {/* S-153: a page with no context line has no band that names one: its dose is a row like the sections below. */}
      {page.scope ? (
        <Panel title="Dosing context" subtitle={page.scope} tone={tone} icon={doseIcon}>
          {doses}
        </Panel>
      ) : (
        <Sections>
          <SectionRow title="Dose" tone={tone} icon={doseIcon}>
            {doses}
          </SectionRow>
        </Sections>
      )}
      {/* U2.3 (D-60): a standing caution, not an error or a crisis: the amber notice, no alert role. */}
      {drug.warning ? (
        <Notice caution icon={<SymbolGlyph icon="caution" tone="amber" />}>
          {drug.warning}
        </Notice>
      ) : null}
      {/* U2.8c fix (critic, hierarchy): an rx page's only caution, its Contraindications in the v1.0.0 words, sits here,
          where a drug-N page's standing caution is: right under the dose, before Add to case. */}
      {page.contraindications ? (
        <Sections>
          <SectionRow
            title={page.contraindications.title}
            tone={page.contraindications.tone}
            icon={page.contraindications.icon}
          >
            <Body text={page.contraindications.text} />
            <Cite line={page.contraindications.cite} />
          </SectionRow>
        </Sections>
      ) : null}
      {/* U2.8c: Add to case sits right under the dose and its caution; Dose to case notes stays at the page end, so the
          first screen has one action bar, not two look-alike bars stacked. */}
      <AddToCase entry={{ id, title: drug.name, kind: "drug" }} />
      {/* B-31: the resident's own note on this page; the note icon in the bar opens it. */}
      <EntryNoteCard key={`note-${id}`} entryId={id} />
      {/* S-008 (packet 008): the dose comes first; the View choice follows it, and only where In-depth adds the label
          metadata lines (U2.8c: a page without them has nothing for it to change). Y-03: the same name and words as
          the setup pages' View choice (M-11). */}
      {page.depth && (
        <Choice
          label="View"
          options={["Quick", "In-depth"]}
          value={mode === "learn" ? "In-depth" : "Quick"}
          onChange={(v) => setMode(v === "In-depth" ? "learn" : "quick")}
        />
      )}
      {/* U2.8c (rule 14): every section is open in both views, Mechanism too (fix: each Mechanism is one line its glance
          repeated, so a fold hid nothing). The page's one fold is Sources (CitationPanel), one fold style. U2.8c fix
          (critic, density): the sections, the textbooks and the context are rows of one surface, not a panel each. */}
      {(page.sections.length > 0 || page.textbooks.length > 0 || !!page.context) && (
        <Sections>
          {page.sections.map((s) => (
            <SectionRow key={s.key} title={s.title} tone={s.tone} icon={s.icon}>
              <Body text={s.text} dose={/^Pediatric/.test(s.title)} />
              <Cite line={s.cite} />
              {mode === "learn" && s.fact && (
                <Txt role="secondary" muted>
                  {s.fact.formulation} · {s.fact.route} · {s.fact.context}. Label §
                  {s.fact.sourceSection}; checked {s.fact.checked}.
                </Txt>
              )}
            </SectionRow>
          ))}
          {page.textbooks.length > 0 && (
            <SectionRow title="What the textbooks say" tone="slate" icon="textbook">
              {page.textbooks.map((t) => (
                <View key={t.title} style={{ gap: 4 }}>
                  <NoteTitle text={t.title} />
                  <Body text={t.body} />
                </View>
              ))}
            </SectionRow>
          )}
          {page.context ? (
            <SectionRow title="Why the context matters" tone="slate" icon="book">
              <Body text={page.context} />
            </SectionRow>
          ) : null}
        </Sections>
      )}
      <DoseToNotes drug={drug} />
      {page.related.length > 0 && <Heading>Related references</Heading>}
      <RelatedRows>
        {page.related
          .map((r) => catalog.find((e) => e.id === r))
          .filter((e) => !!e)
          .map((e) => (
            <RelatedRow key={e.id} entry={e} />
          ))}
      </RelatedRows>
      {/* S-149: what the two line openings mean, only where the second one is used. */}
      {comparesDose ? <Cite line={CITE_KEY} /> : null}
      <CitationPanel
        ids={page.sources}
        icon={<SymbolGlyph icon="plan" tone="slate" />}
      />
    </Screen>
  );
}
