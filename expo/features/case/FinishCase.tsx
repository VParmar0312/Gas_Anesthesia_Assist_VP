import React from "react";
import { useRouter } from "expo-router";
import { Button, Heading, Txt } from "../../components/ui";
import { displayStatus } from "../../content/caseNow";
import { owed, type GasCase } from "../../content/caseWorkspace";
import { logView } from "../../content/onboarding";
import { preferencesStore, useStore } from "../../services/data";
import { useCurrentFilings } from "../filing/useCurrentFilings";
import { LogFlow } from "../LogFlow";
import { CASE_STATUS } from "./caseStatus";

/**
 * W-18, S-005: finish the case where it was worked. "Case done · log it" opens the log sheet (features/LogFlow.tsx),
 * which asks only for the ACGME fields the case still owes, one tap each, then shows the entry and logs it. A logged
 * case waits in the background for File all ready (W-10); a field answered later also fixes the logged copy.
 */
export function FinishCase({
  c,
  open,
  setOpen,
  setMessage,
}: {
  c: GasCase;
  open: boolean;
  setOpen: (v: boolean) => void;
  setMessage: (s: string) => void;
}) {
  const router = useRouter();
  const d = c.draft;
  const missing = owed(c);
  const { data: filing } = useCurrentFilings();
  const { data: prefs } = useStore(preferencesStore);
  const { acgme } = logView(prefs.role);
  const status = displayStatus(c, filing[d.caseId]?.status);
  if (status === "filed" || status === "submitted" || status === "changed")
    return (
      <Button
        subtle
        title={
          acgme
            ? CASE_STATUS[status] + " · Open the case log"
            : "Open the case log"
        }
        onPress={() => router.push("/(tabs)/log")}
      />
    );
  const needs = missing.join(", ").toLowerCase();
  return (
    <>
      <Heading>{c.loggedAt ? "Logged" : "Done with this case?"}</Heading>
      {c.loggedAt ? (
        <>
          <Txt muted size={15}>
            {!acgme
              ? "In your case log."
              : missing.length
                ? `In your case log; ${needs} still owed before it can be filed.`
                : "In your case log and ready to file. It waits under Log until you tap File all ready."}
          </Txt>
          {missing.length ? (
            <Button
              title={`Finish the log (${missing.length} to answer)`}
              onPress={() => setOpen(true)}
            />
          ) : null}
          <Button
            subtle
            title={acgme ? "Open the case log and filing" : "Open the case log"}
            onPress={() => router.push("/(tabs)/log")}
          />
        </>
      ) : (
        <>
          {missing.length ? (
            <Txt muted size={15}>
              Gas will ask for: {needs}.
            </Txt>
          ) : null}
        </>
      )}
      {open ? (
        <LogFlow
          c={c}
          acgme={acgme}
          onClose={(message) => {
            setOpen(false);
            if (message) setMessage(message);
          }}
        />
      ) : null}
    </>
  );
}
