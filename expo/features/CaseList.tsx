import { useCurrentFilings } from "./filing/useCurrentFilings";
import { useFilingReviews } from "./filing/useFilingReviews";
import { usePagedCount } from "../components/ui/usePagedCount";
/**
 * D-14: the resident's ACGME-shaped cases, newest first, each deletable to a 30-day trash with an immediate Undo;
 * the trash lists what can be restored and for how many more days. Writes go to the trash first and to the log
 * second (and the reverse on restore), so a crash between the two can leave a case in both places but never lose it.
 */
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Accordion, Appear, Button, Card, Choice, Notice, Row, RowGroup, Txt } from "../components/ui";
import { useRouter } from "expo-router";
import { caseProblems, caseTags } from "../content/acgme/caseModel";
import { readyToFile } from "../content/acgme/batch";
import { acgmeCaseStore, trashStore, useStore } from "../services/data";
import {
  CaseFilter,
  daysLeft,
  filterCases,
  purgeTrash,
} from "../content/acgme/trash";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { Trashed } from "../content/acgme/trash";
import { summary } from "./QuickLog";
import { SwipeRow } from "../components/flow";
import { isSample, SAMPLE_ROW } from "../content/sample";

/** `acgme` false (a student, B-18a): no filing buttons; the cases stay a personal log. */
export default function CaseList({ acgme = true }: { acgme?: boolean }) {
  const cases = useStore(acgmeCaseStore);
  const trash = useStore(trashStore);
  const filing = useCurrentFilings();
  const router = useRouter();
  // W-10 (D-49): every complete case not yet submitted or filed, oldest first.
  const reviews = useFilingReviews();
  const available = reviews && filing.loaded && !filing.error;
  const ready = available ? readyToFile(cases.data, filing.data, reviews) : [];
  const [removed, setRemoved] = useState<Trashed | null>(null);
  const [failure, setFailure] = useState("");
  const failed = (error: unknown) =>
    setFailure(
      error instanceof Error
        ? error.message
        : "Unable to save the change. Try again.",
    );
  const [show, setShow] = useState<CaseFilter>("All");
  const [open, setOpen] = useState(false);
  const now = new Date();

  useEffect(() => {
    if (
      trash.loaded &&
      purgeTrash(trash.data, new Date()).length !== trash.data.length
    )
      void trashStore.update((v) => purgeTrash(v, new Date())).catch(failed);
  }, [trash.loaded, trash.data]);

  // Y-11c: the quick log opens with this case copied to today (as Repeat last does for the newest case).
  const repeat = (c: AcgmeCase) =>
    router.push({ pathname: "/(tabs)/log", params: { repeat: c.caseId } });
  const remove = async (selected: AcgmeCase) => {
    setFailure("");
    const entry = await deleteLogged(
      acgmeCaseStore,
      trashStore,
      selected,
      new Date(),
    );
    if (entry) setRemoved(entry);
  };
  const restore = async (item: Trashed) => {
    setFailure("");
    await restoreLogged(acgmeCaseStore, trashStore, item, new Date());
    setRemoved((current) => (current === item ? null : current));
  };

  const [shown, more] = usePagedCount(show, 30);
  const newest = filterCases(cases.data, show).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  return (
    <>
      {failure ? <Notice error>{failure}</Notice> : null}
      {removed && trash.data.includes(removed) && (
        <Card>
          <Txt>{`Moved ${removed.case.caseId} to the trash (kept 30 days).`}</Txt>
          <Button
            title="Undo"
            subtle
            onPress={() => void restore(removed).catch(failed)}
          />
        </Card>
      )}
      {acgme && ready.length > 0 && (
        <Button
          title={`File ready cases on ACGME (${ready.length})`}
          onPress={() => router.push(`/file/${ready[0].caseId}`)}
        />
      )}
      {/* U1.6c: one row of the kit (a chevron that turns when open) instead of a filled, bordered +/− accordion. */}
      <View style={{ gap: 8 }}>
        <RowGroup>
          <Row
            title={`Your cases (${cases.data.length})`}
            expanded={open}
            hint={open ? "Hides your cases." : "Shows your cases."}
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
              <Txt muted>
                {show === "All" ? "No cases yet." : "No cases with this tag."}
              </Txt>
            )}
            {newest.slice(0, shown).map((c) => (
              // Y-11c: swipe right repeats the case, swipe left moves it to the trash with Undo; both are
              // buttons below.
              <SwipeRow
                key={c.caseId}
                // U3.7 (S-083): no Repeat on the welcome sample; a copy would carry its synthetic staff into a real case.
                right={isSample(c) ? undefined : { label: "Repeat", onAction: () => repeat(c) }}
                left={{
                  label: "Delete",
                  onAction: () => void remove(c).catch(failed),
                }}
              >
                <Card>
                  <Txt
                    bold
                  >{`${c.date} · ${c.caseId}${(c.reconcile ?? []).length ? " · to confirm" : ""}`}</Txt>
                  <Txt>{summary(c)}</Txt>
                  {((c.tags ?? []).length > 0 ||
                    (c.complications ?? []).length > 0) && (
                    <Txt muted size={13}>
                      {[...(c.tags ?? []), ...(c.complications ?? [])].join(" · ")}
                    </Txt>
                  )}
                  <Txt
                    muted
                  >{`${c.site || "Site not set"} · ${c.attending || "Attending not set"}`}</Txt>
                  {(() => {
                    const st = filing.data[c.caseId]?.status;
                    if (!acgme) return null;
                    if (!available) return null;
                    // U3.7 (S-083): the welcome sample is never filed; its row says so instead of offering it.
                    if (isSample(c))
                      return (
                        <Txt muted size={13}>
                          {SAMPLE_ROW}
                        </Txt>
                      );
                    if (st === "changed")
                      return (
                        <Txt muted>
                          Changed since filing. Review the existing entry on ACGME.
                        </Txt>
                      );
                    if (st === "filed")
                      return (
                        <Txt muted size={13}>
                          Filed on ACGME
                        </Txt>
                      );
                    const preparation = reviews.get(c.caseId);
                    if (st !== "submitted" && preparation)
                      return (
                        <Button
                          title={`Finish ${c.caseId} in preparation`}
                          onPress={() => router.push(`/case/${preparation}`)}
                        />
                      );
                    if (st !== "submitted" && c.reconcile?.length)
                      return (
                        <Txt muted>
                          Review this case under To confirm before filing.
                        </Txt>
                      );
                    return (
                      <Button
                        title={
                          st === "submitted"
                            ? `Confirm ${c.caseId} on ACGME`
                            : `File ${c.caseId} to ACGME`
                        }
                        label={
                          st !== "submitted" && caseProblems(c).length
                            ? `File ${c.caseId} to ACGME; still missing ${caseProblems(c).length} field(s)`
                            : undefined
                        }
                        onPress={() => router.push(`/file/${c.caseId}`)}
                      />
                    );
                  })()}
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
                    onPress={() => void remove(c).catch(failed)}
                  />
                </Card>
              </SwipeRow>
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
      {trash.data.length > 0 && (
        <Accordion title={`Trash (${trash.data.length})`} tone="slate">
          {trash.error && <Notice error>{trash.error}</Notice>}
          {trash.data.map((t) => (
            <Card key={t.case.caseId}>
              <Txt>{`${t.case.date} · ${t.case.caseId} · ${summary(t.case)}`}</Txt>
              <Txt muted>{`${daysLeft(t, now)} days left`}</Txt>
              <Button
                title={`Restore ${t.case.caseId}`}
                subtle
                onPress={() => void restore(t).catch(failed)}
              />
            </Card>
          ))}
        </Accordion>
      )}
    </>
  );
}
