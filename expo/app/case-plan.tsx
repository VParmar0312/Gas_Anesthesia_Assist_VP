/**
 * W-07: the plan form inside a case. Sections in the Capnolog order with chips and notes; drug chips come from Gas's
 * drug library and the resident's own; a section's drugs can be saved as a set and reused. Typing "." and a word in a
 * note offers one of My checklists and adds it to the case. Saving keeps the case's "Your plan" items in step with the
 * form. Typed text is de-identified on this phone before it is kept (D-07).
 */
import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Card,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../components/ui";
import { useLoadingHold } from "../components/ui/useLoadingHold";
import {
  acgmeCaseStore,
  acgmeSpellingStore,
  aiConsentStore,
  attendingPrefsStore,
  drugSetStore,
  myChecklistStore,
  phraseStore,
  planTemplateStore,
  useStore,
  workspaceStore,
} from "../services/data";
import {
  addCustomChip,
  applyDrugSet,
  applyPlanTemplate,
  cleanForm,
  dotMatches,
  dotQuery,
  emptyPlanForm,
  insertPhrase,
  phraseMatches,
  planFormBuildText,
  savePhrase,
  PLAN_SECTIONS,
  PlanForm,
  PlanSection,
  PlanSectionId,
  saveDrugSet,
  savePlanTemplate,
  sectionChips,
  stripDot,
  toggleChip,
} from "../content/planForm";
import {
  addMyChecklist,
  applyPlanForm,
  caseStaff,
  PLAN_FORM_SOURCE,
  removeItems,
  GasCase,
} from "../content/caseWorkspace";
import { caseDiff } from "../content/caseName";
import { staffNames } from "../content/acgme/quickLog";
import { parsePlanText } from "../content/acgme/parsePlan";
import { canSend } from "../content/aiConsent";
import { buildInBackground, setupTitleOf } from "../services/caseBuild";
import AiAsk from "../features/AiAsk";
import { describeTaken, type Taken } from "../content/planCheck";
import { deidentify } from "../utils/deidentify";
import { dayTitleIn } from "../utils/dayTitle";
import { localDate } from "../content/serviceDay";
import {
  applyFill,
  fillFromPlanText,
  sentenceRedundant,
} from "../content/planFormFill";
import { prefsFor } from "../content/attendingPrefs";
import { CaseNotHere, StoreHealth } from "../features/StoreHealth";
import { DICTATION_ENABLED } from "../content/dictation";
import { counted } from "../utils/counted";

/** What a fill switched on, in words ("Induction: Propofol, Rocuronium; Destination: PACU"). */
/** U2.3c (D-60): a message that says identifiers were removed is a caution (amber, with its icon); others are slate. */
const REMOVED_ON_PHONE = "Removed on this phone: ";

function fillNote(added: Partial<Record<PlanSectionId, string[]>>): string {
  const said = PLAN_SECTIONS.filter((s) => added[s.id]?.length)
    .map((s) => `${s.title}: ${added[s.id]!.join(", ")}`)
    .join("; ");
  return said
    ? `Filled from your plan: ${said}. Check them, then save.`
    : "Your plan names no library drug or destination that is not already here.";
}

