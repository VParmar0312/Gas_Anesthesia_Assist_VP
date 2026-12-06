/**
 * D-34: import a case list from a CSV file (D-34a) or by pasting CSV or tab-separated text. The paste is held in memory only (ADR-002 P0);
 * identifier columns are dropped unread, every row is shown with what Gas would add, and nothing is written until
 * "Add N". Added cases go to "To confirm" so the resident checks each one.
 */
import React, { useState } from "react";
import {
  Accordion,
  AsyncButton,
  Button,
  Card,
  Field,
  Notice,
  Txt,
} from "../components/ui";
import { acgmeCaseStore, useStore } from "../services/data";
import {
  readCaseList,
  ImportColumn,
  ImportRow,
} from "../content/acgme/caseImport";
import {
  defaultsFrom,
  cleanPrivateFields,
  staffNames,
} from "../content/acgme/quickLog";
import { describeFindings } from "../utils/deidentify";
import { pickTextFile } from "../services/pickText";
import { feel } from "../services/haptics";
import { localDate } from "./QuickLog";

export default function CaseImport() {
  const { data: cases } = useStore(acgmeCaseStore);
  const [pasted, setPasted] = useState("");
  const [read, setRead] = useState<{
    columns: { header: string; as: ImportColumn }[];
    rows: ImportRow[];
  } | null>(null);
  const [note, setNote] = useState("");
  const adding = read ? read.rows.filter((r) => !r.skip) : [];
  const dropped = read
    ? read.columns.filter((c) => c.as === "dropped").map((c) => c.header)
    : [];
  const findings = read ? read.rows.flatMap((r) => r.findings) : [];
  return (
    <Accordion title="Import a case list">
      {note ? <Notice>{note}</Notice> : null}
      {!read ? (
        <Card>
          <Txt muted size={13}>
            Choose or paste a spreadsheet or another app’s export (CSV or
            tab-separated, with a header row). It stays on this phone and is
            never saved:
            columns such as name, MRN or date of birth are dropped without being
            read, and every other cell is checked for identifiers. You see every
            row before anything is added.
          </Txt>
          <AsyncButton
            title="Choose a CSV file"
            action={async () => {
              const f = await pickTextFile("caseList");
              if (!f) return;
              const d = defaultsFrom(cases, localDate());
              setRead(readCaseList(f.text, cases, d));
              setPasted("");
              setNote("");
            }}
          />
          <Field
            label="Or paste the case list"
            value={pasted}
            onChange={setPasted}
            multiline
          />
          <Button
            title="Read the list"
            disabled={!pasted.trim()}
            onPress={() => {
              const d = defaultsFrom(cases, localDate());
              setRead(readCaseList(pasted, cases, d));
              setPasted("");
              setNote("");
            }}
          />
        </Card>
      ) : (
        <>
          <Card tone={dropped.length || findings.length ? "amber" : "blue"}>
            <Txt
              bold
            >{`${adding.length} to add · ${read.rows.length - adding.length} skipped`}</Txt>
            {dropped.length ? (
              <Txt
                size={13}
              >{`Columns dropped unread: ${dropped.join(", ")}`}</Txt>
            ) : null}
            {findings.length ? (
              <Txt
                size={13}
              >{`Removed from other cells: ${describeFindings(findings)}`}</Txt>
            ) : null}
            <Txt muted size={13}>
              {`Read as: ${read.columns
                .filter((c) => c.as !== "dropped" && c.as !== "ignored")
                .map((c) => `${c.header} → ${c.as}`)
                .join(", ")}`}
            </Txt>
          </Card>
          {read.rows.map((r) => {
            const c = r.draft;
            return (
              <Card key={c.caseId} tone={r.skip ? undefined : "green"}>
                <Txt
                  bold
                >{`${r.skip ? `Skipped (${r.skip === "duplicate" ? "duplicate" : "no date"}): ` : ""}${c.procedure ?? "No procedure"}`}</Txt>
                <Txt muted size={13}>
                  {[
                    c.date || "no date",
                    c.ageBand,
                    c.kind === "procedure"
                      ? `ASA ${c.asa}${c.emergency ? "E" : ""}`
                      : null,
                    c.kind === "procedure"
                      ? c.anesthesia.join(" + ") || "technique to set"
                      : null,
                    c.kind === "procedure" ? c.category : null,
                    c.attending || "attending to set",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Txt>
              </Card>
            );
          })}
          {adding.length ? (
            <AsyncButton
              title={`Add ${adding.length}`}
              action={async () => {
                const clean = adding.map(
                  (r) =>
                    cleanPrivateFields(r.draft, staffNames(cases, r.draft))
                      .case,
                );
                await acgmeCaseStore.update((v) => [
                  ...v,
                  ...clean.filter((c) => !v.some((x) => x.caseId === c.caseId)),
                ]);
                feel("caseImported");
                setRead(null);
                setNote(`${clean.length} added under To confirm`);
              }}
            />
          ) : null}
          <Button subtle title="Discard" onPress={() => setRead(null)} />
        </>
      )}
    </Accordion>
  );
}
