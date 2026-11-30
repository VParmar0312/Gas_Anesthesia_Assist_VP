/** D-35: export the ACGME-shaped cases as CSV, a JSON backup, or a printable summary (Print > Save as PDF). */
import React, { useState } from "react";
import { Accordion, AsyncButton, Check, Notice, Txt } from "../components/ui";
import { acgmeCaseStore, preferencesStore, useStore } from "../services/data";
import { exportText } from "../services/export";
import {
  acgmeCasesCsv,
  acgmeCasesJson,
  credentialingHtml,
} from "../content/acgme/exportCases";
import { deriveRequirements } from "../content/cases";
import { localDate } from "./QuickLog";

export default function ExportCases() {
  const { data: cases, loaded } = useStore(acgmeCaseStore);
  const [includePrivate, setIncludePrivate] = useState(false);
  const [message, setMessage] = useState("");
  const stamp = localDate();
  // D-36: remember the last export so the graduation reminder knows a copy exists.
  const remember = () =>
    preferencesStore.update((p) => ({
      ...p,
      lastExportAt: new Date().toISOString(),
    }));
  return (
    <Accordion title="Export cases" tone="blue">
      <Txt muted size={13}>
        {`${cases.length} cases. Exports stay on this device until you share them; choose where they go.`}
      </Txt>
      <Check
        label="Include private labels, notes, tags and complications in the CSV"
        checked={includePrivate}
        onPress={() => setIncludePrivate((v) => !v)}
      />
      <AsyncButton
        title="Export CSV"
        action={async () => {
          if (!loaded) throw Error("Cases are still loading.");
          await exportText(
            `gas-cases-${stamp}.csv`,
            acgmeCasesCsv(cases, includePrivate),
            "text/csv",
          );
          await remember();
          setMessage("CSV exported.");
        }}
      />
      <AsyncButton
        title="Export full backup (JSON)"
        action={async () => {
          if (!loaded) throw Error("Cases are still loading.");
          await exportText(
            `gas-cases-${stamp}.json`,
            acgmeCasesJson(cases, new Date()),
          );
          await remember();
          setMessage(
            "Backup exported. It contains your private notes: keep it somewhere safe.",
          );
        }}
      />
      <AsyncButton
        title="Printable summary (open, then Print > Save as PDF)"
        action={async () => {
          if (!loaded) throw Error("Cases are still loading.");
          const html = credentialingHtml(
            cases,
            deriveRequirements([], cases),
            new Date(),
          );
          await exportText(`gas-case-summary-${stamp}.html`, html, "text/html");
          await remember();
          setMessage("Summary exported. It has no private fields.");
        }}
      />
      {message ? <Notice>{message}</Notice> : null}
    </Accordion>
  );
}
