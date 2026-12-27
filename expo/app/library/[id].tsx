import Labs from "../../features/Labs";
import AcidBase from "../../features/AcidBase";
import DrugDetail from "../../features/DrugDetail";
import { AddToCase, AfterAddToCase } from "../../features/case/AddToCase";
import { drugReferences } from "../../content/drugs";
import { checkedDrugs } from "../../content/drugChecks";
import { Panel, PanelRows } from "../../components/ui/clinical";
import { useAtOnce } from "../../features/useAtOnce";
import Anticoagulation from "../../features/Anticoagulation";
import React, { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import {
  catalog,
  cheatSheets,
  procedureRedirects,
} from "../../content/catalog";
import {
  Screen,
  Txt,
  Heading,
  Choice,
  CitationPanel,
  usePageWidth,
} from "../../components/ui";
import {
  preferencesStore,
  sectionStateStore,
  useStore,
} from "../../services/data";
import {
  pageType,
  sectionOpen,
  setSectionOpen,
} from "../../content/sectionState";
import { EntryRow, RelatedRow, RelatedRows } from "../../features/Discovery";
import BlockImages from "../../features/BlockImages";
import { imagesForBlock } from "../../content/blockImages";
import { blocksForSetup } from "../../content/setupBlocks";
import { checklistFor } from "../../content/caseChecklists";
import CaseChecklistView, { Highlighted } from "../../features/CaseChecklist";
import type { Tone, TypeSize } from "../../constants/theme";
import { sectionStyle } from "../../content/sectionStyle";
import { View } from "react-native";
import { asPoint, bodyLines, keyPoints } from "../../content/bodyLines";
import { EntryNoteCard, NoteIcon, useNoteItem } from "../../features/EntryNote";
import { FavoriteIcon, FavoriteRefused, useStarItem } from "../../features/FavoriteIcon";
import { setupGlanceChips, type SetupGlance } from "../../content/setupGlance";
import { NumberChip } from "../../components/flow/NumberChip";
import { QuickLine } from "../../features/QuickLine";
import { SearchLibraryButton } from "../../features/SearchLibraryButton";

/**
 * W-14: a body shows as its lines (content/bodyLines.ts), each with a gap, so no line runs into the next; doses and
 * numbers with units stand out in the panel's colour (number chips, utils/highlight.ts), as on case checklists.
 */
/** U2.8c fix 5: the field label before a glance value; blood loss names itself in its basis ("No blood loss"). */
const GLANCE_LABEL: Partial<Record<keyof SetupGlance, string>> = { position: "Position", duration: "Duration" };

/** S-727: what a panel leaves its text, so that a long number ("1,000,000") is drawn whole: the page's sides and the panel's take 72. */
const usePanelColumn = () => usePageWidth() - 72;

function BodyText({
  body,
  size = 16,
  tone,
  quick = false,
}: {
  body: string;
  size?: TypeSize;
  tone: Tone;
  /** D-91: Quick view draws each line to three lines with a visible More (features/QuickLine.tsx). */
  quick?: boolean;
}) {
  const lines = bodyLines(body);
  const Line = quick ? QuickLine : Highlighted;
  const column = usePanelColumn();
  if (lines.length < 2) return <Line text={body} tone={tone} size={size} column={column} />;
  return (
    <View style={{ gap: 8 }}>
      {lines.map((l, i) => (
        <Line key={i} text={l} tone={tone} size={size} column={column} />
      ))}
    </View>
  );
}

export default function Detail() {
  const { id: asked } = useLocalSearchParams<{ id: string }>();
  const column = usePanelColumn();
  // M-06: the six September procedure cards now open their Jaffe setups.
  const id = procedureRedirects[asked] ?? asked;
  const entry = catalog.find((e) => e.id === id);
  const checklist = checklistFor(id);
  const tools = (entry?.related ?? [])
    .map((r) => catalog.find((e) => e.id === r))
    .filter((e): e is NonNullable<typeof e> => !!e && e.kind === "tool");
  const { data: p } = useStore(preferencesStore);
  const [sections, showSections] = useAtOnce(useStore(sectionStateStore).data);
  // W-13: follow the saved depth (which loads after the first render) until the reader picks a view on this page.
  const [picked, setMode] = useState<"quick" | "learn">();
  const mode = picked ?? p.mode;
  const drug = drugReferences.find((d) => `drug-${d.id}` === id);
  const barActions = [useNoteItem(id), useStarItem(id)];
  const images = imagesForBlock(id);
  const blocks = blocksForSetup(id);
  const sheet = cheatSheets.find((c) => c.id === id);
  if (drug) return <DrugDetail key={id} drug={drug} />;
  if (id === "labs") return <Labs />;
  if (id === "abg") return <AcidBase />;
  if (id === "anticoag") return <Anticoagulation />;
  if (id === "cheat-sheets")
    return (
      <Screen
        title="Cheat sheets"
        back
      >
        {catalog
          .filter((e) => cheatSheets.some((c) => c.id === e.id))
          .map((e) => (
            <EntryRow entry={e} key={e.id} />
          ))}
      </Screen>
    );
  // U2.8c (S-080): a v1.0.0 monograph page opens on the drug layout with its own monograph, found by title; a page
  // with no monograph of that title keeps the library layout, so every section of it still shows (D-12).
  const rxV1 = entry?.id.startsWith("rx-")
    ? checkedDrugs.find((d) => d.name === entry.title)
    : undefined;
  if (entry && rxV1) return <DrugDetail key={id} entry={entry} v1={rxV1} />;
  if (!entry)
    return (
      <Screen title="Reference unavailable" back>
        <Txt>Search the library for the current title.</Txt>
        <SearchLibraryButton />
      </Screen>
    );
  const points = keyPoints(entry.summary);
  const glance = setupGlanceChips(entry.id);
  // D-78 (S-008, packet 008 "first content within 160 px"): the first content sits directly under the title block,
  // so the Quick / In-depth choice follows it, as on drug pages (features/DrugDetail.tsx): after the block images, the
  // cheat sheet, the setup's tools, the checklist when a setup has no tools, or the first section.
  const sectionsShown =
    !checklist &&
    (sheet ? 0 : entry.quick.length) +
      (mode === "learn" ? entry.learn.length : 0) >
      0;
  const viewAt = images
    ? "top"
    : sheet
      ? "sheet"
      : checklist
        ? tools.length
          ? "tools"
          : "checklist"
        : sectionsShown
          ? "firstSection"
          : "top";
  const viewChoice = (
    <Choice
      label="View"
      value={mode === "learn" ? "In-depth" : "Quick"}
      options={["Quick", "In-depth"]}
      onChange={(v) => setMode(v === "In-depth" ? "learn" : "quick")}
    />
  );
  return (
    <Screen
      title={entry.title}
      subtitle={points ? undefined : entry.summary}
      back
      actions={
        <>
          <NoteIcon entryId={entry.id} />
          <FavoriteIcon id={entry.id} />
        </>
      }
      barActions={barActions}
    >
      <FavoriteRefused id={entry.id} />
      {/* M-12 (03 §5, tier 1 of a case setup): position and blood loss cut verbatim from the setup's own text. U2.8c fix 5
          (critic, Hierarchy 3): each value follows its field label ("Position  Supine"), so the row reads as a labelled
          fact and not as a second heading; blood loss already carries its basis. C2.3: the row had
          the 4-pt padding of the boxed chip it replaced; with no band on the tools panel, the facts, the action when a
          case is open, the tools and the View choice stand 28 pt apart (12 and the page's own 16), which takes the band's
          room: with a case open the choice starts 2 pt under the fold of an iPhone SE (D-77, surface-budget). */}
      {glance.length ? (
        <View
          accessibilityLabel="At a glance"
          style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: 12 }}
        >
          {glance.map((c) => (
            <NumberChip key={c.field} label={GLANCE_LABEL[c.field]} value={c.value} basis={c.basis} />
          ))}
        </View>
      ) : null}
      {points && (
        <Panel title="Key points" tone="slate" icon="note">
          <BodyText
            body={points.map((l) => `• ${asPoint(l)}`).join("\n")}
            tone="slate"
          />
        </Panel>
      )}
      <AddToCase entry={entry} />
      {/* B-31: the resident's own note on this page. */}
      <EntryNoteCard key={`note-${entry.id}`} entryId={entry.id} />
      {/* M-11: setup pages offer Quick (summary, checklist, tools) and In-depth (sources and every Jaffe section);
          Y-03: every library page uses the same name and words. */}
      {/* S-008 (packet 008): block pages open on the image, credit line included (D-10). */}
      {images && <BlockImages set={images} />}
      {viewAt === "top" && viewChoice}
      {sheet && (
        <Panel title="At a glance" tone="slate" icon="watch">
          {sheet.rows.map((r) => (
            <React.Fragment key={r.label}>
              <Txt bold role="body">
                {r.label}
              </Txt>
              <BodyText body={r.value} size={15} tone="slate" />
            </React.Fragment>
          ))}
        </Panel>
      )}
      {viewAt === "sheet" && viewChoice}
      {checklist && tools.length ? (
        <AfterAddToCase>
          <Panel
            title="Calculators and tools for this case"
            tone="slate"
            icon="calculator"
          >
            <PanelRows bleed={16}>
              {tools.map((e) => (
                <EntryRow key={e.id} entry={e} flat />
              ))}
            </PanelRows>
          </Panel>
        </AfterAddToCase>
      ) : null}
      {viewAt === "tools" && <View style={{ marginTop: 12 }}>{viewChoice}</View>}
      {checklist ? (
        <CaseChecklistView
          key={id}
          list={checklist}
          title={entry.title.replace(/: case setup$/, "")}
          mode={mode}
        />
      ) : null}
      {viewAt === "checklist" && viewChoice}
      {checklist && mode === "learn" ? (
        <Heading>Case setup in detail</Heading>
      ) : null}
      {checklist
        ? mode === "learn"
          ? [...entry.quick, ...entry.learn].map((s) => {
              const st = sectionStyle(s.title);
              return (
                <Panel
                  key={s.title}
                  title={s.title}
                  subtitle={st.tag}
                  tone={st.tone}
                  icon={st.icon}
                >
                  <Highlighted text={s.body} tone={st.tone} column={column} />
                </Panel>
              );
            })
          : null
        : [
            ...(sheet ? [] : entry.quick),
            ...(mode === "learn" ? entry.learn : []),
          ].map((s, i) => (
            <React.Fragment key={s.title}>
              {/* S-008 (03 §5 rule 1): Quick view opens on the first section; the others start closed, each
                  showing its first line. In-depth shows every section open, as the reader asked for depth. */}
              <Panel
                title={s.title}
                tone="slate"
                collapsible={mode !== "learn" && i > 0}
                glance={bodyLines(s.body)[0]}
                // S-008 rule 2: open state remembered per page type (content/sectionState.ts), not per page.
                open={sectionOpen(sections, pageType(entry), s.title, i)}
                onToggle={(o) =>
                  showSections(
                    setSectionOpen(sections, pageType(entry), s.title, o),
                    sectionStateStore.update((st) =>
                      setSectionOpen(st, pageType(entry), s.title, o),
                    ),
                  )
                }
              >
                <BodyText
                  body={s.body}
                  tone="slate"
                  quick={mode !== "learn"}
                />
              </Panel>
              {/* D-78: the View choice follows the first section, so the first content sits under the title. */}
              {i === 0 && viewAt === "firstSection" && viewChoice}
            </React.Fragment>
          ))}
      {blocks && (
        <Panel
          title={`Blocks for this surgery: ${blocks.category}`}
          tone="slate"
          icon="drugs"
        >
          {blocks.options.map((o) => {
            const block = catalog.find((e) => e.id === o.blockId);
            return block ? (
              <React.Fragment key={o.blockId}>
                <EntryRow entry={block} />
                <Txt muted>{o.why}</Txt>
              </React.Fragment>
            ) : null;
          })}
          <Txt muted>
            Candidate blocks from the block selection tool; choose with the
            surgeon and the patient. Sources are on each block page.
          </Txt>
        </Panel>
      )}
      <Heading>Related resources</Heading>
      <RelatedRows>
        {entry.related
          .map((id) => catalog.find((e) => e.id === id))
          .filter((e) => !!e)
          .map((e) => (
            <RelatedRow key={e.id} entry={e} />
          ))}
      </RelatedRows>
      <CitationPanel ids={entry.sources} />
    </Screen>
  );
}
