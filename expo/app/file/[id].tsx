import { useCurrentFilings } from "../../features/filing/useCurrentFilings";
import { useFilingReviews } from "../../features/filing/useFilingReviews";
/**
 * D-22, D-31, W-10 (D-13, D-49, D-57; ADR-001 §3): file one logged case on ACGME from inside Gas. ACGME's page opens
 * in a tab the resident can show or hide; the first time, the resident signs in there and tells Gas which page is the
 * case entry form (checked against the field map before it is saved). Gas fills the form, shows the match card, and
 * presses ACGME's Submit only after the resident taps Submit in Gas. The case is `filed` only when Gas finds it on the
 * resident's ACGME case list. Without the native web view (web preview, older binary) the copy-fields list is offered.
 */
import React, { useMemo, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Accordion,
  Button,
  Card,
  Notice,
  Screen,
  Txt,
} from "../../components/ui";
import {
  acgmeCaseStore,
  acgmeSiteStore,
  filingStore,
  useStore,
} from "../../services/data";
import { caseProblems } from "../../content/acgme/caseModel";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import { buildShowScript, canInjectFill } from "../../content/acgme/fillScript";
import {
  initialFiling,
  applyFilingEvents,
  type FilingEvent,
} from "../../content/acgme/filingStatus";
import { candidatePath, siteWith } from "../../content/acgme/learnedSite";
import {
  Effect,
  Flow,
  learnPage,
  onPageLoaded,
  onTabMessage,
  readAgain,
  startFlow,
} from "../../content/acgme/filingFlow";
import {
  buildSubmitScript,
  confirmationFor,
} from "../../content/acgme/submitGate";
import { readyToFile } from "../../content/acgme/batch";
import {
  acceptMessage,
  expectReply,
  newNonce,
  postsReply,
  stampScript,
} from "../../content/acgme/messageGuard";
import { copyFields } from "../../content/acgme/structure";
import { cardMatches } from "../../content/acgme/matchCard";
import MatchCardView from "../../features/filing/MatchCardView";
import CopyFields from "../../features/filing/CopyFields";
import { feel } from "../../services/haptics";
import AcgmeTab, {
  AcgmeTabHandle,
  webViewAvailable,
} from "../../features/filing/AcgmeTab";
import { StoreHealth } from "../../features/StoreHealth";

const STATUS: Record<string, string> = {
  draft: "Missing an ACGME field",
  ready: "Ready to file",
  submitted: "Submitted, not yet seen on your ACGME list",
  filed: "Filed",
  changed: "Changed in Gas since filing",
};

export default function FileCase() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const filing = useStore(filingStore);
  const site = useStore(acgmeSiteStore);
  if (filing.error || site.error)
    return (
      <Screen title="File to ACGME" back>
        <StoreHealth />
      </Screen>
    );
  if (!filing.loaded || !site.loaded)
    return (
      <Screen title="File to ACGME" back>
        <Txt>Loading…</Txt>
      </Screen>
    );
  return <FilingSession key={id} id={id} />;
}

