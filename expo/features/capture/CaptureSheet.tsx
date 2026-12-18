import React, { useEffect, useMemo, useRef, useState } from "react";
import { SAMPLE_NOTE, isSampleBuild } from "../../content/welcomeDemo";
import CaseDateBanner from "../../components/ui/CaseDateBanner";
import { CaseEditorSheet } from "../../features/CaseEditorSheet";
import { useIsFocused, useRouter, useLocalSearchParams } from "expo-router";
import {
  AsyncButton,
  Check,
  Button,
  Choice,
  Field,
  Heading,
  Notice,
  Txt,
} from "../../components/ui";
import {
  acgmeCaseStore,
  aiConsentStore,
  boardStore,
  attendingPrefsStore,
  myChecklistStore,
  templateStore,
  useStore,
  workspaceStore,
  homeSite,
  calendarSite,
} from "../../services/data";
import {
  defaultsFrom,
  draftFromTemplate,
  starterTemplates,
  staffNames,
  Template,
} from "../../content/acgme/quickLog";
import { uniqueCaseId } from "../../content/acgme/caseModel";
import { feel } from "../../services/haptics";
import { markJustCaptured } from "../caseMotion";
import {
  addMyChecklist,
  caseStaff,
  GasCase,
  confirmAsks,
  deriveStatus,
  enrichFromPlan,
  startFromPlan,
  startFromTemplate,
  startFromText,
} from "../../content/caseWorkspace";
import { checklistFor } from "../../content/caseChecklists";
import { firstDetailBuildText } from "../../content/firstDetail";
import { buildInBackground } from "../../services/caseBuild";
import { checklistsForLabel } from "../../content/boardChecklists";
import { caseSetupIndex as caseSetups } from "../../content/caseSetupIndex";
import { useServiceDay } from "../../services/useServiceDay";
import { logDay } from "../../content/serviceDay";

import type { Href } from "expo-router";
import { View } from "react-native";
import * as Clipboard from "expo-clipboard";
import AiAsk from "../AiAsk";
import {
  readCapture,
  attendingCandidates,
  type CaptureKind,
} from "./readCapture";
import { canSend, withdraw } from "../../content/aiConsent";
import { plannedForLog } from "../../content/acgme/planToCase";
import { planFromLines } from "../../content/acgme/board";
import { storeProblemText } from "../../content/storeHealth";
import { prepareBoardCase } from "../../services/boardTransfer";
import { IdentifierStrip } from "./IdentifierStrip";
import CalendarAttending from "../CalendarAttending";
import {
  applyRowStaff,
  dropRowStaff,
  rowStaffCandidates,
  rowStaffFor,
  toggleRowStaff,
  type RowStaffChoice,
} from "./boardStaff";
import { DICTATION_ENABLED } from "../../content/dictation";

const setupName = (s: string) =>
  (caseSetups.find((x) => x.id === s)?.title ?? s).replace(/: case setup$/, "");
const matchSetups = (label: string, ageBand?: string) =>
  checklistsForLabel(label, 2, ageBand).map((k) => k.setupId);

