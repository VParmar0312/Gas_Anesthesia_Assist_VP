/**
 * S-004 (packet 004): the case's to-do, drawn in the fixed sections of content/caseSections.ts instead of each
 * checklist's own phase names. A section is collapsed to its progress and next item; the first one with something
 * left to tick opens by itself. An item to keep in mind has no checkbox. A suggested item (D-51) shows Accept and
 * Dismiss and cannot be ticked until accepted. Placement is presentation only: the stored items are not changed.
 */
import React from "react";
import { Button, Choice, Txt } from "../components/ui";
import { preferencesStore, useStore } from "../services/data";
import { ChecklistSection, TodoItem, provenanceOf } from "../components/flow";
import {
  Activity,
  CheckCircle2,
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
import { itemBasis } from "../content/caseBasis";
import {
  atDepth,
  DEPTH_LABEL,
  DEPTHS,
  depthNote,
  groupBySection,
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
}: {
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
}) {
  const { data: prefs } = useStore(preferencesStore);
  const depth = prefs.caseDepth ?? "full";
  // S-004: the depth filters what is drawn; the case keeps every item and the heading counts all of them (D-12).
  const { shown, rest } = atDepth(
    c.checklist.map((it, k) => ({ ...it, k })),
    depth,
  );
  const groups = groupBySection(shown);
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
          know={g.items.length - g.total}
          next={g.next}
          defaultOpen={g.section === firstOpen}
        >
          {g.items.map((it, n) => {
            // E-14: why the items below are here, printed once per run of items that share it.
            const basis = itemBasis(c, it);
            const prev = g.items[n - 1];
            const pending = !!it.suggested && !it.done;
            return (
              <React.Fragment key={it.k}>
                {!prev || itemBasis(c, prev) !== basis ? (
                  <Txt muted size={13}>
                    {basis}
                  </Txt>
                ) : null}
                <TodoItem
                  text={it.text}
                  rich={<Highlighted text={it.text} tone="slate" />}
                  from={provenanceOf({ ...it, suggested: pending })}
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
          <Txt muted size={13}>
            {depthNote(depth, rest.length)}
          </Txt>
        </>
      ) : null}
    </>
  );
}
