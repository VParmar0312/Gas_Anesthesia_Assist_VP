/**
 * U3.5 (S-007): two of the Log tab's three lists, each case drawn as a Flowline case card (logLists.ts holds the words).
 * To finish keeps packet 007's one-tap chips for a case that owes one field (toFinish.ts); Ready to file is the
 * filing queue, opened oldest first by its one secondary button; above it, cases to confirm on ACGME (S-253) and cases
 * to look for there before filing (S-238). Logged is features/CaseList.tsx.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { Button, Txt } from "../../components/ui";
import { useKeepCount } from "../../components/ui/useFactLines";
import { CaseCard } from "../../components/flow";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import type { LogContext, LogField } from "../../content/logQuestions";
import { asksEmergencyToo, finishRow, isToFinish } from "./toFinish";
import { CHECK_LIST } from "../../content/acgme/filingScreen";
import { heldCard, READY_TO_FILE, readyCard, toFinishCard, WAITING, waitingCard, type CaseCardText } from "./logListsModel";

/** How many cards a list shows before its count says how many more wait. */
export const LIST_SHOWN = 10;
/** S-446 (D-121): Ready to file shows three until Show all, so a full queue leaves the shortcuts in reach. */
export const READY_SHOWN = 3;
/** The most cards Show all draws at once; the count under them says how many more are under Logged. */
export const READY_MOST = 50;

function Card({
  c,
  wrap,
  nameAll,
  onPress,
}: {
  c: CaseCardText;
  /** Shows the whole facts line, which ends in the case ID. */
  wrap?: boolean;
  /** Names every answer the case owes. */
  nameAll?: boolean;
  onPress: () => void;
}) {
  return (
    <CaseCard
      title={c.title}
      when={c.when}
      facts={c.facts}
      done={0}
      total={0}
      stage={c.stage}
      owed={c.owed}
      nameAll={nameAll}
      next={c.next}
      wrap={wrap}
      onPress={onPress}
    />
  );
}