export default function CaptureSheet() {
  const { mode, into, sample } = useLocalSearchParams<{
    mode?: string;
    into?: string;
    /** S-010: "1" from Today's welcome card: the sample note is typed in, and its build stays on the phone. */
    sample?: string;
  }>();
  // D-82: dictation moves to 3.0-1; with the flag off a "dictation" link opens the paste path.
  const [dictation, setDictation] = useState(
    DICTATION_ENABLED && mode === "dictation",
  );
  const input = dictation ? "dictation" : "plan";
  const [kind, setKind] = useState<CaptureKind | undefined>(
    mode === "board" && !into ? "board" : undefined,
  );
  const [pending, setPending] = useState<"build" | "log">();
  const [attending, setAttending] = useState("");
  const [options, setOptions] = useState(false);
  const [consent, setConsent] = useState(false);
  const [skip, setSkip] = useState<number[]>([]);
  // S-034: a kept staff name belongs to one board row; see boardStaff.ts.
  const [rowStaff, setRowStaff] = useState<RowStaffChoice[]>([]);
  const [added, setAdded] = useState("");
  const { data: consents } = useStore(aiConsentStore);
  const { data: board, error: boardError } = useStore(boardStore);
  const router = useRouter();
  const { data: cases, error: logError } = useStore(acgmeCaseStore);
  const { data: saved } = useStore(templateStore);
  const { data: lists } = useStore(myChecklistStore);
  const { data: workspace, error: workspaceError } = useStore(workspaceStore);
  // S-042: the stores this sheet reads or writes, named before the first write when the phone could not read them
  // (the store keeps the raw record and refuses writes; B-20a wording, same names as services/data.ts allStores).
  const unreadable = storeProblemText(
    [
      workspaceError ? "cases" : "",
      boardError ? "planned cases (board)" : "",
      logError ? "case log" : "",
    ].filter(Boolean),
  );
  const { data: prefs } = useStore(attendingPrefsStore);
  const [text, setText] = useState(sample === "1" ? SAMPLE_NOTE : "");
  const { today, date, choice, retain } = useServiceDay();

  const d = defaultsFrom(cases, today, homeSite(), calendarSite(cases, today));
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
    if (focused && destination) router.replace(destination as Href);
  }, [destination, focused, router]);

  const staff = useMemo(
    () => [...staffNames(cases, undefined), ...caseStaff(workspace, prefs)],
    [cases, workspace, prefs],
  );
  const revision = useRef(0);
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 300);
    return () => clearTimeout(timer);
  }, [text]);
  const settings = { kind: into ? ("note" as const) : kind, dictation };
  const preview = useMemo(
    () =>
      readCapture(settled, staff, { kind: into ? "note" : kind, dictation }),
    [settled, staff, kind, dictation, into],
  );
  const shown = text === settled ? preview : undefined;
  const change = (v: string) => {
    revision.current++;
    retain();
    setText(v);
    setPending(undefined);
    setAttending("");
    setSkip([]);
    setRowStaff([]);
  };
  const taken = () =>
    new Set([
      ...cases.map((c) => c.caseId),
      ...board.map((p) => p.draft.caseId),
      ...workspace.map((c) => c.draft.caseId),
    ]);
  // A device clock can repeat, including across a date change.
  const freshId = () => {
    const base = `case-${Date.now()}`;
    const ids = new Set(workspace.map((c) => c.id));
    let id = base;
    for (let i = 2; ids.has(id); i++) id = `${base}-${i}`;
    return id;
  };
  const keep = async (first: GasCase, rest: GasCase[] = [], logNow = false) => {
    const items = [first, ...rest];
    await workspaceStore.update((current) => {
      const used = new Set(current.map((c) => c.draft.caseId));
      const ids = new Set(current.map((c) => c.id));
      for (const c of items) {
        if (used.has(c.draft.caseId) || ids.has(c.id))
          throw Error("This case label is taken. Try again.");
        used.add(c.draft.caseId);
        ids.add(c.id);
      }
      return [...items, ...current];
    });
    // U2.4 (S-078): the case is built. Felt here; the one case opened next assembles its sections once.
    feel("caseBuilt");
    if (items.length === 1) markJustCaptured(items[0].id);
    setText("");
    setSettled("");
    setDestination(
      items.length === 1
        ? `/case/${items[0].id}${logNow ? "?log=1" : ""}`
        : "/(tabs)/plan",
    );
  };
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
  const capture = async (action: "build" | "log") => {
    // A tap can beat the debounce. Always check the exact current input.
    const r = shown ?? readCapture(text, staff, settings);
    if (!text.trim()) throw Error("Enter a case first.");
    if (!shown && (r.kind === "board" || r.removed.length)) setSettled(text);
    if (r.removed.length && !pending) {
      setPending(action);
      return;
    }
    if (r.kind === "board" && !shown && !pending) {
      setPending(action);
      return;
    }
    const now = new Date();
    const id = freshId();
    const demo = isSampleBuild(sample, text);
    const { parsed } = r;
    const logNow = action === "log";
    const request = { clean: parsed.clean, parsed, staff };
    if (r.kind === "board") {
      const rows = applyRowStaff(
        r.rows,
        skip,
        rowStaff,
        rowStaffCandidates(text, staff, r),
      );
      if (!rows.length) throw Error("Choose a case or edit the board.");
      const labels = taken();
      const items = planFromLines(rows, date, d).map((p) => {
        if (labels.has(p.draft.caseId)) p.draft.caseId = uniqueCaseId(labels);
        labels.add(p.draft.caseId);
        return prepareBoardCase(p, now);
      });
      await start(() => keep(items[0], items.slice(1)));
      return;
    }
    if (!/[a-z]/i.test(parsed.clean.replace(/\[[^\]]+\]/g, "")))
      throw Error("Add a procedure or another case detail.");
    await start(async () => {
      if (into) {
        let summary = "";
        await workspaceStore.update((current) => {
          if (!current.some((c) => c.id === into))
            throw Error("The case is no longer in Plan.");
          return current.map((c) => {
            if (c.id !== into) return c;
            const local = attending
              ? { ...parsed, plan: { ...parsed.plan, attending } }
              : parsed;
            const result = enrichFromPlan(
              c,
              local,
              input,
              now,
              checklistFor,
              setupName,
            );
            summary = result.added.length
              ? `Added ${result.added.join(", ")}.`
              : "No new details.";
            return result.case;
          });
        });
        setText("");
        setSettled("");
        setAdded(summary);
        setBusy(false);
        if (!demo) buildInBackground(into, input, request, setupName);
        return;
      }
      if (r.kind === "detail" && !logNow && r.rows.length) {
        const detail = fromText(parsed.clean, id);
        if (detail) {
          const c = detail.case;
          c.draft.caseId = uniqueCaseId(taken());
          if (attending) c.draft.attending = attending;
          if (parsed.fields.ageBand) {
            c.draft.ageBand = parsed.fields.ageBand;
            c.asks = c.asks?.filter((a) => a.field !== "ageBand");
          }
          c.status = deriveStatus(c);
          await keep(c);
          const send = firstDetailBuildText(parsed.clean, staff);
          if (send && !demo) buildInBackground(id, input, send, setupName);
          return;
        }
      }
      const planned = plannedForLog(
        parsed,
        { attending },
        d,
        logNow ? logDay(today, date) : date,
        taken(),
      );
      const c = startFromPlan(
        planned.draft,
        parsed,
        input,
        id,
        now,
        checklistFor,
        setupName,
      );
      if (planned.unconfirmed?.length)
        c.asks = confirmAsks(planned.unconfirmed);
      c.status = deriveStatus(c);
      await keep(c, [], logNow);
      // S-010: the welcome sample is read on the phone only; it never goes to the case builder.
      if (!logNow && !demo) buildInBackground(id, input, request, setupName);
    });
  };
  const cancel = () => {
    if (starting.current && !added) return;
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/plan");
  };
  const isBoard = (shown?.kind ?? kind) === "board";
  const rowNames =
    isBoard && shown && pending ? rowStaffCandidates(text, staff, shown) : [];
  const featureAllowed = canSend(input, consents);
  const dictate = DICTATION_ENABLED ? (
    <Button
      title="Dictate"
      subtle
      selected={dictation}
      onPress={() => {
        change(text);
        setKind(undefined);
        setDictation(!dictation);
      }}
    />
  ) : null;
  if (consent)
    return (
      <CaseEditorSheet
        title="Suggestions"
        onCancel={() => setConsent(false)}
        dirty={false}
      >
        <AiAsk feature={input} />
        {featureAllowed ? (
          <AsyncButton
            subtle
            title="Turn off suggestions"
            action={async () => {
              await aiConsentStore.update((c) => withdraw(c, input));
            }}
          />
        ) : null}
        <Button title="Done" onPress={() => setConsent(false)} />
      </CaseEditorSheet>
    );
  if (added && into)
    return (
      <CaseEditorSheet title="Case updated" onCancel={cancel} dirty={false}>
        <Notice>{added}</Notice>
        <Button
          title="Fill the plan form from it"
          onPress={() =>
            router.replace({
              pathname: "/case-plan",
              params: { id: into, fill: "1" },
            })
          }
        />
        <Button title="Back to the case" subtle onPress={cancel} />
      </CaseEditorSheet>
    );
  return (
    <CaseEditorSheet
      title="Start a case"
      banner={<CaseDateBanner date={date} />}
      busy={busy}
      dirty={!!text.trim() || choice.value !== "Tomorrow"}
      onCancel={cancel}
    >
      {unreadable ? <Notice error>{unreadable}</Notice> : null}
      <Field
        label="Note or board"
        multiline
        autoFocus
        value={text}
        onChange={change}
      />
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <AsyncButton
          subtle
          title="Paste"
          disabled={!!text}
          action={async () => {
            const before = revision.current;
            const clip = await Clipboard.getStringAsync().catch(() => "");
            if (!clip) throw Error("Paste directly into the field.");
            if (revision.current === before && !starting.current) change(clip);
          }}
        />
        {into ? dictate : null}
      </View>
      {dictation ? <Txt>Keyboard dictation</Txt> : null}
      <Txt muted size={13}>
        {shown && text.trim() && !shown.removed.length
          ? "No identifiers found"
          : "On-device identifier check"}
      </Txt>
      {isBoard ? (
        <Button
          title="Manage board"
          subtle
          onPress={() => router.push("/board?manage=1")}
        />
      ) : (
        <Button
          title={featureAllowed ? "Suggestions allowed" : "Suggestions off"}
          subtle
          onPress={() => setConsent(true)}
        />
      )}
      {!into ? <Choice label="When" {...choice} /> : null}

      {shown && text.trim() && !into && !dictation ? (
        <Choice
          label="Read as"
          options={["detail", "note", "board"]}
          display={(v) =>
            v === "detail" ? "Few words" : v === "board" ? "Board" : "Note"
          }
          value={shown.kind}
          onChange={(v) => {
            change(text);
            setKind(v as CaptureKind);
          }}
        />
      ) : null}
      {shown?.chart?.sections.map((s) => (
        <Txt key={s.key}>
          {s.label} · {s.text}
        </Txt>
      ))}
      {isBoard && shown && text.trim() ? (
        <>
          <Heading>{shown.rows.length} cases found</Heading>
          {shown.rows.map((row, i) => (
            <Check
              key={i}
              label={[row.label, row.ageBand, row.attending]
                .filter(Boolean)
                .join(" · ")}
              checked={!skip.includes(i)}
              onPress={() => {
                if (!skip.includes(i)) setRowStaff((cs) => dropRowStaff(cs, i));
                setSkip((xs) =>
                  xs.includes(i) ? xs.filter((x) => x !== i) : [...xs, i],
                );
              }}
            />
          ))}
        </>
      ) : null}
      {pending && shown && shown.removed.length ? (
        <IdentifierStrip
          removed={shown.removed}
          clean={
            isBoard
              ? shown.rows.map((x) => x.label).join("\n")
              : shown.parsed.clean
          }
          candidates={isBoard ? [] : attendingCandidates(text, staff)}
          attending={attending}
          choose={setAttending}
          rows={
            isBoard
              ? shown.rows.flatMap((row, i) =>
                  skip.includes(i) || !rowNames[i]?.length
                    ? []
                    : [
                        {
                          row: i,
                          label: row.label,
                          names: rowNames[i],
                          chosen: rowStaffFor(
                            rowStaff,
                            i,
                            shown.rows,
                            rowNames,
                            skip,
                          ),
                        },
                      ],
                )
              : []
          }
          chooseRow={(i, name) =>
            setRowStaff((cs) =>
              toggleRowStaff(cs, i, name, shown.rows[i]?.label ?? ""),
            )
          }
        />
      ) : null}
      {/* K-35a, D-79: the calendar's attending for the case's day (an already-logged name only) as a tap, never filled;
          not on a board (each row keeps its own attending), and only once the note is read and names none (no flicker). */}
      {!isBoard && text.trim() && shown && !shown.parsed.plan.attending ? (
        <CalendarAttending
          cases={cases}
          date={
            (into && workspace.find((c) => c.id === into)?.draft.date) || date
          }
          current={attending}
          choose={setAttending}
          keepChosen
        />
      ) : null}
      {text.trim() ? (
        pending ? (
          <AsyncButton
            title="Looks right"
            disabled={busy}
            action={() => capture(pending)}
          />
        ) : (
          <>
            <AsyncButton
              title={
                into
                  ? "Add to this case"
                  : isBoard
                    ? "Build all"
                    : shown?.kind === "detail" && mode !== "plan"
                      ? "Start the case"
                      : "Build case"
              }
              disabled={busy || !text.trim()}
              action={() => capture("build")}
            />
            {!into && !isBoard ? (
              <AsyncButton
                title="Just log it"
                subtle
                disabled={busy || !text.trim()}
                action={() => capture("log")}
              />
            ) : null}
          </>
        )
      ) : (
        <Txt muted size={15}>
          Try “lap chole”.
        </Txt>
      )}
      {!into ? (
        <>
          <Button
            subtle
            title="More options"
            expanded={options}
            onPress={() => setOptions(!options)}
          />
          {options ? (
            <>
              {dictate}
              <Button
                title="Detailed plan review"
                subtle
                onPress={() => router.push("/paste-plan?fields=1")}
              />
              {!isBoard ? (
                <Button
                  title="Manage board"
                  subtle
                  onPress={() => router.push("/board?manage=1")}
                />
              ) : null}
            </>
          ) : null}
          <Heading>Or start from</Heading>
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
                      const id = freshId();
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
            Fills the ACGME fields the template holds; check them before
            logging.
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
                        ...board.map((p) => p.draft.caseId),
                      ]),
                    ),
                  };
                  await keep(
                    startFromTemplate(
                      draft,
                      `${t.title} · ${t.detail}`,
                      freshId(),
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
        </>
      ) : null}
    </CaseEditorSheet>
  );
}
