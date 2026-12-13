/**
 * S-004 (packet 004): the case's to-do, drawn in the fixed sections of content/caseSections.ts instead of each
 * checklist's own phase names. A section is collapsed to its progress and next item; the first one with something
 * left to tick opens by itself. An item to keep in mind has no checkbox. A suggested item (D-51) shows Accept and
 * Dismiss and cannot be ticked until accepted. Placement is presentation only: the stored items are not changed.
 */
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import type { CaseView } from "./case/caseView";
import { Button, Choice, Txt, useTheme } from "../components/ui";
import { preferencesStore, useStore } from "../services/data";
import { ChecklistSection, TodoItem } from "../components/flow";
import {
  Activity,
  CheckCircle2,
  Info,
  ClipboardList,
  HeartPulse,
  Layers,
  NotebookPen,
  ShieldAlert,
  Syringe,
  User,
  Wind,
  Zap,
  type LucideIcon,
} from "../components/ui/icons";
import { basisParts, itemBasis } from "../content/caseBasis";
import {
  DEPTH_LABEL,
  DEPTHS,
  depthNote,
  hasCheckbox,
  type Depth,
  type TodoSection,
} from "../content/caseSections";
import {
  acceptCaseItem,
  removeCaseItem,
  toggleCaseItem,
  type GasCase,
} from "../content/caseWorkspace";
import { Highlighted } from "./CaseChecklist";

const ICON: Record<TodoSection, LucideIcon> = {
  preop: ClipboardList,
  room: Layers,
  airway: Wind,
  drugs: Syringe,
  lines: Activity,
  blocks: Zap,
  conduct: HeartPulse,
  attending: User,
  watch: ShieldAlert,
  postop: CheckCircle2,
  other: NotebookPen,
};

export function CaseSections({
  c,
  save,
  view,
}: {
  view: CaseView;
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
}) {
  const { data: prefs } = useStore(preferencesStore);
  const depth = prefs.caseDepth ?? "full";
  const [choosing, setChoosing] = useState(false);
  // S-004: the depth filters what is drawn; the case keeps every item and the heading counts all of them (D-12).
  const { groups, rest } = view;
  const firstOpen = groups.find((g) => g.done < g.total)?.section;
  return (
    <>
      {groups.map((g) => (
        <ChecklistSection
          // Remounts when the first unfinished section changes, so finishing a section opens the next one.
          key={`${g.section}-${g.section === firstOpen}`}
          title={g.title}
          icon={ICON[g.section]}
          done={g.done}
          total={g.total}
          know={g.items.filter((i) => !hasCheckbox(i)).length}
          next={g.next}
          defaultOpen={g.section === firstOpen}
        >
          {g.items.map((it, n) => {
            // E-14: why the items below are here, printed once per run of items that share it.
            const basis = itemBasis(c, it);
            const prev = g.items[n - 1];

            return (
              <React.Fragment key={it.k}>
                {!prev || itemBasis(c, prev) !== basis ? (
                  <BasisLine basis={basis} />
                ) : null}
                <TodoItem
                  text={it.text}
                  rich={<Highlighted text={it.text} tone="slate" />}
                  from={it.provenance}
                  kind={hasCheckbox(it) ? "do" : "know"}
                  checked={it.done}
                  onToggle={() =>
                    void save((x) => toggleCaseItem(x, it.k, new Date()))
                  }
                  onAccept={() =>
                    void save((x) => acceptCaseItem(x, it.k, new Date()))
                  }
                  onDismiss={() =>
                    void save((x) => removeCaseItem(x, it.k, new Date()))
                  }
                />
                {it.source === "mine" ? (
                  <Button
                    subtle
                    title={`Remove “${it.text.slice(0, 40)}”`}
                    onPress={() =>
                      void save((x) => removeCaseItem(x, it.k, new Date()))
                    }
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </ChecklistSection>
      ))}
      {c.checklist.length ? (
        <>
          <Button
            subtle
            title={`Checklist depth · ${DEPTH_LABEL[depth]}`}
            expanded={choosing}
            onPress={() => setChoosing(!choosing)}
          />
          {choosing ? (
            <Choice
              label="Checklist depth"
              options={DEPTHS}
              value={depth}
              display={(d) => DEPTH_LABEL[d as Depth]}
              onChange={(d) =>
                void preferencesStore.update((v) => ({
                  ...v,
                  caseDepth: d as Depth,
                }))
              }
            />
          ) : null}
          <Txt muted size={13}>
            {depthNote(depth, rest.length)}
          </Txt>
        </>
      ) : null}
    </>
  );
}

/** S-051: the source line under a run of items; citations open from ⓘ (basisParts, content/caseBasis.ts). */
function BasisLine({ basis }: { basis: string }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const { short, more } = basisParts(basis);
  if (!more)
    return (
      <Txt muted size={13}>
        {basis}
      </Txt>
    );
  return (
    <View style={{ gap: 2 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`${short}. Sources`}
        accessibilityHint={open ? "Hides the sources" : "Shows the sources"}
        onPress={() => setOpen(!open)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 44,
        }}
      >
        <Txt muted size={13}>
          {short}
        </Txt>
        <Info size={16} color={t.muted} strokeWidth={2} />
      </Pressable>
      {open ? (
        <Txt muted size={12}>
          {more}
        </Txt>
      ) : null}
    </View>
  );
}
