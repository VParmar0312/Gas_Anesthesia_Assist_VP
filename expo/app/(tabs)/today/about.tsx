import Recovery from "../../../features/Recovery";
import { Revealed } from "../../../features/Refused";
import AiConsent from "../../../features/AiConsent";
import { AppLockSettings, Private } from "../../../features/AppLock";
import { ShiftReminderSettings } from "../../../features/FilingReminder";
import { StoreUnread } from "../../../features/StoreHealth";
import React, { useState } from "react";
import { View } from "react-native";
import {
  Screen,
  Txt,
  Heading,
  Choice,
  sentence,
  Field,
  AsyncButton,
  Notice,
  Accordion,
  Button,
  ScreenSkeleton,
} from "../../../components/ui";
import { useLoadingHold } from "../../../components/ui/useLoadingHold";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { prefsBackTarget } from "../../../content/routes";
import { acgmeHostMode, hostLabel } from "../../../content/acgme/devSite";
import {
  preferencesStore,
  appLockStore,
  caseStore,
  caseRecords,
  gasStorage,
  useStore,
  Preferences,
  workspaceStore,
  myChecklistStore,
  entryNoteStore,
  attendingPrefsStore,
  drugSetStore,
  planTemplateStore,
  phraseStore,
  filingStore,
  homeResidency,
} from "../../../services/data";
import { workspaceJson } from "../../../content/workspaceBackup";
import { casesCsv, mergeCases, olderToShare } from "../../../content/cases";
import { rawExport } from "../../../services/caseRecords";
import { exportText } from "../../../services/export";
import { backupWithFilings } from "../../../services/filingRestore";
import { notInFile } from "../../../content/storeHealth";
import { AFTER_PHONE_BACKUP, lastBackupLine, NOT_IN_PHONE_BACKUP, PHONE_BACKUP } from "../../../content/backupNudge";
import { BACKUP_NOTE, backUpGas, mustReadCases } from "../../../services/backup";
import { pickTextFile } from "../../../services/pickText";
import { contentVersion } from "../../../content/sources";
import Constants from "expo-constants";
import { buildLabel } from "../../../utils/buildInfo";
import { attribution, imageCredits } from "../../../content/imageCredits";
import { chooseUse, USE_MODES } from "../../../content/useModes";
import { judgmentReminder } from "../../../content/judgment";
import { Feedback } from "../../../features/Feedback";
import { residencyLastDay } from "../../../content/acgme/pace";
import { logView } from "../../../content/onboarding";
import { ResidencyForm } from "../../../features/TrainingSetup";
import { dateTitle } from "../../../utils/dayTitle";
import { homeDraftsToSave, homeName, markTyped, type HomeKey, type HomeTyped, withTrainingDepth } from "../../../content/onboarding";
import { useSaveBeforeLock } from "../../../features/useSaveBeforeLock";
import { useLocalDay } from "../../../services/useServiceDay";
import { LaunchReadout } from "../../../features/LaunchReadout";
import { useAccount } from "../../../features/useAccount";
import { GLOVE_TAB_BAR_NOTICE } from "../../../content/shell";
import { useNativeShellPossible } from "../../../services/shell";
import { crashProbe } from "../../../features/dev/crashProbe";
import { clearShared } from "../../../content/sharedValues";
import { useRestoreBackup } from "../../../features/preferences/useRestoreBackup";
/** S-049: Back from Preferences returns to the tab whose header opened it (content/routes.ts prefsBackTarget). */
function backTo(
  from: string | undefined,
  router: ReturnType<typeof useRouter>,
): (() => void) | undefined {
  const root = prefsBackTarget(from);
  // UltraCode 0.9: with typed routes (written by Metro) a plain string is not an Href; prefsBackTarget only returns a
  // tab path it has checked against TAB_ROOTS.
  return root ? () => router.navigate(root as Href) : undefined;
}

/** U3.7 fix pass 2: "Usual attending not saved: that looks like patient information. …" (homeName's reason). */
function refusedLine(key: "homeSite" | "homeAttending", reason: string): string {
  const field = key === "homeSite" ? "Main site" : "Usual attending";
  return `${field} not saved: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`;
}

