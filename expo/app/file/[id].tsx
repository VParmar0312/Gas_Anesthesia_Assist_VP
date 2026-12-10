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
  preferencesStore,
  useStore,
} from "../../services/data";
import { caseProblems } from "../../content/acgme/caseModel";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import { buildShowScript, canInjectFill } from "../../content/acgme/fillScript";
import {
  initialFiling,
  nextFiling,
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
import MatchCardView from "../../features/filing/MatchCardView";
import CopyFields from "../../features/filing/CopyFields";
import { feel } from "../../services/haptics";
import {
  authenticate,
  deviceCanLock,
  lastDeviceAuthAt,
} from "../../services/deviceAuth";
import { filingNeedsAuth, lockSetting } from "../../content/appLock";
import AcgmeTab, {
  AcgmeTabHandle,
  webViewAvailable,
} from "../../features/filing/AcgmeTab";

const STATUS: Record<string, string> = {
  draft: "Missing an ACGME field",
  ready: "Ready to file",
  submitted: "Submitted, not yet seen on your ACGME list",
  filed: "Filed",
  changed: "Changed in Gas since filing",
};

export default function FileCase() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: cases, loaded } = useStore(acgmeCaseStore);
  const { data: states } = useStore(filingStore);
  const { data: learned } = useStore(acgmeSiteStore);
  const tab = useRef<AcgmeTabHandle>(null);
  // L-22: nonces handed to injected scripts that have not replied yet. Kept in a ref so a reply arriving before the
  // next render is still matched.
  const waiting = useRef<string[]>([]);
  const [flow, setFlow] = useState<Flow>(startFlow());
  const [url, setUrl] = useState("");
  const [showPage, setShowPage] = useState(true);
  // L-20: with the app lock off, ACGME's page and Submit ask for Face ID (or the passcode) first.
  const { data: prefs } = useStore(preferencesStore);
  const lock = lockSetting(prefs);
  const [canLock, setCanLock] = useState<boolean | null>(null);
  const [authAt, setAuthAt] = useState(lastDeviceAuthAt());
  React.useEffect(() => {
    void deviceCanLock().then(setCanLock);
  }, []);
  const guarded = () =>
    !lock.on &&
    (canLock === null ||
      filingNeedsAuth({
        setting: lock,
        deviceCanLock: canLock,
        lastAuthAt: authAt,
        now: Date.now(),
      }));
  const confirmIdentity = async () => {
    const ok = await authenticate("File to ACGME");
    if (ok) setAuthAt(lastDeviceAuthAt());
    return ok;
  };
  const c = cases.find((x) => x.caseId === id);
  const intended = useMemo(() => (c ? intendedValues(c) : []), [c]);

  if (!c)
    return (
      <Screen title="File to ACGME" back>
        <Txt>{loaded ? "This case is no longer saved." : "Loading…"}</Txt>
      </Screen>
    );

  const complete = caseProblems(c).length === 0;
  const state = states[c.caseId] ?? initialFiling(complete);
  const site = siteWith(learned);
  const ctx = { map: fieldMap, c, intended, learned, now: new Date() };
  const fields = copyFields(intended);

  const record = (event: FilingEvent) =>
    filingStore.update((s) => ({
      ...s,
      [c.caseId]: nextFiling(s[c.caseId] ?? initialFiling(complete), event),
    }));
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
    if (r.data) run(onTabMessage(ctx, flow, r.data));
  };

  const run = ({ flow: next, effects }: { flow: Flow; effects: Effect[] }) => {
    setFlow(next);
    for (const e of effects) {
      if (e.type === "inject") inject(e.script);
      else if (e.type === "learned")
        void acgmeSiteStore.update(() => e.learned);
      else {
        void record(e.event);
        // B-12: the wrist tap is the confirmation that ACGME has the case (read back from the list).
        if (e.event.type === "listRead" && e.event.found) feel("caseFiled");
      }
    }
  };

  const path = candidatePath(url);
  const onEntry = canInjectFill(url, site, "entry");
  const onList = canInjectFill(url, site, "list");
  const next = readyToFile(cases, states).filter((x) => x.caseId !== c.caseId);

  const submit = async () => {
    if (!flow.card) return;
    if (guarded() && !(await confirmIdentity())) return;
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
      {!complete ? (
        <Notice>{`Still missing for ACGME: ${caseProblems(c).join(", ")}. Gas fills what it has; set the rest on ACGME's page.`}</Notice>
      ) : null}
      {flow.note ? <Notice>{flow.note}</Notice> : null}

      {!native ? (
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
          <Txt size={14}>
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
        <MatchCardView
          card={flow.card}
          caseId={c.caseId}
          onShowMe={(row) => {
            setShowPage(true);
            inject(buildShowScript(row.label, site));
          }}
          onReadAgain={() => run(readAgain(ctx))}
          onSubmit={submit}
        />
      ) : null}

      {flow.step === "submitted" ? (
        <Card tone="amber">
          <Txt bold>Submitted; confirming</Txt>
          <Txt size={14}>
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
        <Card tone="green">
          <Txt bold>{`Filed · ACGME case ${flow.acgmeCaseNumber ?? ""}`}</Txt>
          <Txt size={14}>Gas found this case on your ACGME list.</Txt>
          {next.length ? (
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

      {native ? (
        <>
          <Button
            subtle
            title={showPage ? "Hide ACGME's page" : "Show ACGME's page"}
            onPress={() => setShowPage(!showPage)}
          />
          {guarded() ? (
            <Card tone="blue">
              <Txt size={14}>
                The app lock is off, so Gas asks before it shows your ACGME
                account.
              </Txt>
              <Button
                title="Confirm with Face ID"
                onPress={() => void confirmIdentity()}
              />
            </Card>
          ) : null}
          <AcgmeTab
            ref={tab}
            visible={showPage && !guarded()}
            height={560}
            onUrl={setUrl}
            onLoaded={(u) => {
              setUrl(u);
              run(onPageLoaded(ctx, flow, u));
            }}
            onMessage={hear}
            fallback={null}
          />
          <Accordion title="Copy the values instead">{copyList}</Accordion>
          {learned.entryPath ? (
            <Button
              subtle
              title="Forget the ACGME pages Gas learned"
              onPress={() => void acgmeSiteStore.update(() => ({}))}
            />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
