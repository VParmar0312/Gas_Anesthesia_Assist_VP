/**
 * U3.5 (S-007): the older case log (before Gas 2.0) on the Log tab, folded behind one row at the end of Cases. Its filter, cards,
 * edit, delete and Undo deletion are the ones the tab showed under "History" (moved here from app/(tabs)/log/index.tsx,
 * unchanged). B-38: the filter text is deferred and the list shows HISTORY_PAGE cases at a time.
 */
import React, { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  Appear,
  Button,
  Card,
  Choice,
  Field,
  Notice,
  Row,
  RowGroup,
  sentence,
  Txt,
  EmptyState,
} from "../../components/ui";
import { usePagedCount } from "../../components/ui/usePagedCount";
import { caseStore, useStore } from "../../services/data";
import type { CaseRecord } from "../../content/cases";
import { monthTitle } from "../../utils/dayTitle";
import { ageBandFromMonths } from "../../content/acgme/migrate";
import { hasTechnique, loggedInV1 } from "./olderLogModel";

/** How many history cases render at a time (B-38). */
const HISTORY_PAGE = 50;

export function OlderHistory() {
  const router = useRouter();
  const { data, loaded, error } = useStore(caseStore);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(""),
    [pending, setPending] = useState(""),
    [deleted, setDeleted] = useState<CaseRecord | null>(null);
  const [filter, setFilter] = useState("all");
  // B-38: the filter text is deferred so typing stays responsive, and the history shows HISTORY_PAGE cases at a time,
  // so rendering is bound by the page, not by a residency's thousand-odd cases. Screen is a ScrollView, where a nested
  // FlatList would not virtualize, hence pages.
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(() => {
    const q = deferredQuery.toLowerCase();
    return data
      .filter(
        (c) =>
          filter === "all" ||
          (filter === "emergency"
            ? c.emergency
            : filter === "imported"
              ? c.legacy
              : hasTechnique(c, filter)),
      )
      .filter((c) =>
        `${c.month} ${monthTitle(c.month)} ${c.procedure} ${c.techniques.join(" ")} ${loggedInV1(c)}`
          .toLowerCase()
          .includes(q),
      )
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [data, filter, deferredQuery]);
  const [shown, showMore] = usePagedCount(
    `${filter}\n${deferredQuery}`,
    HISTORY_PAGE,
  );
  const onEdit = useCallback(
    (id: string) =>
      router.push({ pathname: "/(tabs)/log/new-case", params: { id } }),
    [router],
  );
  const onDelete = useCallback(async (c: CaseRecord) => {
    await caseStore.update((v) => v.filter((x) => x.id !== c.id));
    setDeleted(c);
    setPending("");
  }, []);
  // C2.R (S-863 item 5): an older log with no case has no row: "Older log (0)" opened onto nothing. Bringing older cases in is
  // not here (OlderLog.tsx's banner and its entry behind the more button, and Import), so nothing is lost with it. It stays
  // while it is open or holds an Undo, and when the log cannot be read.
  if (!data.length && !error && !open && !deleted) return null;
  return (
    <>
      <RowGroup>
        <Row
          title={loaded && !error ? `Older log (${data.length})` : "Older log"}
          expanded={open}
          hint={open ? "Hides the older log." : "Shows the cases kept in the older log."}
          onPress={() => setOpen((o) => !o)}
        />
      </RowGroup>
      {open ? (
        <Appear>
          <Field
            label="Filter by month, procedure or technique"
            value={query}
            onChange={setQuery}
          />
          <Choice
            label="History filter"
            display={sentence}
            value={filter}
            onChange={setFilter}
            options={[
              "all",
              "general",
              "sedation",
              "spinal",
              "epidural",
              "block",
              "emergency",
              "imported",
            ]}
          />
          {deleted && (
            <Card>
              <Txt>Record deleted.</Txt>
              <AsyncButton
                title="Undo deletion"
                subtle
                action={async () => {
                  const record = deleted;
                  await caseStore.update((v) =>
                    v.some((c) => c.id === record.id) ? v : [record, ...v],
                  );
                  setDeleted(null);
                }}
              />
            </Card>
          )}
          {loaded && !error && !filtered.length && (
            <EmptyState section>
              {data.length
                ? "No matching cases."
                : "No cases recorded yet. Add your first case to begin."}
            </EmptyState>
          )}
          {filtered.slice(0, shown).map((c) => (
            <HistoryCard
              key={c.id}
              c={c}
              confirming={pending === c.id}
              onEdit={onEdit}
              onAsk={setPending}
              onDelete={onDelete}
            />
          ))}
          {filtered.length > shown && (
            <Button
              title={`Show ${Math.min(HISTORY_PAGE, filtered.length - shown)} more (${shown} of ${filtered.length} shown)`}
              subtle
              onPress={showMore}
            />
          )}
        </Appear>
      ) : null}
    </>
  );
}

/** One history case; memoized so a filter change or a delete prompt re-renders only the cards that changed. */
const HistoryCard = memo(function HistoryCard({
  c,
  confirming,
  onEdit,
  onAsk,
  onDelete,
}: {
  c: CaseRecord;
  confirming: boolean;
  onEdit: (id: string) => void;
  onAsk: (id: string) => void;
  onDelete: (c: CaseRecord) => Promise<void>;
}) {
  const logged = loggedInV1(c);
  return (
    <Card>
      <Txt bold>{c.procedure}</Txt>
      {/* S-172 fix (copy): the age as its ACGME band, as the quick-log sheet and the case cards write it (the stored
          months are unchanged and still edited on the record), the "·" every other case line uses, and capitalised
          techniques. */}
      <Txt>
        {`${monthTitle(c.month)} · ${ageBandFromMonths(c.ageMonths)} · ASA ${c.asa}${c.emergency ? " E" : ""}`}
      </Txt>
      {/* S-258: a v1.0.0 record's day and what was logged, in that app's words. */}
      {logged ? <Txt muted>{logged}</Txt> : null}
      {!logged || c.techniques.length ? (
        <Txt muted>{c.techniques.map(sentence).join(", ") || "No techniques recorded"}</Txt>
      ) : null}
      {c.legacy && (
        <Notice caution>
          Legacy record needs reconciliation before credits are assigned.
        </Notice>
      )}
      {c.note && <Txt>{c.note}</Txt>}
      <Button title="Edit record" subtle onPress={() => onEdit(c.id)} />
      {!confirming ? (
        <Button title="Delete record" subtle onPress={() => onAsk(c.id)} />
      ) : (
        <>
          <Txt>Delete this record and recompute its credits?</Txt>
          <AsyncButton
            title="Confirm deletion"
            danger
            action={() => onDelete(c)}
          />
          <Button title="Cancel" subtle onPress={() => onAsk("")} />
        </>
      )}
    </Card>
  );
});
