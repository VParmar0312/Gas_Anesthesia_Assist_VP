import { useCurrentFilings } from "./filing/useCurrentFilings";
import { useFilingReviews } from "./filing/useFilingReviews";
import { usePagedCount } from "../components/ui/usePagedCount";
/**
 * U3.5 (S-007): Ready to file and Logged, the second and third of the Log tab's lists (To finish is the Quick Log's).
 * Every case is a Flowline case card (features/log/logListsModel.ts holds its words); a tap opens what the case needs
 * next, and Repeat and Delete stay buttons beside the swipe (B-10).
 * D-14: the resident's ACGME-shaped cases, newest first, each deletable to a 30-day trash with an immediate Undo;
 * the trash lists what can be restored and for how many more days. Writes go to the trash first and to the log
 * second (and the reverse on restore), so a crash between the two can leave a case in both places but never lose it.
 */
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Appear, Button, Card, Choice, EmptyState, Row, RowGroup, Txt } from "../components/ui";
import { useRouter } from "expo-router";
import { caseTags } from "../content/acgme/caseModel";
import { olderWords } from "../content/acgme/migrate";
import { acgmeCaseStore, caseRecords, caseStore, filingStore, maybeSent, trashStore, useStore, workspaceStore } from "../services/data";
import {
  CaseFilter,
  daysLeft,
  filterCases,
  purgeTrash,
} from "../content/acgme/trash";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { isSent } from "../content/acgme/filingStatus";
import { newestFirst } from "../content/acgme/quickLog";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { Trashed } from "../content/acgme/trash";
import { summary } from "./log/caseLine";
import { useUnread } from "./log/useProgressLog";
import { useLocalDay } from "../services/useServiceDay";
import { dayTitleIn } from "../utils/dayTitle";
import { CaseCard, SwipeRow } from "../components/flow";
import { HeldList, ReadyList, WaitingList } from "./log/LogLists";
import { givenCases } from "../content/caseWorkspace";
import { cardTitle, heldCases, loggedCard, offersEdit, openTarget, readyCases, waitingCases } from "./log/logListsModel";
import { isSample, withoutSamples } from "../content/sample";
import { useQuickLog } from "./log/QuickLog";
import { counted } from "../utils/counted";

