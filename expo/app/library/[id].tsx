import Labs from "../../features/Labs";
import AcidBase from "../../features/AcidBase";
import DrugDetail from "../../features/DrugDetail";
import { drugReferences } from "../../content/drugs";
import { Panel } from "../../components/ui/clinical";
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
  AsyncButton,
  CitationPanel,
} from "../../components/ui";
import {
  preferencesStore,
  useStore,
  toggleFavorite,
} from "../../services/data";
import { EntryRow } from "../../features/Discovery";
import BlockImages from "../../features/BlockImages";
import { imagesForBlock } from "../../content/blockImages";
import { blocksForSetup } from "../../content/setupBlocks";
import { checklistFor } from "../../content/caseChecklists";
import CaseChecklistView from "../../features/CaseChecklist";
export default function Detail() {
  const { id: asked } = useLocalSearchParams<{ id: string }>();
  // M-06: the six September procedure cards now open their Jaffe setups.
  const id = procedureRedirects[asked] ?? asked;
  const entry = catalog.find((e) => e.id === id);
  const checklist = checklistFor(id);
  const { data: p } = useStore(preferencesStore);
  const [mode, setMode] = useState(p.mode);
  const drug = drugReferences.find((d) => `drug-${d.id}` === id);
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
        subtitle="One screen per topic, built from Gas's cited pages"
        back
      >
        {catalog
          .filter((e) => cheatSheets.some((c) => c.id === e.id))
          .map((e) => (
            <EntryRow entry={e} key={e.id} />
          ))}
      </Screen>
    );
  if (!entry)
    return (
      <Screen title="Reference unavailable" back>
        <Txt>Search the library for the current title.</Txt>
      </Screen>
    );
  return (
    <Screen title={entry.title} subtitle={entry.summary} back>
      <AsyncButton
        title={
          p.favorites.includes(entry.id)
            ? "★ Remove favorite"
            : "☆ Save favorite"
        }
        action={() => toggleFavorite(entry.id)}
      />
      <Choice
        label="Reading depth"
        value={mode}
        options={["quick", "learn"]}
        onChange={(v) => setMode(v as "quick" | "learn")}
      />
      {images && <BlockImages set={images} />}
      {sheet && (
        <Panel title="At a glance" tone="blue">
          {sheet.rows.map((r) => (
            <React.Fragment key={r.label}>
              <Txt bold size={15}>
                {r.label}
              </Txt>
              <Txt size={15}>{r.value}</Txt>
            </React.Fragment>
          ))}
        </Panel>
      )}
      {checklist ? <CaseChecklistView key={id} list={checklist} /> : null}
      {checklist ? <Heading>Case setup in detail</Heading> : null}
      {[
        ...(sheet ? [] : entry.quick),
        ...(mode === "learn" ? entry.learn : []),
      ].map((s) => (
        <Panel
          key={s.title}
          title={s.title}
          tone={entry.kind === "procedure" ? "teal" : "blue"}
        >
          <Txt>{s.body}</Txt>
        </Panel>
      ))}
      {blocks && (
        <Panel
          title={`Blocks for this surgery: ${blocks.category}`}
          tone="green"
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
      {entry.related
        .map((id) => catalog.find((e) => e.id === id))
        .filter((e) => !!e)
        .map((e) => (
          <EntryRow key={e.id} entry={e} />
        ))}
      <CitationPanel ids={entry.sources} />
    </Screen>
  );
}
