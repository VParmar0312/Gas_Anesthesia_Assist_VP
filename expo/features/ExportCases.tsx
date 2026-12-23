/**
 * D-35: export the ACGME-shaped cases as CSV, a JSON backup, or the credentialing summary. On the phone the summary
 * opens the iOS print sheet, where Share or Save to Files gives a PDF (expo-print, D-35a); on the web it downloads as
 * printable HTML (Print > Save as PDF).
 */
import React, { useState } from "react";
import { Platform } from "react-native";
import * as Print from "expo-print";
import { Accordion, AsyncButton, Check, Notice, Txt } from "../components/ui";
import { acgmeCaseStore, caseRecords, filingStore, preferencesStore, useStore } from "../services/data";
import { backupWithFilings } from "../services/filingRestore";
import { mustReadLog, useGivenLog } from "./log/useGivenLog";
import { useProgressLog } from "./log/useProgressLog";
import { exportText } from "../services/export";
import { Revealed } from "./Refused";
import {
  acgmeCasesCsv,
  acgmeCasesJson,
  credentialingHtml,
} from "../content/acgme/exportCases";
import { deriveRequirements } from "../content/cases";
import { localDate } from "./QuickLog";
import { withoutSamples } from "../content/sample";

export default function ExportCases() {
  const { data: cases, loaded: logLoaded } = useStore(acgmeCaseStore);
  const { exported, pagesLoaded } = useGivenLog();
  const loaded = logLoaded && pagesLoaded;
  const counting = useProgressLog();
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
    <Accordion title="Export cases" tone="slate">
      <Txt muted size={13}>
        {/* U3.7 (S-083): the welcome sample is not exported, so it is not counted here. */}
        {`${withoutSamples(cases).length} cases. Exports stay on this device until you share them; choose where they go.`}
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
          mustReadLog();
          await exportText(
            `gas-cases-${stamp}.csv`,
            acgmeCasesCsv(exported, includePrivate),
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
          mustReadLog();
          const { json, left } = await backupWithFilings(
            filingStore,
            acgmeCasesJson(cases, new Date(), exported),
            caseRecords.problems().unread.length,
          );
          await exportText(`gas-cases-${stamp}.json`, json);
          await remember();
          setMessage(
            `Backup exported. It contains your private notes and ACGME case numbers: keep it somewhere safe.${left ? ` ${left}` : ""}`,
          );
        }}
      />
      <AsyncButton
        title={
          Platform.OS === "web"
            ? "Printable summary (open, then Print > Save as PDF)"
            : "Summary as PDF (print, share or save to Files)"
        }
        action={async () => {
          if (!loaded) throw Error("Cases are still loading.");
          mustReadLog();
          const html = credentialingHtml(
            exported,
            deriveRequirements([], counting),
            new Date(),
          );
          if (Platform.OS === "web")
            await exportText(
              `gas-case-summary-${stamp}.html`,
              html,
              "text/html",
            );
          // The print sheet renders the HTML on the device; its Share button saves or sends it as a PDF.
          else await Print.printAsync({ html });
          await remember();
          setMessage("Summary exported. It has no private fields.");
        }}
      />
      {message ? (
        <Revealed key={message} say={message}>
          <Notice>{message}</Notice>
        </Revealed>
      ) : null}
    </Accordion>
  );
}