function FilingSession({ id }: { id: string }) {
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(acgmeCaseStore);
  const { data: states } = useCurrentFilings();
  const { data: learned } = useStore(acgmeSiteStore);
  const reviews = useFilingReviews();
  const tab = useRef<AcgmeTabHandle>(null);
  // L-22: nonces handed to injected scripts that have not replied yet. Kept in a ref so a reply arriving before the
  // next render is still matched.
  const waiting = useRef<string[]>([]);
  const [session, setFlow] = useState<Flow>(() => startFlow(states[id]));
  const pending = useRef<FilingEvent[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const [siteError, setSiteError] = useState(false);
  const sending = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [url, setUrl] = useState("");
  const [showPage, setShowPage] = useState(true);
  const c = cases.find((x) => x.caseId === id);
  const intended = useMemo(() => (c ? intendedValues(c) : []), [c]);

  if (!c)
    return (
      <Screen title="File to ACGME" back>
        {error ? (
          <StoreHealth />
        ) : (
          <Txt>{loaded ? "This case is no longer saved." : "Loading…"}</Txt>
        )}
      </Screen>
    );

  const complete = caseProblems(c).length === 0;
  const state = states[c.caseId] ?? initialFiling(complete);
  const savedFlow = startFlow(state);
  const flow =
    savedFlow.step === "filed" ||
    (savedFlow.step === "submitted" &&
      session.step !== "filed" &&
      session.step !== "submitted")
      ? savedFlow
      : session;
  if (flow.step !== "submitted" && flow.step !== "filed" && c.reconcile?.length)
    return (
      <Screen title="Review before filing" back>
        <Notice>
          Open To confirm in Log and check this case before filing.
        </Notice>
        <Button title="Open Log" onPress={() => router.replace("/log")} />
      </Screen>
    );
  const preparation = reviews?.get(c.caseId);
  if (flow.step !== "submitted" && flow.step !== "filed") {
    if (!reviews)
      return (
        <Screen title="Checking preparation" back>
          <StoreHealth />
        </Screen>
      );
    if (preparation)
      return (
        <Screen title="Review before filing" back>
          <Notice>
            Confirm the unanswered details in your preparation first.
          </Notice>
          <Button
            title="Review preparation"
            onPress={() => router.replace(`/case/${preparation}`)}
          />
        </Screen>
      );
  }
  const site = siteWith(learned);
  const ctx = { map: fieldMap, c, intended, learned, now: new Date() };
  const fields = copyFields(intended);

  const persist = async () => {
    const events = [...pending.current];
    try {
      await filingStore.update((s) => ({
        ...s,
        [c.caseId]: applyFilingEvents(
          s[c.caseId] ?? initialFiling(complete),
          events,
        ),
      }));
      pending.current = pending.current.filter((e) => !events.includes(e));
      setUnsaved(false);
      if (events.some((e) => e.type === "listRead" && e.found))
        feel("caseFiled");
    } catch {
      setUnsaved(true);
    }
  };
  const saveSite = (value: typeof learned) => {
    void acgmeSiteStore
      .update(() => value)
      .then(
        () => setSiteError(false),
        () => setSiteError(true),
      );
  };
  // L-22: every script that can reply gets a fresh nonce; only its reply moves the filing on, and only once.
  const inject = (script: string) => {
    if (!postsReply(script)) return tab.current?.inject(script);
    const nonce = newNonce();
    waiting.current = expectReply(waiting.current, nonce);
    tab.current?.inject(stampScript(script, nonce));
  };
  const hear = (data: string) => {
    const r = acceptMessage(waiting.current, data);
    waiting.current = r.outstanding;
    if (r.data) {
      sending.current = false;
      setSubmitting(false);
      run(onTabMessage(ctx, flow, r.data));
    }
  };

  const run = ({ flow: next, effects }: { flow: Flow; effects: Effect[] }) => {
    setFlow(next);
    for (const e of effects) {
      if (e.type === "inject") inject(e.script);
      else if (e.type === "learned") saveSite(e.learned);
      else {
        pending.current.push(e.event);
        void persist();
      }
    }
  };

  const path = candidatePath(url);
  const onEntry = canInjectFill(url, site, "entry");
  const onList = canInjectFill(url, site, "list");
  const next = (reviews ? readyToFile(cases, states, reviews) : []).filter(
    (x) => x.caseId !== c.caseId,
  );

  const submit = () => {
    if (!flow.card || sending.current || !tab.current) return;
    const confirmation = confirmationFor(c.caseId, intended, flow.card);
    const script = buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      flow.card,
      confirmation,
      site,
    );
    if (!script || !onEntry)
      return setFlow({
        ...flow,
        note: "Gas did not press Submit: the form is not open or the card is not ready. Read it again.",
      });
    sending.current = true;
    setSubmitting(true);
    // Invalidate earlier form reads. Only this submission may now reply.
    waiting.current = [];
    inject(script);
  };

  const copyList = (
    <CopyFields
      caseId={c.caseId}
      fields={fields}
      problems={[]}
      intro={`Copy each value into ACGME's case entry form for ${c.caseId}.`}
    />
  );
  const native = webViewAvailable();

  return (
    <Screen
      title="File to ACGME"
      subtitle={`${c.caseId} · ${c.date} · ${STATUS[state.status] ?? state.status}`}
      back
    >
      {siteError && (
        <Notice error>
          Could not remember this page. You may need to identify it again next
          time.
        </Notice>
      )}
      {unsaved && (
        <>
          <Notice error>
            Filing status was not saved on this phone. Retry saving before
            leaving. Check your ACGME list before any new submission.
          </Notice>
          <Button title="Retry saving status" onPress={() => void persist()} />
        </>
      )}
      {flow.step === "open" && !complete ? (
        <Notice>{`Still missing for ACGME: ${caseProblems(c).join(", ")}. Gas fills what it has; set the rest on ACGME's page.`}</Notice>
      ) : null}
      {flow.note ? <Notice>{flow.note}</Notice> : null}

      {!native && flow.step === "submitted" && (
        <Notice>
          Check this case on your ACGME list in the iPhone app. Do not submit
          again.
        </Notice>
      )}
      {!native && flow.step === "open" ? (
        <>
          <Txt>
            Filing inside Gas needs the iPhone app. Here, copy each value into
            ACGME&apos;s form.
          </Txt>
          {copyList}
        </>
      ) : null}

      {native && flow.step === "open" && !learned.entryPath ? (
        <Card tone="blue">
          <Txt bold>First time: show Gas the case entry form</Txt>
          <Txt size={15}>
            Sign in on ACGME&apos;s page below and open the form for adding a
            case. Then tap the button: Gas checks the form against its field map
            (labels and options only) and remembers the page on this phone.
          </Txt>
          <Button
            title="This is the case entry form"
            disabled={!path}
            onPress={() => path && run(learnPage(ctx, flow, "entry", path))}
          />
        </Card>
      ) : null}
      {native && flow.step === "open" && learned.entryPath && !onEntry ? (
        <Txt muted size={13}>
          Open ACGME&apos;s case entry form below; Gas fills it when it loads.
        </Txt>
      ) : null}
      {flow.step === "checking" ? (
        <Txt muted>Checking the form and filling it…</Txt>
      ) : null}

      {flow.step === "unhealthy" ? (
        <CopyFields
          caseId={c.caseId}
          fields={fields}
          problems={flow.problems ?? []}
        />
      ) : null}

      {flow.step === "filled" && flow.card ? (
        !submitting && !cardMatches(flow.card, intended, fieldMap.version) ? (
          <Card tone="amber">
            <Txt bold>Case updated in Gas</Txt>
            <Txt>
              Review the updated values before submitting. Gas will fill the
              form again.
            </Txt>
            <Button
              title="Update form"
              disabled={!onEntry}
              onPress={() => !sending.current && run(readAgain(ctx))}
            />
          </Card>
        ) : (
          <MatchCardView
            card={flow.card}
            caseId={c.caseId}
            onShowMe={(row) => {
              setShowPage(true);
              inject(buildShowScript(row.label, site));
            }}
            onReadAgain={() => !sending.current && run(readAgain(ctx))}
            submitting={submitting}
            onSubmit={submit}
          />
        )
      ) : null}

      {native && flow.step === "submitted" ? (
        <Card tone="amber">
          <Txt bold>Submitted; confirming</Txt>
          {flow.caseDate && flow.caseDate !== c.date ? (
            <Txt>
              Gas is checking the submitted date ({flow.caseDate}). Your log now
              shows {c.date}.
            </Txt>
          ) : null}
          <Txt size={15}>
            {learned.listPath
              ? "Open your ACGME case list below. Gas reads it and marks the case filed when it finds it."
              : "Open the page that lists your ACGME cases, then tap the button so Gas can confirm the case is there."}
          </Txt>
          {!learned.listPath ? (
            <Button
              title="This page is my case list"
              disabled={!path}
              onPress={() => path && run(learnPage(ctx, flow, "list", path))}
            />
          ) : (
            <Button
              title="Check again"
              disabled={!onList}
              onPress={() => run(onPageLoaded(ctx, flow, url))}
            />
          )}
        </Card>
      ) : null}

      {flow.step === "filed" ? (
        <Card tone={state.status === "changed" ? "amber" : "green"}>
          <Txt
            bold
          >{`${state.status === "changed" ? "Changed since filing" : "Filed"} · ACGME case ${flow.acgmeCaseNumber ?? ""}`}</Txt>
          <Txt size={15}>
            {state.status === "changed"
              ? "Review the existing entry on ACGME. Gas has not changed it."
              : "Gas found this case on your ACGME list."}
          </Txt>
          {unsaved ||
          state.status === "submitted" ||
          state.status === "ready" ||
          state.status === "draft" ? null : next.length ? (
            <Button
              title={`Next ready case (${next.length} left)`}
              onPress={() => router.replace(`/file/${next[0].caseId}`)}
            />
          ) : (
            <Txt muted size={13}>
              No other cases are ready to file.
            </Txt>
          )}
        </Card>
      ) : null}

      {native && flow.step !== "filed" ? (
        <>
          <Button
            subtle
            title={showPage ? "Hide ACGME's page" : "Show ACGME's page"}
            expanded={showPage}
            onPress={() => setShowPage(!showPage)}
          />
          <AcgmeTab
            ref={tab}
            visible={showPage}
            height={560}
            onUrl={setUrl}
            onLoaded={(u) => {
              setUrl(u);
              if (!sending.current) run(onPageLoaded(ctx, flow, u));
            }}
            onMessage={hear}
            fallback={null}
          />
          {flow.step !== "submitted" && (
            <Accordion title="Copy the values instead">{copyList}</Accordion>
          )}
          {learned.entryPath ? (
            <Button
              subtle
              title="Forget the ACGME pages Gas learned"
              onPress={() => saveSite({})}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
