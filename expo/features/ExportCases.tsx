/**
 * D-35: export the ACGME-shaped cases as CSV, the full backup (S-097), or the credentialing summary. On the phone the summary
 * opens the iOS print sheet, where Share or Save to Files gives a PDF (expo-print, D-35a); on the web it downloads as
 * printable HTML (Print > Save as PDF).
 */
import React, { useState } from "react";
import { Platform } from "react-native";
import * as Print from "expo-print";
import { Accordion, AsyncButton, Check, Notice, Txt } from "../components/ui";
import { BACKUP_NOTE, backedUp, fullBackup, mustReadLog } from "../services/backup";
import { acgmeCaseStore, caseRecords, preferencesStore, useStore } from "../services/data";
import { useGivenLog } from "./log/useGivenLog";
import { useProgressLog } from "./log/useProgressLog";
import { exportText } from "../services/export";
import { Revealed } from "./Refused";
import {
  acgmeCasesCsv,
  credentialingHtml,
} from "../content/acgme/exportCases";
import { deriveRequirements } from "../content/cases";
import { localDate } from "./QuickLog";
import { withoutSamples } from "../content/sample";
import { notInFile } from "../content/storeHealth";
import { counted } from "../utils/counted";

export default function ExportCases() {
  const { data: cases, loaded: logLoaded, error } = useStore(acgmeCaseStore);
  const { exported, pagesLoaded } = useGivenLog();
  const loaded = logLoaded && pagesLoaded;
  const counting = useProgressLog();
  const [includePrivate, setIncludePrivate] = useState(false);
  const [said, setSaid] = useState({ n: 0, text: "", left: false });
  /** Amber when the file leaves something out (S-467). A new key for each export, so the same result shows again. */
  const say = (text: string, left: string) =>
    setSaid((v) => ({ n: v.n + 1, text: [text, left].filter(Boolean).join(" "), left: !!left }));
  const stamp = localDate();
  const unread = () => caseRecords.problems().unread.length;
  // D-36: remember the last export so the graduation reminder knows a copy exists.
  const remember = () =>
    preferencesStore.update((p) => ({
      ...p,
      lastExportAt: new Date().toISOString(),
    }));
  return (
    <Accordion title="Export cases" tone="slate">
      <Txt muted role="secondary">
        {/* U3.7 (S-083): the welcome sample is not exported, so it is not counted here. */}
        {/* S-788: a log that could not be read has no count. */}
        {`${error || !logLoaded ? "" : `${counted(withoutSamples(cases).length, "case")}. `}Exports stay on this device until you share them; choose where they go.`}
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
          const shared = await exportText(
            `gas-cases-${stamp}.csv`,
            acgmeCasesCsv(exported, includePrivate),
            "text/csv",
          );
          if (shared === false) return;
          await remember();
          say("CSV exported.", notInFile(unread()));
        }}
      />
      <AsyncButton
        title="Export full backup (JSON)"
        action={async () => {
          if (!loaded) throw Error("Cases are still loading.");
          const at = new Date();
          const { json, left } = await fullBackup(at);
          if ((await exportText(`gas-backup-${stamp}.json`, json)) === false) return;
          await backedUp(at);
          say(`Backup exported. ${BACKUP_NOTE}`, left);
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
            unread(),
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
          say("Summary exported. It has no private fields.", notInFile(unread()));
        }}
      />
      {said.text ? (
        <Revealed key={said.n} say={said.text}>
          <Notice caution={said.left}>{said.text}</Notice>
        </Revealed>
      ) : null}
    </Accordion>
  );
}