export function ToFinishList({
  cases,
  context,
  busy,
  onOpen,
  onFinish,
}: {
  cases: AcgmeCase[];
  context: LogContext;
  busy: boolean;
  /** Opens the case on its page, or on the confirm sheet when it has none. */
  onOpen: (c: AcgmeCase) => void;
  /** Completes a case that owed one field, where it stands. */
  onFinish: (c: AcgmeCase, field: LogField, value: string) => void;
}) {
  const keepCount = useKeepCount();
  const today = useLocalDay();
  const { data: pages } = useStore(workspaceStore);
  if (!cases.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{keepCount(`To finish (${cases.length})`)}</Txt>
      {cases.slice(0, LIST_SHOWN).map((c) => {
        const row = isToFinish(c) && !asksEmergencyToo(pages, c.caseId) ? finishRow(c, context) : null;
        return (
          <View key={c.caseId} style={{ gap: 8 }}>
            <Card c={toFinishCard(c, today)} nameAll onPress={() => onOpen(c)} />
            {row?.field && (
              <>
                <Txt muted role="secondary">
                  {row.question}
                </Txt>
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                >
                  {row.options.map((o) => (
                    <Button
                      key={o}
                      title={o}
                      subtle
                      disabled={busy}
                      label={`${row.question} ${o}. Completes ${c.caseId}.`}
                      onPress={() => onFinish(c, row.field!, o)}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        );
      })}
      {cases.length > LIST_SHOWN ? (
        <Txt muted role="secondary">{`${cases.length - LIST_SHOWN} more under Logged`}</Txt>
      ) : null}
    </View>
  );
}

/** The first cards of a list, and how many more wait under Logged. */
function CardList({
  cases,
  shown = LIST_SHOWN,
  card,
  wrap,
  onOpen,
}: {
  cases: AcgmeCase[];
  shown?: number;
  card: (c: AcgmeCase) => CaseCardText;
  wrap?: boolean;
  onOpen: (c: AcgmeCase) => void;
}) {
  return (
    <>
      {cases.slice(0, shown).map((c) => (
        <Card key={c.caseId} c={card(c)} wrap={wrap} onPress={() => onOpen(c)} />
      ))}
      {cases.length > shown ? (
        <Txt muted role="secondary">{`${cases.length - shown} more under Logged`}</Txt>
      ) : null}
    </>
  );
}

/**
 * S-253: cases sent to ACGME that Gas has not seen on the list yet; a tap opens the confirmation. The cards wrap, so
 * the case ID the resident looks for on the ACGME list is never cut.
 */
export function WaitingList({
  waiting,
  onOpen,
}: {
  waiting: AcgmeCase[];
  onOpen: (c: AcgmeCase) => void;
}) {
  const keepCount = useKeepCount();
  if (!waiting.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{keepCount(`${WAITING} (${waiting.length})`)}</Txt>
      <CardList
        cases={waiting}
        card={waitingCard}
        wrap
        onOpen={onOpen}
      />
    </View>
  );
}

/** S-238: cases that may already be on ACGME, one tap each to the list check. Three until Show all, as Ready to file. */
export function HeldList({ held, onOpen }: { held: AcgmeCase[]; onOpen: (c: AcgmeCase) => void }) {
  const keepCount = useKeepCount();
  const today = useLocalDay();
  const [all, setAll] = useState(false);
  const more = held.length > READY_SHOWN;
  if (all && !more) setAll(false);
  if (!held.length) return null;
  const most = held.length > READY_MOST ? `Show ${READY_MOST} of ${held.length}` : `Show all ${held.length}`;
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{keepCount(`${CHECK_LIST} (${held.length})`)}</Txt>
      <CardList
        cases={all || !more ? held : held.slice(0, READY_SHOWN)}
        shown={READY_MOST}
        card={(c) => heldCard(c, today)}
        wrap
        onOpen={onOpen}
      />
      {more ? (
        <Button
          title={all ? `Show ${READY_SHOWN}` : most}
          label={all ? `Show ${READY_SHOWN} cases to check` : `${most} cases to check`}
          subtle
          expanded={all}
          onPress={() => setAll(!all)}
        />
      ) : null}
    </View>
  );
}

export function ReadyList({
  ready,
  onOpen,
  onFileAll,
}: {
  ready: AcgmeCase[];
  /** Opens one case's filing screen. */
  onOpen: (c: AcgmeCase) => void;
  /** Opens the first ready case; the filing screen walks the rest (D-26). */
  onFileAll: () => void;
}) {
  const keepCount = useKeepCount();
  const today = useLocalDay();
  const [all, setAll] = useState(false);
  const more = ready.length > READY_SHOWN;
  // Filed down to three: the next long queue starts folded again.
  if (all && !more) setAll(false);
  if (!ready.length) return null;
  const most = ready.length > READY_MOST ? `Show ${READY_MOST} of ${ready.length}` : `Show all ${ready.length}`;
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{keepCount(`${READY_TO_FILE} (${ready.length})`)}</Txt>
      <CardList
        cases={all || !more ? ready : ready.slice(0, READY_SHOWN)}
        shown={READY_MOST}
        card={(c) => readyCard(c, today)}
        onOpen={onOpen}
      />
      {more ? (
        <Button
          title={all ? `Show ${READY_SHOWN}` : most}
          label={all ? `Show ${READY_SHOWN} ready cases` : `${most} ready cases`}
          subtle
          expanded={all}
          onPress={() => setAll(!all)}
        />
      ) : null}
      {/* S-058: the queue's way to ACGME stays (Logger 3 taps /^File/), secondary: Log a case is the one filled button.
          With one ready case its card is that way (the same filing screen), so the button waits for a second. */}
      {ready.length > 1 ? (
        <Button
          title={`File ready cases on ACGME (${ready.length})`}
          subtle
          onPress={onFileAll}
        />
      ) : null}
    </View>
  );
}
