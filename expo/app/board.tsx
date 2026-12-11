/**
 * D-32 tonight's board and D-33 "Log all ready". The pasted board is held in this screen's memory only (ADR-002 P0):
 * it is parsed and de-identified on the device, the resident reviews every line, and only the reviewed lines are
 * kept, as planned cases. A planned case counts toward nothing until it is logged.
 */
import React, { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Card,
  Check,
  Choice,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../components/ui";
import { acgmeCaseStore, boardStore, useStore } from "../services/data";
import { feel } from "../services/haptics";
import { checklistsForLabel } from "../content/boardChecklists";
import { localDate } from "../features/QuickLog";
import TechniqueChips from "../features/TechniqueChips";
import {
  BoardLine,
  confirmPlanned,
  parseBoard,
  planFromLines,
  PlannedCase,
  readyToLog,
  unconfirmedLabels,
} from "../content/acgme/board";
import { describeFindings } from "../utils/deidentify";
import {
  defaultsFrom,
  cleanPrivateFields,
  knownValues,
  staffNames,
} from "../content/acgme/quickLog";
import {
  AcgmeCase,
  AgeBand,
  ageBands,
  caseProblems,
} from "../content/acgme/caseModel";
import { StoreHealth } from "../features/StoreHealth";

const addDays = (d: string, n: number) => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

/** Store a planned case in the log: identifiers cleaned again, the planning note dropped, never twice. */
async function logPlanned(items: PlannedCase[], cases: AcgmeCase[]) {
  const now = new Date().toISOString();
  const clean = items.map((p) => {
    const c = { ...p.draft } as AcgmeCase;
    delete c.reconcile;
    return cleanPrivateFields(c, staffNames(cases, c)).case;
  });
  await acgmeCaseStore.update((v) => [
    ...v,
    ...clean.filter((c) => !v.some((x) => x.caseId === c.caseId)),
  ]);
  const ids = new Set(items.map((p) => p.draft.caseId));
  await boardStore.update((v) =>
    v.map((p) => (ids.has(p.draft.caseId) ? { ...p, loggedAt: now } : p)),
  );
  feel("caseSaved");
}

export default function TonightsBoard() {
  const router = useRouter();
  const today = localDate();
  const { data: cases } = useStore(acgmeCaseStore);
  const { data: planned, loaded: boardLoaded, error: boardError } = useStore(boardStore);
  const attendings = useMemo(
    () => knownValues(cases, "attending", 50),
    [cases],
  );
  const [day, setDay] = useState("Tomorrow");
  const [pasted, setPasted] = useState("");
  const [lines, setLines] = useState<BoardLine[] | null>(null);
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [note, setNote] = useState("");
  const date = day === "Tomorrow" ? addDays(today, 1) : today;
  const open = planned.filter((p) => !p.loggedAt && p.draft.date >= today);
  const ready = readyToLog(planned, today);
  const removed = lines ? lines.flatMap((l) => l.findings) : [];

  const update = (caseId: string, patch: Partial<AcgmeCase>) =>
    boardStore.update((v) =>
      v.map((p) =>
        p.draft.caseId === caseId
          ? confirmPlanned(p, patch)
          : p,
      ),
    );

  return (
    <Screen
      title="Tonight's board"
      subtitle="Plan tonight, log after the case"
      back
    >
      <StoreHealth />
      {ready.length ? (
        <Card tone="green">
          <Txt
            bold
          >{`${ready.length} planned case${ready.length === 1 ? "" : "s"} for today ready to log`}</Txt>
          <AsyncButton
            title={`Log all ready (${ready.length})`}
            action={async () => {
              await logPlanned(ready, cases);
              setNote(`${ready.length} logged`);
            }}
          />
        </Card>
      ) : null}
      {note ? <Notice>{note}</Notice> : null}

      {!lines ? (
        <Card>
          <Txt bold>Paste the OR board</Txt>
          <Txt muted size={13}>
            One case per line. The board stays on this phone and is never saved:
            Gas keeps only the procedure, an age band, a known attending and the
            category and technique it suggests. Rooms, times, names and record
            numbers are removed, and you check every line first.
          </Txt>
          <Choice
            label="The board is for"
            options={["Tomorrow", "Today"]}
            value={day}
            onChange={setDay}
          />
          <Field
            label="OR board"
            value={pasted}
            onChange={setPasted}
            multiline
          />
          <Button
            title="Read the board"
            disabled={!pasted.trim()}
            onPress={() => {
              setLines(parseBoard(pasted, attendings));
              setPasted("");
              setSkip(new Set());
            }}
          />
        </Card>
      ) : (
        <>
          <Card tone={removed.length ? "amber" : "blue"}>
            <Txt
              bold
            >{`${lines.length} case${lines.length === 1 ? "" : "s"} for ${date}`}</Txt>
            <Txt muted size={13}>
              {removed.length
                ? `Removed: ${describeFindings(removed)}. Rooms, times and ages are never kept.`
                : "Rooms, times and ages are never kept."}
            </Txt>
          </Card>
          {lines.map((l, i) => (
            <Card key={i}>
              <Check
                label={l.label}
                checked={!skip.has(i)}
                onPress={() =>
                  setSkip((s) => {
                    const n = new Set(s);
                    if (n.has(i)) n.delete(i);
                    else n.add(i);
                    return n;
                  })
                }
              />
              <Txt muted size={13}>
                {[
                  l.ageBand ?? "age band to set",
                  l.attending ?? "attending to set",
                  l.category,
                  l.anesthesia.join(" + "),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Txt>
            </Card>
          ))}
          <AsyncButton
            title={`Looks clean · add ${lines.length - skip.size}`}
            action={async () => {
              const keep = lines.filter((_, i) => !skip.has(i));
              const d = defaultsFrom(cases, date);
              const plans = planFromLines(keep, date, {
                yearInProgram: d.yearInProgram,
                site: d.site,
              });
              await boardStore.update((v) => [
                ...v.filter((p) => !p.loggedAt || p.draft.date >= today),
                ...plans,
              ]);
              setLines(null);
              setNote(`${plans.length} planned for ${date}`);
            }}
          />
          <Button subtle title="Discard" onPress={() => setLines(null)} />
        </>
      )}

      <Heading>{`Planned (${open.length})`}</Heading>
      {boardLoaded && !boardError && !open.length ? (
        <Txt muted>Nothing planned. Paste a board above.</Txt>
      ) : null}
      {open.map((p) => {
        const c = p.draft;
        const ask = new Set(p.unconfirmed ?? []);
        const missing = [...caseProblems(c), ...unconfirmedLabels(p)];
        const procedure = c.kind === "procedure" ? c : null;
        return (
          <Card key={c.caseId} tone={missing.length ? undefined : "green"}>
            <Txt bold>{c.procedure ?? c.caseId}</Txt>
            {checklistsForLabel(c.procedure ?? "", 2, procedure?.ageBand).map((k) => (
              <Button
                key={k.setupId}
                subtle
                title={`Checklist: ${k.title}`}
                onPress={() => router.push(`/library/${k.setupId}`)}
              />
            ))}
            <Txt muted size={13}>
              {[
                c.date,
                ask.has("ageBand") ? null : c.ageBand,
                c.attending || null,
                procedure?.category,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Txt>
            {procedure ? (
              <>
                <TechniqueChips
                  value={procedure.anesthesia}
                  onChange={(anesthesia) =>
                    void update(c.caseId, { anesthesia })
                  }
                />
                <Choice
                  label="ASA"
                  options={["1", "2", "3", "4", "5", "6"]}
                  value={ask.has("asa") ? "" : String(procedure.asa)}
                  onChange={(v) =>
                    void update(c.caseId, {
                      asa: Number(v) as 1 | 2 | 3 | 4 | 5 | 6,
                    })
                  }
                />
              </>
            ) : null}
            {ask.has("ageBand") ? (
              <Choice
                label="Age band"
                options={[...ageBands]}
                value=""
                onChange={(v) =>
                  void update(c.caseId, { ageBand: v as AgeBand })
                }
              />
            ) : null}
            {attendings.length && !c.attending ? (
              <Choice
                label="Attending"
                options={attendings}
                value=""
                onChange={(v) => void update(c.caseId, { attending: v })}
              />
            ) : null}
            {!attendings.length ? (
              <Field
                label="Attending"
                value={c.attending}
                onChange={(v) => void update(c.caseId, { attending: v })}
              />
            ) : null}
            <Field
              label="Site"
              value={c.site}
              onChange={(v) => void update(c.caseId, { site: v })}
            />
            {missing.length ? (
              <Txt muted size={13}>{`To set: ${missing.join(", ")}`}</Txt>
            ) : null}
            {!missing.length && c.date <= today ? (
              <AsyncButton
                title="Log this case"
                action={() => logPlanned([p], cases)}
              />
            ) : null}
            <AsyncButton
              title="Remove"
              action={() =>
                boardStore.update((v) =>
                  v.filter((x) => x.draft.caseId !== c.caseId),
                )
              }
            />
          </Card>
        );
      })}
    </Screen>
  );
}