/** C2.R: the page's own folds, so all six titles are one size at the largest text (Accordion `peers`). */
const FOLDS = [
  "You: role, use, attending preferences, reminders, notes, account",
  "Appearance: theme, contrast, glove mode, haptics",
  "Privacy & suggestions: app lock, AI, what leaves the phone",
  "Data: export, backup, import, recovery",
  "Feedback: what you saw, with the build filled\u00a0in",
  "About Gas: version and image credits",
];

function SettingsForm() {
  const account = useAccount();
  const router = useRouter();
  const { from, feedback } = useLocalSearchParams<{
    from?: string;
    /** S-010: "1" from the header Feedback item: the feedback row opens unfolded. */
    feedback?: string;
  }>();
  const { data: p, loaded } = useStore(preferencesStore);
  // U4.8 fix (a): shared tool values are cleared after this long away from Gas, the app lock's own timeout (its
  // setting, or the default), whether or not the lock is on (content/sharedValues.ts clearWhenAway).
  const { data: lock } = useStore(appLockStore);
  const awayMinutes = `${lock.timeoutMinutes} minute${lock.timeoutMinutes === 1 ? "" : "s"}`;
  // U1.8: the native tab bar keeps its size until Gas reopens; the JavaScript bar resizes at once.
  const nativeShell = useNativeShellPossible();
  const [institution, setInstitution] = useState(p.institution),
    [contact, setContact] = useState(p.emergencyContact),
    [concentrations, setConcentrations] = useState(p.concentrations),
    [backup, setBackup] = useState(""),
    [restore, setRestore] = useState(""),
    [message, setMessage] = useState(""),
    [toCheck, setToCheck] = useState(false),
    [restoreFailed, setRestoreFailed] = useState(""),
    [leftOut, setLeftOut] = useState({ n: 0, from: "", text: "" }),
    [failure, setFailure] = useState(""),
    [homeSite, setSiteDraft] = useState(p.homeSite ?? ""),
    [homeAttending, setAttendingDraft] = useState(p.homeAttending ?? ""),
    [nameProblem, setNameProblem] = useState<{
      key: "homeSite" | "homeAttending";
      text: string;
    } | null>(null);
  /** S-872: `check` when the message asks for something before filing, so it is drawn as a caution. */
  const tell = (text: string, check = false) => {
    setMessage(text);
    setToCheck(check);
  };
  // S-499: drawn outside <Private>, as `message` is: a restore can end after Gas has locked and its button is gone.
  const onRestoreError = (reason: string) => {
    setRestoreFailed(reason);
    setMessage("");
  };
  const today = useLocalDay();
  const residency = homeResidency();
  const [datesOpen, setDatesOpen] = useState(false);
  // U3.7 (S-083, review fix): the main site and usual attending from the first-run sheet, kept when the field is left
  // or Return is pressed, under the log sheet's rules for typed names (content/onboarding.ts homeName). Empty clears it.
  // Fix pass 2 (states): a refused name is not saved (the saved one stays), and the line saying so sits directly under
  // the field it refused, naming that field and why.
  // S-181 (review fix): which field was typed in since its last save, and from what; only those are saved by the lock.
  const typed = React.useRef<HomeTyped>({});
  const typing = (key: HomeKey) => {
    typed.current = markTyped(typed.current, key, preferencesStore.snapshot().data, preferencesStore.recoveries);
  };
  const setHomeSite = (v: string) => {
    typing("homeSite");
    setSiteDraft(v);
  };
  const setHomeAttending = (v: string) => {
    typing("homeAttending");
    setAttendingDraft(v);
  };
  // S-219: after a reset, a restore or an erase both fields show what is stored now, so leaving one later cannot write
  // the old text back. An ordinary save does not run this, so the text being typed stays.
  React.useEffect(() => {
    let seen = preferencesStore.recoveries;
    return preferencesStore.subscribe(() => {
      if (preferencesStore.recoveries === seen) return;
      seen = preferencesStore.recoveries;
      const stored = preferencesStore.snapshot().data;
      setHomeSite(stored.homeSite ?? "");
      setHomeAttending(stored.homeAttending ?? "");
      typed.current = {};
      setNameProblem(null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one subscription; the setters use only refs and state setters.
  }, []);
  const saveHome = (key: "homeSite" | "homeAttending", raw: string) => {
    typed.current = { ...typed.current, [key]: undefined };
    const kept = homeName(raw);
    if (kept.problem) return setNameProblem({ key, text: refusedLine(key, kept.problem) });
    setNameProblem(null);
    void preferencesStore
      .update((v) => ({ ...v, [key]: kept.value }))
      .catch((e) => setFailure(e.message));
  };
  const nameRefusal = nameProblem ? <Notice error>{nameProblem.text}</Notice> : null;
  // S-181: the drafts live here, outside <Private>, so they come back after unlock; and what is typed but not yet saved
  // is saved as the lock or the background cover hides the fields, under the same rules (a refusal shows after unlock).
  // Review fix: only a field typed in since its last save, and never over a reset, a restore or an erase made since.
  useSaveBeforeLock(() => {
    const drafts = { homeSite, homeAttending };
    const stored = preferencesStore.snapshot().data;
    for (const key of homeDraftsToSave(drafts, stored, typed.current, preferencesStore.recoveries))
      saveHome(key, drafts[key]);
  });
  const update = (key: keyof Preferences, value: string) => {
    void preferencesStore
      .update((v) => ({ ...v, [key]: value }))
      .catch((e) => setFailure(e.message));
  };
  /** S-467: what an export left out, drawn under its own button and naming the file; a new key shows it again each time. */
  const say = (from: string, left: string) =>
    setLeftOut((v) => ({ n: v.n + 1, from, text: left && `${from} exported. ${left}` }));
  const leftOutOf = (from: string) =>
    leftOut.from === from && leftOut.text ? (
      <Revealed key={leftOut.n} say={leftOut.text}>
        <Notice caution>{leftOut.text}</Notice>
      </Revealed>
    ) : null;
  // C1.1: the restore itself is features/preferences/useRestoreBackup.ts.
  const restoreBackup = useRestoreBackup({
    homeSite,
    homeAttending,
    setHomeSite,
    setHomeAttending,
    setInstitution,
    setContact,
    setConcentrations,
    setMessage: tell,
  });
  return (
    <Screen title="Preferences & data" back onBack={backTo(from, router)}>
      <StoreUnread store={preferencesStore} />
      {failure ? <Notice error>{failure}</Notice> : null}
      {/* S-057 (owner, run 137): five groups that open on tap (03 §IA: You · Appearance · Privacy & suggestions · Data ·
          About); no setting removed. */}
      <Accordion title="You: role, use, attending preferences, reminders, notes, account" tone="slate" peers={FOLDS}>
        <Choice
          label="Home workspace"
          display={sentence}
          options={["resident", "attending", "student"]}
          value={p.role}
          // S-010 review: the role here moves the case checklist depth as the training card does.
          onChange={(v) =>
            void preferencesStore
              .update((x) =>
                withTrainingDepth({ ...x, role: v as typeof x.role }, today),
              )
              .catch((e) => setFailure(e.message))
          }
        />
        {/* S-301: the start and length behind the pace and the year in program can be corrected after they are set. */}
        <Private fallback={null}>
        {logView(p.role).acgme ? (
          <View style={{ gap: 8 }}>
            {residency ? (
              <Txt muted role="body">
                {`Residency ${dateTitle(residency.start)} to ${dateTitle(residencyLastDay(residency))}`}
              </Txt>
            ) : null}
            <Button
              subtle
              title={residency ? "Change residency dates" : "Set residency dates"}
              expanded={datesOpen}
              onPress={() => setDatesOpen(!datesOpen)}
            />
          </View>
        ) : null}
        </Private>
        {logView(p.role).acgme && datesOpen ? (
          <ResidencyForm saved={residency} onSaved={() => setDatesOpen(false)} />
        ) : null}
        <Choice
          label="How you use Gas"
          options={USE_MODES.map((m) => m.label)}
          value={USE_MODES.find((m) => m.id === p.use)?.label ?? ""}
          onChange={(label) => {
            const m = USE_MODES.find((x) => x.label === label);
            if (m)
              void preferencesStore
                .update((v) => chooseUse(v, m.id))
                .catch((e) => setFailure(e.message));
          }}
        />
        <Txt muted role="secondary">
          {USE_MODES.find((m) => m.id === p.use)?.firsts ??
            "Choose one to set what comes first on Today and the default view below."}
        </Txt>
        <Choice
          label="Default view"
          options={["Quick", "In-depth"]}
          value={p.mode === "learn" ? "In-depth" : "Quick"}
          onChange={(v) => update("mode", v === "In-depth" ? "learn" : "quick")}
        />
        {/* S-173: the stored main site and usual attending are the resident's own, so they are not drawn while Gas is
            locked (the web has no lock). */}
        <Private fallback={null}>
          <Field
            label="Main site"
            value={homeSite}
            onChange={setHomeSite}
            onBlur={() => saveHome("homeSite", homeSite)}
            onSubmit={() => saveHome("homeSite", homeSite)}
            placeholder="As on your ACGME list"
          />
          {nameProblem?.key === "homeSite" ? nameRefusal : null}
          <Field
            label="Usual attending"
            value={homeAttending}
            onChange={setHomeAttending}
            onBlur={() => saveHome("homeAttending", homeAttending)}
            onSubmit={() => saveHome("homeAttending", homeAttending)}
            placeholder="As on your ACGME list"
          />
          {nameProblem?.key === "homeAttending" ? nameRefusal : null}
          <Txt muted role="secondary">
            A new case starts with these until you log one with its own.
          </Txt>
        </Private>
        <Choice
          label="Ask for the attending's preferences after a case"
          display={sentence}
          options={["on", "off"]}
          value={p.askPreferences ?? "on"}
          onChange={(v) => update("askPreferences", v)}
        />
        <Button
          title="Open case log (all roles)"
          subtle
          onPress={() => router.push("/(tabs)/log")}
        />
        {/* S-514: what is saved here shows where it is needed (the emergency contact on OR and the crisis pages, the
            concentrations on Preflight); reading it back or saving over it here waits for the unlock. */}
        <Private>
        <Heading>Local institution notes</Heading>
        <Txt muted>
          Personal notes only; not an approved institutional content pack.
          Verify their owner and currency locally.
        </Txt>
        <AsyncButton
          title="Load saved local notes into editor"
          action={async () => {
            setInstitution(p.institution);
            setContact(p.emergencyContact);
            setConcentrations(p.concentrations);
          }}
        />
        <Field
          label="Institution / location label"
          value={institution}
          onChange={setInstitution}
        />
        <Field
          label="Local emergency contact or extension"
          value={contact}
          onChange={setContact}
        />
        <Field
          label="Locally verified preparation and concentration notes"
          value={concentrations}
          onChange={setConcentrations}
          multiline
        />
        <AsyncButton
          title="Save local notes"
          action={async () => {
            if (!loaded) throw Error("Preferences still loading.");
            await preferencesStore.update((v) => ({
              ...v,
              institution: institution.slice(0, 100),
              emergencyContact: contact.slice(0, 100),
              concentrations: concentrations.slice(0, 2000),
            }));
            tell("Local notes saved.");
          }}
        />
        </Private>
        <ShiftReminderSettings />
        {/* S-010 (packet 010): only on a build that can sign in; without a backend there is nothing to open. */}
        {account.available ? (
          <>
            <Heading>Account</Heading>
            <Button
              subtle
              title="Account (optional): sign in with an email code"
              onPress={() => router.push("/account")}
            />
          </>
        ) : null}
      </Accordion>
      <Accordion title="Appearance: theme, contrast, glove mode, haptics" tone="slate" peers={FOLDS}>
        <Choice
          label="Appearance"
          display={sentence}
          options={["system", "light", "dark"]}
          value={p.theme}
          onChange={(v) => update("theme", v)}
        />
        <Choice
          label="Contrast"
          display={sentence}
          options={["standard", "increased"]}
          value={p.contrast ?? "standard"}
          onChange={(v) => update("contrast", v)}
        />
        <Choice
          label="Glove mode"
          display={sentence}
          options={["off", "on"]}
          value={p.glove ?? "off"}
          onChange={(v) => update("glove", v)}
        />
        {nativeShell ? (
          <Txt muted role="secondary">
            {GLOVE_TAB_BAR_NOTICE}
          </Txt>
        ) : null}
        <Choice
          label="Slider input"
          display={sentence}
          options={["slider", "keypad"]}
          value={p.sliderEntry ?? "slider"}
          onChange={(v) => update("sliderEntry", v)}
        />
        {/* U4.8 (S-092, D-108): opt-in, off unless set; turning it off forgets every value kept. The label is D-108's
            wording. On | Off in the same order as Haptics below (fix: native feel), so the two binary choices never
            read in opposite orders. */}
        <Choice
          label="Offer these values in other tools"
          display={sentence}
          options={["on", "off"]}
          value={p.shareToolValues ?? "off"}
          onChange={(v) => {
            update("shareToolValues", v);
            if (v === "off") clearShared();
          }}
        />
        {/* U4.8 fix (copy): what the code does, in at most 20 words; the full rule is in Privacy. */}
        <Txt muted role="secondary">
          Offers weight, height, age and sex across tools. Never saved; cleared
          on lock, on close and after {awayMinutes} away.
        </Txt>
        <Choice
          label="Haptics"
          display={sentence}
          options={["on", "off"]}
          value={p.haptics ?? "on"}
          onChange={(v) => update("haptics", v)}
        />
        <Txt muted role="secondary">
          Haptics confirm a saved, imported or filed case with a tap; iOS turns
          them off when System Haptics is off in Settings → Sounds & Haptics.
          Glove mode makes every button at least 64 points tall and replaces
          sliders with large minus and plus buttons; hold a button to move
          faster. Slider input “Keypad” lets you type each value instead of
          dragging; it is remembered, and “Type a value” under any slider
          switches it too.
        </Txt>
        <Txt muted role="secondary">
          Screens slide only when you move between them, and not at all when
          Reduce Motion is on in iOS Settings → Accessibility → Motion.
        </Txt>
      </Accordion>
      <Accordion
        title="Privacy & suggestions: app lock, AI, what leaves the phone"
        tone="slate"
        peers={FOLDS}
      >
        <AppLockSettings />
        <AiConsent />
        <Heading>Privacy</Heading>
        <Txt>
          Cases, preferences and checklist state are stored locally with
          AsyncStorage, which is not encrypted storage. Do not enter patient
          identifiers. {PHONE_BACKUP} Files you export stay where you send them.
          Reference links open external sites. Native SDK, backup and network
          behavior require release-specific verification; this build does not
          promise zero transmission or PHI compliance.
        </Txt>
        <Txt>
          Without an account, the phone reaches only the source links you open,
          your calendar link if you connect one, and the ACGME site in the
          ACGME tab. Sign-in is optional and sends your email address to Gas’s
          server. The AI features above are off until you allow them; each then
          sends only what it describes, after the identifier check, and Gas
          keeps none of that text. Offline references are bundled.
        </Txt>
        {/* U4.8 (S-092, D-108): the full rule for "Offer these values in other tools" (Appearance). */}
        {/* U4.8 fix (copy): each clear named here is one the code makes (content/sharedValues.ts clearShared callers). */}
        <Txt>
          Offer these values in other tools is off unless you turn it on. When
          on, a weight, height, age or sex you type in a tool is offered in the
          other tools with the same field, with the time you typed it (and the
          day, if not today); nothing is filled until you tap it. The values
          are never saved or sent: they stay in memory on this phone only. They
          are cleared by Reset inputs, Clear shared values or turning the
          setting off, when Gas locks, when you come back after {awayMinutes}{" "}
          or more away from Gas (the app lock’s timeout, even with the lock
          off), and when Gas closes. An age of 90 or more is never offered.
        </Txt>
      </Accordion>
      <Accordion title="Data: export, backup, import, recovery" tone="slate" peers={FOLDS}>
        {/* S-499: every button here gives out, adds or replaces the resident's records, so none is drawn while locked. */}
        <Private>
        {/* S-097: one file with everything; each file below holds a part. */}
        <View style={{ gap: 8 }}>
          <AsyncButton
            title="Back up Gas"
            busyTitle="Making the file…"
            action={async () => {
              const left = await backUpGas();
              if (left !== null) say("Backup", left);
            }}
          />
          {leftOutOf("Backup")}
          <Txt>{lastBackupLine(p.lastBackupAt, today)}</Txt>
          <Txt>{`${PHONE_BACKUP} ${NOT_IN_PHONE_BACKUP} Before you change phones, make this file too and keep it off this phone. ${AFTER_PHONE_BACKUP}`}</Txt>
          <Txt muted role="secondary">{BACKUP_NOTE}</Txt>
        </View>
        <Heading>Export & recovery</Heading>
        <Notice caution>
          Exports may contain sensitive information entered by the user. Review
          before sharing. Native export uses the system share sheet; choose a
          trusted destination.
        </Notice>
        {/* S-395: said before a file is taken for a whole backup. */}
        <Txt>
          Each file below holds only a part. Your case templates, rotations and
          case targets are only in Back up Gas.
        </Txt>
        <AsyncButton
          subtle
          title="Export case backup (JSON)"
          action={async () => {
            await Promise.all([caseStore.load(), caseRecords.load()]);
            mustReadCases();
            if (caseStore.snapshot().error)
              throw Error(
                "Use raw recovery export while case storage has an error.",
              );
            const older = olderToShare(caseStore.snapshot().data);
            const shared = await exportText(
              "gas-cases.json",
              JSON.stringify(
                {
                  format: "gas-cases",
                  version: 1,
                  exportedAt: new Date().toISOString(),
                  cases: older.cases,
                },
                null,
                2,
              ),
            );
            if (shared !== false) say("Case backup (JSON)", [older.left, notInFile(caseRecords.problems().unread.length)].filter(Boolean).join(" "));
          }}
        />
        {leftOutOf("Case backup (JSON)")}
        <AsyncButton
          subtle
          title="Export plans and checklists (JSON)"
          action={async () => {
            // W-16: case records, My checklists and attending preferences; the case log has its own backup under Log.
            await Promise.all([
              workspaceStore.load(),
              myChecklistStore.load(),
              attendingPrefsStore.load(),
              drugSetStore.load(),
              planTemplateStore.load(),
              phraseStore.load(),
              entryNoteStore.load(),
            ]);
            for (const st of [
              workspaceStore,
              myChecklistStore,
              attendingPrefsStore,
              drugSetStore,
              planTemplateStore,
              phraseStore,
              entryNoteStore,
            ])
              if (st.snapshot().error)
                throw Error(
                  "Use raw recovery export while storage has an error.",
                );
            const { json, left } = await backupWithFilings(
              filingStore,
              workspaceJson(
                workspaceStore.snapshot().data,
                myChecklistStore.snapshot().data,
                attendingPrefsStore.snapshot().data,
                new Date(),
                drugSetStore.snapshot().data,
                planTemplateStore.snapshot().data,
                phraseStore.snapshot().data,
                entryNoteStore.snapshot().data,
              ),
              caseRecords.problems().unread.length,
            );
            const shared = await exportText("gas-plans-and-checklists.json", json);
            if (shared !== false) say("Plans and checklists (JSON)", left);
          }}
        />
        {leftOutOf("Plans and checklists (JSON)")}
        <Accordion title="Restore a Gas backup">
          <View style={{ gap: 12 }}>
            <Txt>
              Choose or paste any backup file Gas made. Records already on this
              phone stay as they are; only missing ones are added.
            </Txt>
            <AsyncButton
              subtle
              title="Choose a backup file"
              busyTitle="Restoring…"
              action={async () => {
                const f = await pickTextFile("backup");
                if (f) await restoreBackup(f.text);
              }}
              onError={onRestoreError}
            />
            <Field
              label="Backup JSON"
              value={restore}
              onChange={setRestore}
              multiline
            />
            <AsyncButton
              subtle
              title="Check and restore"
              action={async () => {
                await restoreBackup(restore);
                setRestore("");
              }}
              onError={onRestoreError}
            />
          </View>
        </Accordion>
        <AsyncButton
          subtle
          title="Export case history (CSV)"
          action={async () => {
            await Promise.all([caseStore.load(), caseRecords.load()]);
            mustReadCases();
            if (caseStore.snapshot().error)
              throw Error("Use raw export while case storage needs recovery.");
            const older = olderToShare(caseStore.snapshot().data);
            const shared = await exportText(
              "gas-cases.csv",
              casesCsv(older.cases),
              "text/csv",
            );
            if (shared !== false) say("Case history (CSV)", [older.left, notInFile(caseRecords.problems().unread.length)].filter(Boolean).join(" "));
          }}
        />
        {leftOutOf("Case history (CSV)")}
        <Accordion title="Import case backup">
          <Txt>
            Paste a JSON case backup. Matching records are deduplicated;
            conflicting IDs stop the entire import. Current records are
            retained.
          </Txt>
          <Field
            label="Case backup JSON"
            value={backup}
            onChange={setBackup}
            multiline
          />
          <AsyncButton
            subtle
            title="Validate and merge case backup"
            action={async () => {
              const parsed = JSON.parse(backup);
              if (parsed.format !== "gas-cases" || parsed.version !== 1)
                throw Error("Unsupported backup format/version.");
              await caseStore.update((v) => mergeCases(v, parsed.cases));
              setBackup("");
              tell("Backup merged successfully.");
            }}
          />
        </Accordion>
        <Accordion title="Storage recovery">
          <Txt>
            Raw export preserves current and legacy data for manual recovery,
            word for word: names in an older log&apos;s notes stay in that file.
            Restoring previous data replaces the current value, preserving a
            separate recovery copy first.
          </Txt>
          <AsyncButton
            subtle
            title="Export raw recovery data"
            action={async () => {
              const keys = (await gasStorage.getAllKeys()).filter(
                (k) =>
                  k.startsWith("gas:") ||
                  [
                    "anesthesia_case_logs",
                    "anesthesia_acgme_requirements",
                    "anesthesia_checklist_state",
                  ].includes(k),
              );
              // ADR-007 §7: the cases as Gas read them at launch; no case key is read from the phone again.
              const raw = await rawExport(gasStorage, caseRecords, keys);
              await exportText(
                "gas-raw-recovery.json",
                JSON.stringify(raw, null, 2),
              );
            }}
          />
        </Accordion>
        <Recovery />
        </Private>
      </Accordion>
      <Accordion
        title={"Feedback: what you saw, with the build filled\u00a0in"}
        tone="slate"
        peers={FOLDS}
        defaultOpen={feedback === "1"}
      >
        <Feedback from={from} />
      </Accordion>
      <Accordion title="About Gas: version and image credits" tone="slate" peers={FOLDS}>
        <Heading>About Gas</Heading>
        <Txt>Gas Anesthesia • {contentVersion}</Txt>
        <Txt>
          {buildLabel(
            Constants.expoConfig?.version,
            Constants.expoConfig?.extra?.buildCommit,
            Constants.expoConfig?.extra?.buildProfile,
            process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
          )}
        </Txt>
        <Txt>{hostLabel(acgmeHostMode())}</Txt>
        <LaunchReadout />
        <Txt>
          For trained anesthesia professionals. No clinical certification,
          regulatory clearance or institutional endorsement is implied.
        </Txt>
        <Txt>{judgmentReminder}</Txt>
        <Accordion title="Image credits" tone="slate">
          {imageCredits.length === 0 ? (
            <Txt muted>
              This build ships no third-party images. Images added later are
              openly licensed or original, and each is credited here.
            </Txt>
          ) : (
            imageCredits.map((c) => (
              <Txt key={c.file} role="secondary">
                {attribution(c)}
              </Txt>
            ))
          )}
        </Accordion>
      </Accordion>
      {restoreFailed && (
        <Revealed key={restoreFailed} say={restoreFailed}>
          <Notice error>{restoreFailed}</Notice>
        </Revealed>
      )}
      {message && (
        <Revealed key={message} say={message}>
          <Notice caution={toCheck}>{message}</Notice>
        </Revealed>
      )}
    </Screen>
  );
}

export default function Settings() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("today-about");
  const loaded = useLoadingHold(useStore(preferencesStore).loaded);
  return loaded ? (
    <SettingsForm />
  ) : (
    <Screen title="Preferences & data" back>
      <ScreenSkeleton shape="rows" label="Loading your preferences" />
    </Screen>
  );
}