export default function CasePlan() {
  // W-08: `fill=1` arrives from a pasted or dictated plan just added to the case; the form fills once, unsaved.
  const { id, fill } = useLocalSearchParams<{ id: string; fill?: string }>();
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const ready = useLoadingHold(loaded);
  const { data: logged } = useStore(acgmeCaseStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const { data: lists } = useStore(myChecklistStore);
  const { data: sets } = useStore(drugSetStore);
  const { data: templates } = useStore(planTemplateStore);
  const { data: phrases } = useStore(phraseStore);
  const { data: consents } = useStore(aiConsentStore);
  const [phName, setPhName] = useState("");
  const [phText, setPhText] = useState("");
  const [tplName, setTplName] = useState("");
  const c = cases.find((x) => x.id === id);
  const [form, setForm] = useState<PlanForm>();
  const [notes, setNotes] = useState<Partial<Record<PlanSectionId, string>>>();
  const [own, setOwn] = useState<Partial<Record<PlanSectionId, string>>>({});
  const [setName, setSetName] = useState<
    Partial<Record<PlanSectionId, string>>
  >({});
  const [message, setMessage] = useState("");
  const filled = useRef(false);
  useEffect(() => {
    if (fill !== "1" || filled.current || !c?.planText) return;
    filled.current = true;
    const r = applyFill(
      c.planForm ?? emptyPlanForm(new Date()),
      fillFromPlanText(c.planText),
      new Date(),
    );
    setForm(r.form);
    setMessage(fillNote(r.added));
  }, [fill, c]);
  if (!c || !ready)
    return (
      <Screen title="Plan" back>
        {error ? (
          <StoreHealth />
        ) : (
          <CaseNotHere loaded={ready} />
        )}
      </Screen>
    );
  const diff = caseDiff(c, cases);
  const f = form ?? c.planForm ?? emptyPlanForm(new Date());
  const theirs = prefsFor(prefs, c.draft.attending, pairs);
  // W-07c: the plan's own sentences that the saved form now says in full (ticked ones are never offered).
  const saved = c.planForm;
  const repeats = saved
    ? c.checklist
        .map((it, k) => ({ it, k }))
        .filter(
          ({ it }) =>
            it.from === "plan" &&
            it.source !== PLAN_FORM_SOURCE &&
            !it.done &&
            sentenceRedundant(it.text, saved),
        )
    : [];
  const fillFromPlan = () => {
    // W-07: on-device rules (content/planFormFill.ts); the text was de-identified when it was pasted or dictated.
    const r = applyFill(f, fillFromPlanText(c.planText ?? ""), new Date());
    setForm(r.form);
    setMessage(fillNote(r.added));
  };
  const typed = notes ?? { ...(c.planForm?.notes ?? {}) };
  const staff = [...staffNames(logged, c.draft), ...caseStaff(cases, prefs)];
  const saveCase = (g: (x: GasCase) => GasCase) =>
    workspaceStore.update((v) => v.map((x) => (x.id === c.id ? g(x) : x)));
  /** The form with the notes as they stand in the fields. A drug section shows no note, so it keeps the one it has. */
  const withTyped = (g: PlanForm): PlanForm => ({
    ...g,
    notes: {
      ...g.notes,
      ...Object.fromEntries(PLAN_SECTIONS.flatMap((s) => (s.drugs ? [] : [[s.id, typed[s.id] ?? ""]]))),
    },
  });
  const removedLine = (found: Taken[]) =>
    found.length ? ` ${REMOVED_ON_PHONE}${describeTaken(found)}.` : "";

  const section = (s: PlanSection) => {
    const on = new Set((f.chips[s.id] ?? []).map((x) => x.toLowerCase()));
    const note = typed[s.id] ?? "";
    const q = dotQuery(note);
    const offers = q ? dotMatches(q, lists) : [];
    const said = q ? phraseMatches(q, phrases) : [];
    const mySets = sets.filter((x) => x.section === s.id);
    return (
      <Card key={s.id}>
        <Heading>{s.title}</Heading>
        <Txt muted role="secondary">
          {s.hint}
        </Txt>
        {sectionChips(f, s.id).length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {sectionChips(f, s.id).map((chip) => (
              <Button
                key={chip}
                subtle
                title={chip}
                label={`${s.title}: ${chip}`}
                selected={on.has(chip.toLowerCase())}
                onPress={() => setForm(toggleChip(f, s.id, chip, new Date()))}
              />
            ))}
          </View>
        ) : null}
        {s.drugs ? (
          <>
            {mySets.map((set) => (
              <Button
                key={set.id}
                subtle
                title={`Use my set: ${set.name}`}
                onPress={() => setForm(applyDrugSet(f, set, new Date()))}
              />
            ))}
            <Field
              label={`Add a drug to ${s.title}`}
              value={own[s.id] ?? ""}
              onChange={(v) => setOwn({ ...own, [s.id]: v })}
            />
            <Button
              subtle
              title="Add"
              label={`Add to ${s.title}`}
              onPress={() => {
                const r = addCustomChip(
                  f,
                  s.id,
                  own[s.id] ?? "",
                  staff,
                  new Date(),
                );
                setForm(r.form);
                setOwn({ ...own, [s.id]: "" });
                setMessage(removedLine(r.removed).trim());
              }}
            />
            {(f.chips[s.id] ?? []).length ? (
              <>
                <Field
                  label="Save these as a set named"
                  value={setName[s.id] ?? ""}
                  onChange={(v) => setSetName({ ...setName, [s.id]: v })}
                />
                <AsyncButton
                  title="Save the set"
                  action={async () => {
                    let ok = false;
                    await drugSetStore.update((all) => {
                      const r = saveDrugSet(
                        all,
                        setName[s.id] ?? "",
                        s.id,
                        f.chips[s.id] ?? [],
                        staff,
                        `set-${Date.now()}`,
                        new Date(),
                      );
                      ok = r.saved;
                      return r.all;
                    });
                    if (!ok) throw Error("Name the set first.");
                    setSetName({ ...setName, [s.id]: "" });
                    setMessage(`Saved the ${s.title} set.`);
                  }}
                />
              </>
            ) : null}
          </>
        ) : (
          <Field
            label={s.id === "notes" ? "Your notes" : `${s.title} note`}
            value={note}
            onChange={(v) => setNotes({ ...typed, [s.id]: v })}
            multiline
          />
        )}
        {said.map((p) => (
          <Button
            key={p.id}
            subtle
            title={`Insert .${p.key}: ${p.text.slice(0, 40)}${p.text.length > 40 ? "…" : ""}`}
            onPress={() =>
              setNotes({ ...typed, [s.id]: insertPhrase(note, p) })
            }
          />
        ))}
        {offers.map((l) => (
          <AsyncButton
            key={l.id}
            title={`Add my checklist “${l.title}”`}
            action={async () => {
              let n = 0;
              await saveCase((x) => {
                const r = addMyChecklist(x, l, new Date());
                n = r.added;
                return r.case;
              });
              setNotes({ ...typed, [s.id]: stripDot(note) });
              setMessage(
                n
                  ? `Added ${counted(n, "item")} from “${l.title}” to the case.`
                  : `Everything in “${l.title}” is already on the case.`,
              );
            }}
          />
        ))}
      </Card>
    );
  };

  const save = async () => {
    const now = new Date();
    const { form: next, removed: found } = cleanForm(withTyped(f), staff, now);
    let added = 0;
    let removed = 0;
    await saveCase((x) => {
      const r = applyPlanForm(x, next, now);
      added = r.added;
      removed = r.removed;
      return r.case;
    });
    // E-33g: a changed plan asks the case builder for suggestions in the background, as a pasted plan does (E-33e);
    // nothing is sent unless the resident allowed it (mayBuild), and an unchanged save sends nothing.
    const text = added || removed ? planFormBuildText(next) : null;
    // The server refuses a text with "Last, First" in it, and "Precedex, Toradol" on a line reads so (S-741).
    const sent = text && deidentify(text, staff).clean;
    if (sent)
      buildInBackground(
        c.id,
        "plan",
        { clean: sent, staff, parsed: parsePlanText(sent, staff) },
        setupTitleOf,
      );
    setForm(next);
    setNotes({ ...next.notes });
    setMessage(
      `Plan saved: ${added} added to the checklist${removed ? `, ${removed} removed` : ""}.${removedLine(found)}`,
    );
  };

  // Unsaved edits are named above Save so leaving the screen is never a silent loss.
  const dirty =
    JSON.stringify(f.chips) !== JSON.stringify(c.planForm?.chips ?? {}) ||
    PLAN_SECTIONS.some(
      (s) =>
        !s.drugs &&
        (typed[s.id] ?? "").trim() !== (c.planForm?.notes[s.id] ?? ""),
    );
  return (
    <Screen
      title="Plan"
      subtitle={`${c.draft.procedure ?? "Case"} · ${dayTitleIn(c.draft.date, localDate())}${diff ? ` · ${diff}` : ""}`}
      back
    >
      {message ? <Notice caution={message.includes(REMOVED_ON_PHONE)}>{message}</Notice> : null}
      <Txt muted role="secondary">
        {canSend("plan", consents)
          ? "No names, dates of birth or record numbers; anything that looks like one is removed on this phone when you save, before the plan is sent for suggestions."
          : "No names, dates of birth or record numbers; anything that looks like one is removed on this phone when you save."}
      </Txt>
      <AiAsk feature="plan" />
      {theirs ? (
        <Card>
          <Heading>{`${theirs.name} asks`}</Heading>
          {theirs.items.map((i, k) => (
            <Txt key={k}>{`• ${i}`}</Txt>
          ))}
        </Card>
      ) : null}
      {c.planText ? (
        <Button
          subtle
          title={
            // D-82: no dictation in 2.0.
            DICTATION_ENABLED
              ? "Fill from your pasted or dictated plan"
              : "Fill from your pasted plan"
          }
          onPress={fillFromPlan}
        />
      ) : null}
      {templates.length ? <Heading>Start from my template</Heading> : null}
      {templates.map((tpl) => (
        <Button
          key={tpl.id}
          subtle
          title={tpl.name}
          label={`Start from my template ${tpl.name}`}
          onPress={() => {
            // Typed notes not saved yet count as the resident's own and are kept.
            const merged = applyPlanTemplate(
              { ...f, notes: { ...f.notes, ...typed } },
              tpl,
              new Date(),
            );
            setForm(merged);
            setNotes({ ...merged.notes });
            setMessage(`Added “${tpl.name}”. Notes you had typed were kept.`);
          }}
        />
      ))}
      {PLAN_SECTIONS.map(section)}
      {repeats.length && !dirty ? (
        <Card>
          <Heading>{`${repeats.length} of your plan's sentences ${repeats.length === 1 ? "repeats" : "repeat"} the form`}</Heading>
          {repeats.map(({ it, k }) => (
            <Txt key={k}>{`• ${it.text}`}</Txt>
          ))}
          <Txt muted role="secondary">
            Sentences with anything the form cannot hold (No sux, GA ETT,
            history) stay. You can undo this on the case.
          </Txt>
          <AsyncButton
            title="Keep only the form's lines"
            action={async () => {
              let n = 0;
              await saveCase((x) => {
                const r = removeItems(
                  x,
                  repeats.map((p) => p.k),
                  `removed ${counted(repeats.length, "plan sentence")} the form covers`,
                  new Date(),
                );
                n = r.removed;
                return r.case;
              });
              setMessage(
                `Removed ${n} repeated sentence${n === 1 ? "" : "s"}. Undo is on the case under What was added.`,
              );
            }}
          />
        </Card>
      ) : null}
      {dirty ? <Txt bold>Not saved yet</Txt> : null}
      <AsyncButton title="Save the plan" action={save} />
      <Card>
        <Heading>My phrases</Heading>
        <Txt muted role="secondary">
          Type . and the name in any note to insert the text. One of your
          checklists with a matching title is offered too.
        </Txt>
        {phrases.map((p) => (
          <React.Fragment key={p.id}>
            <Txt>{`.${p.key} — ${p.text}`}</Txt>
            <AsyncButton
              subtle
              title={`Remove .${p.key}`}
              busyTitle="Removing…"
              action={() =>
                phraseStore.update((all) =>
                  all.filter((x) => x.id !== p.id),
                )
              }
            />
          </React.Fragment>
        ))}
        <Field
          label="Phrase name (after the dot)"
          value={phName}
          onChange={setPhName}
        />
        <Field
          label="Phrase text"
          value={phText}
          onChange={setPhText}
          multiline
        />
        <AsyncButton
          title="Save the phrase"
          action={async () => {
            let ok = false;
            let found: Taken[] = [];
            await phraseStore.update((all) => {
              const r = savePhrase(
                all,
                phName,
                phText,
                staff,
                `phrase-${Date.now()}`,
                new Date(),
              );
              ok = r.saved;
              found = r.removed;
              return r.all;
            });
            if (!ok)
              throw Error(
                "Give the phrase a name that starts with a letter, and some text.",
              );
            setPhName("");
            setPhText("");
            setMessage(`Phrase saved.${removedLine(found)}`);
          }}
        />
      </Card>
      <Field
        label="Save this plan as a template named"
        value={tplName}
        onChange={setTplName}
      />
      <AsyncButton
        title="Save the template"
        action={async () => {
          const now = new Date();
          // Checked exactly as "Save the plan" does before the template keeps it.
          const { form, removed } = cleanForm(withTyped(f), staff, now);
          let ok = false;
          await planTemplateStore.update((all) => {
            const r = savePlanTemplate(
              all,
              tplName,
              form,
              staff,
              `tpl-${Date.now()}`,
              now,
            );
            ok = r.saved;
            return r.all;
          });
          if (!ok)
            throw Error("Name the template and fill at least one section.");
          setTplName("");
          setMessage(
            `Template saved without the patient and history sections. It is offered at the top of every plan.${removedLine(removed)}`,
          );
        }}
      />
      <Button
        subtle
        title="Back to the case"
        onPress={() => router.replace(`/case/${c.id}`)}
      />
    </Screen>
  );
}
