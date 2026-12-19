import React, { useState } from "react";
import { View } from "react-native";
import { DrugReference } from "../content/drugs";
import {
  drugDetails,
  DrugSection,
  propofolDoses,
} from "../content/drugDetails";
import { categoryIcon, categoryTone, Tone } from "../constants/theme";
import {
  Screen,
  Txt,
  Choice,
  Notice,
  Accordion,
  CitationPanel,
  Heading,
} from "../components/ui";
import {
  Panel,
  Badge,
  SymbolGlyph,
  SymbolName,
} from "../components/ui/clinical";
import { preferencesStore, useStore } from "../services/data";
import { AddToCase } from "./case/AddToCase";
import { DoseToNotes } from "./case/DoseToNotes";
import { catalog } from "../content/catalog";
import { EntryRow } from "./Discovery";
import { checkedDrugs as allDrugs, drugCheckFor } from "../content/drugChecks";
import { doseCiteLine } from "../content/citeLabel";
import { agentKey } from "../content/appstore/library";
import { FavoriteIcon } from "./FavoriteIcon";
import { DoseLine } from "./DoseLine";
const sections: {
  id: DrugSection;
  title: string;
  tone: Tone;
  icon: SymbolName;
}[] = [
  // U2.3b (S-077, D-60): every drug section is slate and told apart by its icon; only Contraindications is amber.
  { id: "mechanism", title: "Mechanism", tone: "slate", icon: "mechanism" },
  { id: "onset", title: "Onset", tone: "slate", icon: "clock" },
  { id: "duration", title: "Duration & recovery", tone: "slate", icon: "clock" },
  {
    id: "contraindications",
    title: "Contraindications",
    // U2.3 (S-077, D-60): a caution, not a crisis; rose is only crisis or destructive.
    tone: "amber",
    icon: "caution",
  },
  {
    id: "interactions",
    title: "Key interactions",
    // U2.3 fix 2 (D-60): on a drug page amber is only a caution (Contraindications and the standing notice).
    tone: "slate",
    icon: "layers",
  },
  {
    id: "effects",
    title: "Hemodynamic & respiratory effects",
    tone: "slate",
    icon: "heart",
  },
  { id: "pediatrics", title: "Pediatric context", tone: "slate", icon: "baby" },
  {
    id: "preparation",
    title: "Preparation & administration",
    tone: "slate",
    icon: "check",
  },
  { id: "monitoring", title: "Monitoring", tone: "slate", icon: "activity" },
  {
    id: "specialPopulations",
    title: "Pregnancy, lactation & organ function",
    tone: "slate",
    // U2.3b (D-60): the folds are told apart by icon, not colour, so each has its own; pearls keep the book.
    icon: "person",
  },
  { id: "pearls", title: "Clinical pearls", tone: "slate", icon: "book" },
];
export default function DrugDetail({ drug }: { drug: DrugReference }) {
  const { data: p } = useStore(preferencesStore),
    // W-13: follow the saved depth (loaded after the first render) until the reader picks a view.
    [picked, setMode] = useState<"quick" | "learn">(),
    mode = picked ?? p.mode;
  const id = `drug-${drug.id}`,
    tone = categoryTone(drug.category),
    facts = drugDetails[drug.id] ?? {},
    // Gas v1.0.0 monograph for the same agent (D-12: shown wherever no reconciled fact exists).
    v1 = allDrugs.find(
      (d) =>
        agentKey(d.name) === agentKey(drug.name) &&
        d.category !== "Analgesic" &&
        !d.name.includes("(IV)"),
    ),
    check = v1 ? drugCheckFor(v1.name) : undefined,
    v1Text: Record<string, string | undefined> = {
      mechanism: v1?.mechanism,
      onset: v1?.onset,
      duration: v1?.duration,
      contraindications: v1?.contraindications,
      interactions: v1?.interactions,
      pediatrics: v1?.pediatricDose,
      pearls: v1?.notes,
    };
  return (
    <Screen
      title={drug.name}
      subtitle={drug.aliases.join(" · ")}
      back
      actions={<FavoriteIcon id={id} />}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Badge label={drug.category} tone={tone} />
      </View>
      <Panel
        title="Dosing context"
        subtitle={drug.scope}
        tone={tone}
        icon={categoryIcon(drug.category, "pill")}
      >
        {drug.id === "1" ? (
          propofolDoses.map((d) => (
            <View key={d.population} style={{ gap: 8 }}>
              <Txt bold>{d.text}</Txt>
              <DoseLine text={`${d.amount} ${d.unit} · ${d.route}`} />
              <Txt size={15}>{d.titration}</Txt>
              {mode === "learn" && (
                <Txt muted size={13}>
                  {d.formulation} · {d.indication} · Weight basis:{" "}
                  {d.weightBasis}. Label §{d.sourceSection}.
                </Txt>
              )}
            </View>
          ))
        ) : (
          <Txt>{drug.dose}</Txt>
        )}
        {v1 && (
          <View style={{ gap: 4 }}>
            {/* U1.6b (rule 3): v1.dose verbatim as one flowing line; only its first number is the hero. */}
            <DoseLine text={v1.dose} />
            {v1.maxDose && <Txt size={15}>Maximum: {v1.maxDose}</Txt>}
            {/* D-86: where the dose comes from, in a few words; the full references are under Sources. */}
            {doseCiteLine(check) && (
              <Txt muted size={13}>
                {doseCiteLine(check)}
              </Txt>
            )}
          </View>
        )}
        {drug.id === "1" && (
          <Txt muted size={13}>
            Induction only. Maintenance, MAC and ICU sedation have separate
            label instructions. No universal regimen or cap is supplied.
          </Txt>
        )}
      </Panel>
      {/* U2.3 (D-60): a standing caution, not an error or a crisis: the amber notice, no alert role. */}
      <Notice caution icon={<SymbolGlyph icon="caution" tone="amber" />}>
        {drug.warning}
      </Notice>
      {/* S-008 (packet 008): the dose comes first; the View choice follows it. Y-03: the same name and words as the setup pages' View choice (M-11). */}
      <Choice
        label="View"
        options={["Quick", "In-depth"]}
        value={mode === "learn" ? "In-depth" : "Quick"}
        onChange={(v) => setMode(v === "In-depth" ? "learn" : "quick")}
      />
      {sections.map((section, i) => {
        const fact = facts[section.id],
          fallback = v1Text[section.id];
        if (!fact && !fallback) return null;
        const body = (
          <>
            <Txt>{fact?.text ?? fallback}</Txt>
            {mode === "learn" && fact && (
              <Txt muted size={12}>
                {fact.formulation} · {fact.route} · {fact.context}. Label §
                {fact.sourceSection}; checked {fact.checked}. Source
                reconciliation only.
              </Txt>
            )}
          </>
        );
        return i < 3 ? (
          <Panel
            key={section.id}
            title={section.title}
            tone={section.tone}
            icon={section.icon}
          >
            {body}
          </Panel>
        ) : (
          <Accordion
            key={section.id}
            title={section.title}
            tone={section.tone}
            icon={<SymbolGlyph icon={section.icon} tone={section.tone} />}
          >
            {body}
          </Accordion>
        );
      })}
      {check && (
        <Accordion
          title="What the textbooks say"
          tone="slate"
          icon={<SymbolGlyph icon="textbook" tone="slate" />}
        >
          {check.textbook.map((t) => (
            <View key={t.title} style={{ gap: 2 }}>
              <Txt bold size={15}>
                {t.title}
              </Txt>
              <Txt size={15}>{t.body}</Txt>
            </View>
          ))}
        </Accordion>
      )}
      {mode === "learn" && (
        <Panel title="Why the context matters" tone="slate" icon="book">
          <Txt>{drug.learn}</Txt>
        </Panel>
      )}
      <AddToCase entry={{ id, title: drug.name, kind: "drug" }} />
      <DoseToNotes drug={drug} />
      <Heading>Related references</Heading>
      {drug.related
        .map((id) => catalog.find((e) => e.id === id))
        .filter((e) => !!e)
        .map((e) => (
          <EntryRow key={e.id} entry={e} />
        ))}
      <CitationPanel
        ids={[drug.source, ...(check?.sources ?? [])]}
        icon={<SymbolGlyph icon="list" tone="slate" />}
      />
    </Screen>
  );
}