/** `acgme` false (a student, B-18a): no filing buttons; the cases stay a personal log. */
export default function CaseList({ acgme = true }: { acgme?: boolean }) {
  const cases = useStore(acgmeCaseStore);
  const trash = useStore(trashStore);
  const { data: older } = useStore(caseStore);
  const filing = useCurrentFilings();
  const { short } = useUnread();
  const router = useRouter();
  // W-10 (D-49): every complete case not yet submitted or filed, oldest first.
  const reviews = useFilingReviews();
  const available = reviews && filing.loaded && !filing.error;
  const ready = available ? readyCases(cases.data, filing.data, reviews) : [];
  // S-253: sent to ACGME and not read back yet (D-13); shown to a resident as soon as the receipts are known.
  const waiting =
    acgme && filing.loaded && !filing.error ? waitingCases(cases.data, filing.data) : [];
  const held = acgme && available ? heldCases(cases.data, filing.data, reviews) : [];
  // The confirm sheet for a case carried over from the older log (the Log tab's QuickLogProvider), when there is one.
  const quick = useQuickLog();
  const pages = useStore(workspaceStore);
  const work = pages.loaded && !pages.error ? pages.data : undefined;
  // S-377: a card shows only what was given (features/log/useGivenLog.ts).
  const asLogged = quick?.asLogged ?? ((c: AcgmeCase) => c);
  // S-393: a refused change is said in the pinned footer with the delete's Undo (LogFooter), not at the top of the list.
  const setFailure = quick?.setFailure;
  const failed = useCallback(
    (error: unknown, short?: string) =>
      setFailure?.(
        error instanceof Error
          ? error.message
          : "Unable to save the change. Try again.",
        short,
      ),
    [setFailure],
  );
  const notDeleted = (error: unknown) => failed(error, "Not deleted.");
  const notRestored = (error: unknown) => failed(error, "Not restored.");
  const [show, setShow] = useState<CaseFilter>("All");
  const [open, setOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const empty = cases.loaded && !cases.error && cases.data.length === 0;
  const now = new Date();
  const today = useLocalDay();

  useEffect(() => {
    if (
      trash.loaded &&
      purgeTrash(trash.data, new Date()).length !== trash.data.length
    )
      void trashStore.update((v) => purgeTrash(v, new Date())).catch((e) => failed(e));
  }, [trash.loaded, trash.data, failed]);

  // Y-11c: the quick log opens with this case copied to today (as Repeat last does for the newest case).
  const repeat = (c: AcgmeCase) =>
    router.push({ pathname: "/(tabs)/log", params: { repeat: c.caseId } });
  const remove = async (shownCase: AcgmeCase) => {
    setFailure?.("");
    const selected = cases.data.find((c) => c.caseId === shownCase.caseId) ?? shownCase;
    // S-175: the case's own page offers logging again, unless the case was sent to ACGME (kept logged, ADR-001);
    // while the filing record is unknown every case counts as sent, so none is offered for filing twice.
    const entry = await deleteLogged(
      caseRecords,
      selected,
      new Date(),
      (id) =>
        !filing.loaded ||
        !!filing.error ||
        isSent(filing.data[id]),
    );
    if (entry) quick?.showRemoved(entry, () => void restore(entry).catch(notRestored));
  };
  const restore = async (item: Trashed) => {
    setFailure?.("");
    await filingStore.load(); // S-456: `maybeSent` reads it
    await restoreLogged(caseRecords, item, new Date(), maybeSent);
  };

  // A case's filing state, for a resident once the receipts and the review list are known; null otherwise (a student's
  // personal log, B-18a, or while loading), so the card shows no filing line.
  const filingOf = (c: AcgmeCase) => {
    if (!acgme) return null;
    if (!available) return null;
    return { status: filing.data[c.caseId]?.status, preparation: reviews.get(c.caseId) };
  };
  // A tap opens what the case needs next (openTarget): its preparation, the confirm sheet, or its filing screen. Filed
  // and changed cases show their entry there and never re-enter filing (ADR-001); the sample never files (U3.7).
  const openCase = (c: AcgmeCase, f: ReturnType<typeof filingOf>) => {
    const target = openTarget(c, f, acgme, !!quick);
    if (target?.to === "case") return router.push(`/case/${target.id}`);
    if (target?.to === "review") return quick?.review(c);
    if (target?.to === "file") router.push(`/file/${c.caseId}`);
  };
  const [shown, more] = usePagedCount(show, 30);
  const newest = newestFirst(filterCases(cases.data, show));
  return (
    <>
      <WaitingList waiting={waiting} onOpen={(c) => router.push(`/file/${c.caseId}`)} />
      <HeldList held={held} onOpen={(c) => router.push(`/file/${encodeURIComponent(c.caseId)}`)} />
      {acgme && ready.length > 0 && (
        <ReadyList
          ready={ready}
          onOpen={(c) => router.push(`/file/${c.caseId}`)}
          onFileAll={() => router.push(`/file/${ready[0].caseId}`)}
        />
      )}
      {/* U3.5 design fix (rule 9): with nothing logged the list is open and says what will appear; no chevron that
          opens nothing and no second action (Log a case above is the one). */}
      {empty ? (
        <EmptyState section title="Logged">
          Cases you log appear here, newest first.
        </EmptyState>
      ) : (
      // U1.6c: one row of the kit (a chevron that turns when open) instead of a filled, bordered +/− accordion.
      // U3.5: the third list is Logged (To finish, Ready to file, Logged).
      <View style={{ gap: 8 }}>
        {/* S-176: the count waits for the log (no false 0 while it loads) and leaves the sample out, as every
            other count does; the sample's own row says it is never counted. */}
        <RowGroup>
          <Row
            title={cases.loaded && !cases.error ? `Logged (${withoutSamples(cases.data).length})` : "Logged"}
            detail={short || undefined}
            expanded={open}
            hint={open ? "Hides the logged cases." : "Shows every logged case, newest first."}
            onPress={() => setOpen((o) => !o)}
          />
        </RowGroup>
        {open ? (
          <Appear>
            <Choice
              label="Show"
              options={["All", ...caseTags, "Any complication"]}
              value={show}
              onChange={(v) => setShow(v as CaseFilter)}
            />
            {cases.loaded && !cases.error && newest.length === 0 && (
              <EmptyState section>
                {show === "All" ? "No cases yet." : "No cases with this tag."}
              </EmptyState>
            )}
            {newest.slice(0, shown).map(asLogged).map((c) => (
              // Y-11c: swipe right repeats the case, swipe left moves it to the trash with Undo; both are
              // buttons below.
              // S-374: the swiped row is the card alone, with its corners; its buttons sit close under it and well clear of
              // the next case's card, so Delete never seems to belong to that one.
              <View key={c.caseId} style={{ gap: 4, marginTop: 20 }}>
              <SwipeRow
                radius={22}
                // U3.7 (S-083): no Repeat on the welcome sample; a copy would carry its synthetic staff into a real case.
                right={isSample(c) ? undefined : { label: "Repeat", onAction: () => repeat(c) }}
                left={{
                  label: "Delete",
                  onAction: () => void remove(c).catch(notDeleted),
                }}
              >
                  {(() => {
                    const f = filingOf(c);
                    const card = loggedCard(c, f?.status, !!f?.preparation, !!f);
                    return (
                      <CaseCard
                        title={card.title}
                        when={card.when}
                        facts={card.facts}
                        done={0}
                        total={0}
                        stage={card.stage}
                        owed={card.owed}
                        next={card.next}
                        standing={card.standing}
                        onPress={() => openCase(c, f)}
                      />
                    );
                  })()}
              </SwipeRow>
                  {((c.tags ?? []).length > 0 ||
                    (c.complications ?? []).length > 0) && (
                    <Txt muted role="secondary">
                      {[...(c.tags ?? []), ...(c.complications ?? [])].join(" · ")}
                    </Txt>
                  )}
                  {olderWords(c, older).length ? (
                    <Txt muted role="secondary">{`Older log: ${olderWords(c, older).join(", ")}`}</Txt>
                  ) : null}
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {offersEdit(c, filingOf(c), acgme, !!quick) ? (
                      <Button
                        title={`Edit ${c.caseId}`}
                        subtle
                        onPress={() => quick?.review(c)}
                      />
                    ) : null}
                    {isSample(c) ? null : (
                      <Button
                        title={`Repeat ${c.caseId}`}
                        label={`Log a new case like ${c.caseId}`}
                        subtle
                        onPress={() => repeat(c)}
                      />
                    )}
                    <Button
                      title={`Delete ${c.caseId}`}
                      subtle
                      onPress={() => void remove(c).catch(notDeleted)}
                    />
                  </View>
              </View>
            ))}
            {newest.length > shown && (
              <Button
                subtle
                title={`Show more cases (${shown} of ${newest.length} shown)`}
                onPress={more}
              />
            )}
          </Appear>
        ) : null}
      </View>
      )}
      {/* S-172 fix (native feel): Trash opens with the same chevron row as Logged and Older log (a fill, no border, no
          +/− glyph). */}
      {trash.data.length > 0 && (
        <View style={{ gap: 8 }}>
          <RowGroup>
            <Row
              title={`Trash (${trash.data.length})`}
              expanded={trashOpen}
              hint={trashOpen ? "Hides the deleted cases." : "Shows deleted cases you can restore."}
              onPress={() => setTrashOpen((o) => !o)}
            />
          </RowGroup>
          {trashOpen ? (
            <Appear>
              {trash.data.map((t) => (
                <Card key={t.case.caseId}>
                  {/* S-388: named as its card was, so two deleted cases of one day are told apart. */}
                  <Txt bold>{cardTitle(t.case)}</Txt>
                  <Txt>{`${dayTitleIn(t.case.date, today)} · ${t.case.caseId} · ${summary(givenCases([t.case], work)[0])}`}</Txt>
                  <Txt muted>{`${counted(daysLeft(t, now), "day")} left`}</Txt>
                  <Button
                    title={`Restore ${cardTitle(t.case)}`}
                    label={`Restore ${cardTitle(t.case)}, ${t.case.caseId}`}
                    subtle
                    onPress={() => void restore(t).catch(notRestored)}
                  />
                </Card>
              ))}
            </Appear>
          ) : null}
        </View>
      )}
    </>
  );
}
