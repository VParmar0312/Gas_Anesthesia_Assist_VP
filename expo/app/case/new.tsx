/**
 * W-03: start a case from one detail — a case name, a board line, text naming the attending, a pasted plan, a dictated
 * pre-chart, a log template or one of My checklists. Text is read on this phone (identifiers dropped, D-07) and every
 * matched setup adds its checklist. Later details enrich the same case (W-04, on the case screen).
 */
import React, { useEffect, useRef, useState } from "react";
import CaseDateBanner from "../../components/ui/CaseDateBanner";
import { CaseEditorSheet } from "../../features/CaseEditorSheet";
import { useIsFocused, useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Choice,
  Field,
  Heading,
  Notice,
  Txt,
} from "../../components/ui";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  myChecklistStore,
  templateStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import {
  defaultsFrom,
  draftFromTemplate,
  starterTemplates,
  staffNames,
  Template,
} from "../../content/acgme/quickLog";
import { uniqueCaseId } from "../../content/acgme/caseModel";
import {
  addMyChecklist,
  caseStaff,
  GasCase,
  startFromTemplate,
  startFromText,
} from "../../content/caseWorkspace";
import { checklistFor } from "../../content/caseChecklists";
import { firstDetailBuildText } from "../../content/firstDetail";
import { buildInBackground } from "../../services/caseBuild";
import { checklistsForLabel } from "../../content/boardChecklists";
import { caseSetupIndex as caseSetups } from "../../content/caseSetupIndex";
import { localDate } from "../../features/QuickLog";

const tomorrow = (today: string) => {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return localDate(d);
};
const setupName = (s: string) =>
  (caseSetups.find((x) => x.id === s)?.title ?? s).replace(/: case setup$/, "");
const matchSetups = (label: string, ageBand?: string) =>
  checklistsForLabel(label, 2, ageBand).map((k) => k.setupId);

export default function NewCase() {
  const router = useRouter();
  const { data: cases } = useStore(acgmeCaseStore);
  const { data: saved } = useStore(templateStore);
  const { data: lists } = useStore(myChecklistStore);
  const { data: workspace } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const [text, setText] = useState("");
  const [when, setWhen] = useState("Tomorrow");
  const [note, setNote] = useState("");
  const today = localDate();
  const date = when === "Today" ? today : tomorrow(today);
  const d = defaultsFrom(cases, today);
  // All entry paths share this guard. A second tap can precede even the
  // first disabled render. Keep the guard until this route is replaced.
  const starting = useRef(false);
  const [busy, setBusy] = useState(false);
  const start = async (action: () => Promise<void>) => {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      starting.current = false;
      setBusy(false);
      throw error;
    }
  };
  const focused = useIsFocused();
  const [destination, setDestination] = useState<string>();
  // Never replace a crisis screen if storage settles after leaving the form.
  useEffect(() => {
    if (focused && destination) router.replace(`/case/${destination}`);
  }, [destination, focused, router]);
  const keep = async (c: GasCase) => {
    await workspaceStore.update((v) => [c, ...v]);
    setDestination(c.id);
  };
  const staff = [
    ...staffNames(cases, undefined),
    ...caseStaff(workspace, prefs),
  ];
  // Text start, shared by the field and by My checklists (whose title names the case).
  const fromText = (t: string, id: string) =>
    startFromText(
      t,
      date,
      { yearInProgram: d.yearInProgram, site: d.site },
      staff,
      id,
      new Date(),
      checklistFor,
      setupName,
      matchSetups,
    );
  const templates: Template[] = [...saved, ...starterTemplates];
  return (
    <CaseEditorSheet
      title="Start a case"
      banner={<CaseDateBanner date={date} />}
      busy={busy}
      dirty={!!text.trim() || when !== "Tomorrow"}
      onCancel={() => {
        if (starting.current) return;
        if (router.canGoBack()) router.back();
        else router.replace("/(tabs)/plan");
      }}
    >
      {note ? <Notice>{note}</Notice> : null}
      <Field
        label="Case, board line or attending"
        value={text}
        onChange={setText}
      />
      <Txt muted size={13}>
        One detail is enough, like “lap chole” or “0730 TKA spinal”. Leave out
        patient names and identifiers.
      </Txt>
      <Choice
        label="When"
        options={["Today", "Tomorrow"]}
        value={when}
        onChange={setWhen}
      />
      <AsyncButton
        title="Start the case"
        disabled={busy}
        action={() =>
          start(async () => {
            const id = `case-${Date.now()}`;
            const r = fromText(text, id);
            if (!r) throw Error("Type a case name, for example “lap chole”.");
            if (r.removed)
              setNote(
                `Removed ${r.removed} possible identifier${r.removed === 1 ? "" : "s"}.`,
              );
            await keep(r.case);
            // E-33h: suggestions follow in the background when allowed (measured first: ops/LEDGER.md E-33h); the
            // rules' case stands either way, and only de-identified text is sent.
            const send = firstDetailBuildText(text, staff);
            if (send) buildInBackground(id, "plan", send, setupName);
          })
        }
      />
      <Heading>Or start from</Heading>
      <Button
        subtle
        disabled={busy}
        title="A pasted plan"
        onPress={() => router.push("/paste-plan")}
      />
      <Button
        subtle
        disabled={busy}
        title="A dictated pre-chart"
        onPress={() => router.push("/pre-chart")}
      />
      {lists.length ? (
        <>
          <Heading>One of my checklists</Heading>
          {lists.slice(0, 8).map((l) => (
            <AsyncButton
              key={l.id}
              title={l.title}
              disabled={busy}
              action={() =>
                start(async () => {
                  const id = `case-${Date.now()}`;
                  const r = fromText(l.title, id);
                  if (!r)
                    throw Error(
                      "This list's title names no case; start from the case name, then add the list on the case.",
                    );
                  await keep(addMyChecklist(r.case, l, new Date()).case);
                })
              }
            />
          ))}
        </>
      ) : null}
      <Heading>A log template</Heading>
      <Txt muted size={13}>
        Fills the ACGME fields the template holds; check them before logging.
      </Txt>
      {templates.map((t) => (
        <AsyncButton
          key={t.id}
          title={`${t.title} · ${t.detail}`}
          disabled={busy}
          action={() =>
            start(async () => {
              const draft = {
                ...draftFromTemplate(t, { ...d, today: date }),
                caseId: uniqueCaseId(
                  new Set([
                    ...cases.map((c) => c.caseId),
                    ...workspace.map((w) => w.draft.caseId),
                  ]),
                ),
              };
              await keep(
                startFromTemplate(
                  draft,
                  `${t.title} · ${t.detail}`,
                  `case-${Date.now()}`,
                  new Date(),
                  checklistFor,
                  setupName,
                  matchSetups,
                ),
              );
            })
          }
        />
      ))}
    </CaseEditorSheet>
  );
}
