/**
 * S-047 (packet 029 §2): "Save as mine" on a case. After editing the case's checklist, one action keeps it as a new list
 * of the resident's own, or as a new version of the list it came from, tagged with the case's attending (else its
 * site). Ticks stay on the case; text is de-identified again on the phone (D-07).
 */
import React, { useState } from "react";
import { useCaseRouter } from "./usePageCase";
import { AsyncButton, Button, Field, Notice, Row } from "../../components/ui";
import { checklistFor } from "../../content/caseChecklists";
import {
  caseListIds,
  rootOf,
  saveCaseAsList,
  saveCaseAsVersion,
} from "../../content/checklistVersions";
import type { GasCase } from "../../content/caseWorkspace";
import { myChecklistStore, useStore } from "../../services/data";
import { describeFindings, type Finding } from "../../utils/deidentify";

/**
 * U3.3 third fix pass (density): "Save as mine" is a row of the case page's setup list (CaseSetupList), not an outlined
 * button of its own. The list owns whether it is open; the row and the form below the list share it, so a save still
 * closes the form and leaves the saved note and "Open it" in view, as before.
 */
export function SaveAsMineRow({
  c,
  open,
  onToggle,
}: {
  c: GasCase;
  open: boolean;
  onToggle: () => void;
}) {
  if (!c.checklist.length) return null;
  return (
    <Row
      title="Save as mine"
      label="Save as mine: this case's checklist"
      expanded={open}
      onPress={onToggle}
    />
  );
}

export function SaveAsMine({
  c,
  staff,
  open,
  setOpen,
}: {
  c: GasCase;
  staff: string[];
  /** Whether the row (SaveAsMineRow) has the form open. */
  open: boolean;
  setOpen: (v: boolean) => void;
}) {
  const router = useCaseRouter();
  const { data: lists, loaded } = useStore(myChecklistStore);
  const [name, setName] = useState<string | null>(null);
  const [saved, setSaved] = useState<{
    id: string;
    note: string;
    removed: boolean;
  } | null>(null);
  if (!c.checklist.length) return null;
  const fromId = caseListIds(c).find((id) => lists.some((l) => l.id === id));
  const from = fromId
    ? rootOf(
        lists,
        lists.find((l) => l.id === fromId)!,
      )
    : undefined;
  const tag = c.draft.attending.trim()
    ? { attending: c.draft.attending.trim() }
    : c.draft.site.trim()
      ? { site: c.draft.site.trim() }
      : null;
  const title = name ?? (c.draft.procedure?.trim() || "Case checklist");
  const done = (id: string, what: string, removed: Finding[]) => {
    setSaved({
      id,
      note: removed.length
        ? `${what} Removed before saving: ${describeFindings(removed)}.`
        : what,
      // U2.3c (D-60): the saved note is a confirmation (slate); identifiers removed before saving are a caution.
      removed: removed.length > 0,
    });
    setOpen(false);
    setName(null);
  };
  return (
    <>
      {saved ? (
        <Notice appear caution={saved.removed}>
          {saved.note}
        </Notice>
      ) : null}
      {saved ? (
        <Button
          subtle
          title="Open it"
          label="Open it in My checklists"
          onPress={() => router.push(`/my-checklists/${saved.id}`)}
        />
      ) : null}
      {open ? (
        <>
          <Field
            label="Name for the list"
            value={title}
            onChange={(v) => setName(v.slice(0, 120))}
          />
          <AsyncButton
            title="Save as a new list"
            action={async () => {
              if (!loaded) throw Error("Your lists are still loading.");
              const r = saveCaseAsList(
                c,
                title,
                staff,
                `my-${Date.now()}`,
                new Date(),
                checklistFor,
              );
              if (!r.list) throw Error("Nothing on this case to save yet.");
              const l = r.list;
              await myChecklistStore.update((v) => [l, ...v]);
              done(l.id, `Saved “${l.title}” to My checklists.`, r.removed);
            }}
          />
          {from && tag ? (
            <AsyncButton
              subtle
              title={`Save as a version of “${from.title}” for ${tag.attending ?? tag.site}`}
              action={async () => {
                if (!loaded) throw Error("Your lists are still loading.");
                const r = saveCaseAsVersion(
                  lists,
                  c,
                  tag,
                  staff,
                  `my-${Date.now()}`,
                  new Date(),
                );
                if (!r.list) throw Error("Nothing on this case to save yet.");
                const l = r.list;
                await myChecklistStore.update((v) => [l, ...v]);
                done(l.id, `Saved “${l.title}” to My checklists.`, r.removed);
              }}
            />
          ) : null}
        </>
      ) : null}
    </>
  );
}
