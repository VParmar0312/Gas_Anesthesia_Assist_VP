/**
 * D-32 tonight's board and D-33 "Log all ready". The pasted board is held in this screen's memory only (ADR-002 P0):
 * it is parsed and de-identified on the device, the resident reviews every line, and only the reviewed lines are
 * kept, as planned cases. A planned case counts toward nothing until it is logged.
 */
import React, { useState } from "react";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import {
  Accordion,
  AsyncButton,
  Button,
  Card,
  Check,
  Choice,
  Field,
  Heading,
  Notice,
  Screen,
  Skeleton,
  Txt,
  EmptyState,
} from "../components/ui";
import {
  acgmeCaseStore,
  acgmeSpellingStore,
  boardStore,
  workspaceStore,
  useStore,
  homeSite,
  homeAttending,
  homeResidency,
  calendarSite,
  caseRecords,
} from "../services/data";
import {
  boardGroups,
  logFromBoard,
  moveToPlan,
} from "../services/boardTransfer";
import { feel } from "../services/haptics";
import { boardAsa } from "../content/boardAsa";
import { checklistsForLabel } from "../content/boardChecklists";
import { localDate } from "../content/serviceDay";
import { useServiceDay } from "../services/useServiceDay";
import TechniqueChips from "../features/TechniqueChips";
import CalendarAttending from "../features/CalendarAttending";
import {
  BoardLine,
  confirmPlanned,
  planFromLines,
  PlannedCase,
  readBoard,
  readyToLog,
  unconfirmedLabels,
  UnreadLine,
  unreadLine,
} from "../content/acgme/board";
import { describeFindings } from "../utils/deidentify";
import { boardStaff, defaultsFrom } from "../content/acgme/quickLog";
import { useKnownNames } from "../features/log/useKnownNames";
import {
  AcgmeCase,
  AgeBand,
  ageBands,
  caseProblems,
  procedureCategories,
  ProcedureCategory,
} from "../content/acgme/caseModel";
import { confirmAsks, NO_CATEGORY } from "../content/caseWorkspace";
import { StoreHealth } from "../features/StoreHealth";
import { dayTitleIn, whenTitle } from "../utils/dayTitle";

async function logPlanned(items: PlannedCase[]) {
  const now = new Date();
  await logFromBoard(
    boardStore,
    caseRecords,
    items.map((p) => p.draft.caseId),
    now,
    localDate(now),
  );
  feel("caseSaved");
}

/** S-601: the category of a "C/S" that may be a cesarean, asked as the case page asks it: "Other" opens the rest. */
function CategoryAsk({ answer }: { answer: (v: string) => void }) {
  const [other, setOther] = useState(false);
  const { options } = confirmAsks(["category"])[0];
  return (
    <Choice
      label="Procedure category"
      options={other ? [...new Set([...options, ...procedureCategories])] : [...options, "Other"]}
      value=""
      onChange={(v) => (v === "Other" ? setOther(true) : answer(v))}
    />
  );
}

export default function TonightsBoard() {
  const { manage } = useLocalSearchParams<{ manage?: string }>();
  return manage === "1" ? (
    <BoardManager />
  ) : (
    <Redirect href="/capture?mode=board" />
  );
}

