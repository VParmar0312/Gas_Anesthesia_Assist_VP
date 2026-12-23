/** D-36 graduation export reminder and D-29 year-in-program mismatch warning, shown at the top of the Log tab. */
import { useLocalDay } from "../services/useServiceDay";
import { dateTitle, datesInWords, dayTitleIn } from "../utils/dayTitle";
import React, { useState } from "react";
import { AsyncButton, Button, Card, Notice, Txt } from "../components/ui";
import { SymbolGlyph } from "../components/ui/clinical";
import { acgmeCaseStore, caseRecords, filingStore, preferencesStore, useStore, workspaceStore } from "../services/data";
import { backupWithFilings } from "../services/filingRestore";
import { fixLoggedYears } from "../services/workspaceLog";
import { exportText } from "../services/export";
import {
  acgmeCasesJson,
  credentialingHtml,
} from "../content/acgme/exportCases";
import {
  graduationPrompt,
  yearMismatches,
  expectedYear,
} from "../content/acgme/graduation";
import { deriveRequirements } from "../content/cases";
import { mustReadLog, useGivenLog } from "./log/useGivenLog";
import { useProgressLog } from "./log/useProgressLog";
import { withoutSamples } from "../content/sample";

export default function LogNotices() {
  const { data: prefs } = useStore(preferencesStore);
  const { data: cases, loaded: logLoaded } = useStore(acgmeCaseStore);
  const { exported, pagesLoaded } = useGivenLog();
  const loaded = logLoaded && pagesLoaded;
  const counting = useProgressLog();
  const [showMismatches, setShowMismatches] = useState(false);
  const today = useLocalDay();
  if (!prefs.residencyStart) return null;
  const residency = {
    start: prefs.residencyStart,
    years: prefs.residencyYears === "4" ? (4 as const) : (3 as const),
  };
  const prompt = graduationPrompt(residency, today, prefs.lastExportAt);
  // U3.7 (S-083): the welcome sample's year is never a mismatch to fix.
  const mismatched = yearMismatches(withoutSamples(cases), residency);
  const remember = () =>
    preferencesStore.update((p) => ({
      ...p,
      lastExportAt: new Date().toISOString(),
    }));
  return (
    <>
      {prompt && (
        <Card tone="amber" icon={<SymbolGlyph icon="caution" tone="amber" />}>
          <Txt bold>Keep a copy before you graduate</Txt>
          {/* S-172 fix: the prompt keeps the residency end as content/acgme/graduation.ts writes it (YYYY-MM-DD, pinned by
              tests/graduation.test.ts); the day is drawn in words here, as CitationPanel draws a checked date. */}
          <Txt>{datesInWords(prompt)}</Txt>
          {/* U3.5 (S-007): Log a case stays the Log tab's one filled button. */}
          <AsyncButton
            title="Export full backup (JSON)"
            subtle
            action={async () => {
              if (!loaded) throw Error("Cases are still loading.");
              mustReadLog();
              const { json, left } = await backupWithFilings(
                filingStore,
                acgmeCasesJson(cases, new Date(), exported),
                caseRecords.problems().unread.length,
              );
              await exportText(`gas-cases-${today}.json`, json);
              await remember();
              // The button shows it, as it shows any problem.
              if (left) throw Error(`Backup exported. ${left}`);
            }}
          />
          <AsyncButton
            title="Export printable summary"
            subtle
            action={async () => {
              if (!loaded) throw Error("Cases are still loading.");
              mustReadLog();
              await exportText(
                `gas-case-summary-${today}.html`,
                credentialingHtml(
                  exported,
                  deriveRequirements([], counting),
                  new Date(),
                ),
                "text/html",
              );
              await remember();
            }}
          />
        </Card>
      )}
      {mismatched.length > 0 && (
        <Card tone="amber" icon={<SymbolGlyph icon="caution" tone="amber" />}>
          <Txt
            bold
          >{`${mismatched.length} case${mismatched.length === 1 ? "" : "s"}: year in program differs from your residency dates`}</Txt>
          <Txt muted size={13}>
            {`Counted from your residency start (${dateTitle(residency.start)}). Fixing changes only your copy in Gas; check the same cases on ACGME yourself.`}
          </Txt>
          <Button
            title={showMismatches ? "Hide the cases" : "See the cases"}
            subtle
            expanded={showMismatches}
            onPress={() => setShowMismatches((v) => !v)}
          />
          {showMismatches &&
            mismatched
              .slice(0, 20)
              .map((c) => (
                <Txt
                  key={c.caseId}
                  size={13}
                >{`${dayTitleIn(c.date, today)} · ${c.caseId} · year ${c.yearInProgram} → ${expectedYear(residency, c.date)}`}</Txt>
              ))}
          {showMismatches && mismatched.length > 20 ? (
            <Txt muted size={13}>{`${mismatched.length - 20} more`}</Txt>
          ) : null}
          <Button
            title="Fix my year"
            subtle
            onPress={() =>
              void fixLoggedYears(workspaceStore, acgmeCaseStore, residency, new Date())
            }
          />
        </Card>
      )}
      {mismatched.length === 0 && !prompt ? null : (
        <Notice caution>
          {
            "These notes are from your own dates; ACGME is the system of record."
          }
        </Notice>
      )}
    </>
  );
}