function BoardManager() {
  const router = useRouter();
  const { today, date, choice, retain, reset } = useServiceDay();
  const { data: cases } = useStore(acgmeCaseStore);
  const {
    data: planned,
    loaded: boardLoaded,
    error: boardError,
  } = useStore(boardStore);
  const { attendings } = useKnownNames(cases, 50);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const [pasted, setPasted] = useState("");
  const [lines, setLines] = useState<BoardLine[] | null>(null);
  // B01: lines that looked like a case and gave none, by number and time only.
  const [unread, setUnread] = useState<UnreadLine[]>([]);
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [note, setNote] = useState("");
  const { current, earlier } = boardGroups(planned, today);
  const workspace = useStore(workspaceStore);
  const moved = new Set(workspace.data.map((c) => c.draft.caseId));
  const [writeError, setWriteError] = useState(false);
  const ready = readyToLog(planned, today).filter(
    (p) => !moved.has(p.draft.caseId),
  );
  const removed = lines ? lines.flatMap((l) => l.findings) : [];

  const update = (caseId: string, patch: Partial<AcgmeCase>) =>
    boardStore
      .update((v) =>
        v.map((p) =>
          p.draft.caseId === caseId ? confirmPlanned(p, patch) : p,
        ),
      )
      .then(
        () => setWriteError(false),
        () => setWriteError(true),
      );

  function renderCase(p: PlannedCase) {
    const c = p.draft;
    const move = async () => {
      const id = await moveToPlan(
        boardStore,
        caseRecords,
        c.caseId,
        new Date(),
      );
      router.push(`/case/${id}`);
    };
    if (moved.has(c.caseId))
      return (
        <Card key={c.caseId}>
          <Txt bold>{c.procedure ?? c.caseId}</Txt>
          <Txt>
            This label is already in Plan. Check the saved case before
            continuing.
          </Txt>
          <AsyncButton title="Finish moving to Plan" action={move} />
        </Card>
      );
    const ask = new Set(p.unconfirmed ?? []);
    const hint = ask.has("asa") ? boardAsa(c.procedure) : undefined;
    const missing = [...caseProblems(c), ...unconfirmedLabels(p)];
    const procedure = c.kind === "procedure" ? c : null;
    return (
      <Card key={c.caseId} tone={missing.length ? undefined : "green"}>
        <Txt bold>{c.procedure ?? c.caseId}</Txt>
        <AsyncButton title="Move to Plan" action={move} />
        <Txt muted role="secondary">
          Continue there with the same date, details and any matching
          checklists.
        </Txt>
        {checklistsForLabel(c.procedure ?? "", 2, procedure?.ageBand).map(
          (k) => (
            <Button
              key={k.setupId}
              subtle
              title={`Checklist: ${k.title}`}
              onPress={() => router.push(`/library/${k.setupId}`)}
            />
          ),
        )}
        <Txt muted role="secondary">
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
              onChange={(anesthesia) => void update(c.caseId, { anesthesia })}
            />
            {hint ? (
              <AsyncButton
                title={hint.title}
                action={() =>
                  boardStore.update((rows) =>
                    rows.map((row) =>
                      row.draft.caseId === c.caseId &&
                      !row.loggedAt &&
                      row.draft.procedure === c.procedure &&
                      row.unconfirmed?.includes("asa")
                        ? confirmPlanned(row, hint.patch)
                        : row,
                    ),
                  )
                }
              />
            ) : null}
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
            <Check
              label="Emergency"
              checked={procedure.emergency}
              onPress={() =>
                void update(c.caseId, { emergency: !procedure.emergency })
              }
            />
          </>
        ) : null}
        {ask.has("ageBand") ? (
          <Choice
            label="Age band"
            options={[...ageBands]}
            value=""
            onChange={(v) => void update(c.caseId, { ageBand: v as AgeBand })}
          />
        ) : null}
        {ask.has("category") ? (
          <CategoryAsk
            answer={(v) =>
              void update(c.caseId, { category: v === NO_CATEGORY ? undefined : (v as ProcedureCategory) })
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
        {/* K-35a, D-79: the calendar's attending for this case's day, an already-logged name only; a tap, never filled. */}
        <CalendarAttending
          cases={cases}
          date={c.date}
          current={c.attending}
          choose={(a) => void update(c.caseId, { attending: a })}
        />
        <Field
          label="Site"
          value={c.site}
          onChange={(v) => void update(c.caseId, { site: v })}
        />
        {missing.length ? (
          <Txt muted role="secondary">{`To set: ${missing.join(", ")}`}</Txt>
        ) : null}
        {!missing.length && c.date <= today ? (
          <AsyncButton title="Log this case" action={() => logPlanned([p])} />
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
  }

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
              await logPlanned(ready);
              setNote(`${ready.length} logged`);
            }}
          />
        </Card>
      ) : null}
      {note ? <Notice>{note}</Notice> : null}

      {!lines ? (
        <Card>
          <Txt bold>Paste the OR board</Txt>
          <Txt muted role="secondary">
            One case per line. The board stays on this phone and is never saved:
            Gas keeps only the procedure, an age band, a known attending and the
            category and technique it suggests. Rooms, times, names and record
            numbers are removed, and you check every line first.
          </Txt>
          <Choice
            label="The board is for"
            {...choice}
            options={choice.options.slice().reverse()}
            display={(o) => whenTitle(o, today)}
          />
          <Field
            label="OR board"
            value={pasted}
            onChange={(v) => {
              retain();
              setPasted(v);
            }}
            multiline
          />
          <Button
            title="Read the board"
            disabled={!pasted.trim()}
            onPress={() => {
              const read = readBoard(pasted, boardStaff(cases, pairs));
              setLines(read.lines);
              setUnread(read.unread);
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
            >{`${lines.length} case${lines.length === 1 ? "" : "s"} for ${dayTitleIn(date, today)}`}</Txt>
            <Txt muted role="secondary">
              {removed.length
                ? `Removed: ${describeFindings(removed)}. Rooms, times and ages are never kept.`
                : "Rooms, times and ages are never kept."}
            </Txt>
            {unread.length ? (
              <Txt>{`${unreadLine(unread)} Add that case on its own, or discard and paste the board again with its procedure.`}</Txt>
            ) : null}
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
              <Txt muted role="secondary">
                {[
                  l.ageBand ?? "age band to set",
                  l.attending || "attending to set",
                  l.askCategory ? "category to set" : l.category,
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
              const d = defaultsFrom(cases, date, homeSite(), calendarSite(cases, date), homeAttending(), homeResidency());
              const plans = planFromLines(keep, date, {
                yearInProgram: d.yearInProgram,
                site: d.site,
              });
              await boardStore.update((v) => [
                ...v.filter((p) => !p.loggedAt || p.draft.date >= today),
                ...plans,
              ]);
              reset();
              setLines(null);
              setNote(`${plans.length} planned for ${dayTitleIn(date, today)}`);
            }}
          />
          <Button
            subtle
            title="Discard"
            onPress={() => {
              reset();
              setLines(null);
            }}
          />
        </>
      )}

      {/* U3.8 (S-084): the count waits for the board, so it never reads "Planned (0)" while loading. */}
      {boardLoaded ? (
        <Heading>{`Planned (${current.length})`}</Heading>
      ) : (
        <Skeleton widths={["40%"]} label="Loading your board" />
      )}
      {boardLoaded && !boardError && !current.length && !earlier.length ? (
        <EmptyState section>Nothing planned. Paste a board above.</EmptyState>
      ) : null}
      {writeError && (
        <Notice error>
          Could not save a board detail. Check the saved values before
          continuing.
        </Notice>
      )}
      {current.map(renderCase)}
      {earlier.length > 0 && (
        <Accordion title={`Earlier · ${earlier.length} still on the board`}>
          <Txt muted>
            Log these individually on their original dates. Log all ready covers
            today only.
          </Txt>
          {earlier.map(renderCase)}
        </Accordion>
      )}
    </Screen>
  );
}
