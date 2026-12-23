/**
 * D-34: import a case list from a CSV file (D-34a) or by pasting CSV or tab-separated text. The paste is held in memory only (ADR-002 P0);
 * identifier columns are dropped unread, every row is shown with what Gas would add, and nothing is written until
 * "Add N". Added cases go to "To confirm" so the resident checks each one.
 */
import React, { useState } from "react";
import { View } from "react-native";
import {
  Accordion,
  AsyncButton,
  Button,
  Card,
  Check,
  Field,
  Notice,
  Txt,
} from "../components/ui";
import { acgmeCaseStore, caseRecords, filingStore, homeResidency, maybeSent, trashStore, useStore } from "../services/data";
import { addRows } from "../services/workspaceLog";
import {
  readCaseList,
  type CaseList,
  type ImportRow,
} from "../content/acgme/caseImport";
import {
  defaultsFrom,
  cleanPrivateFields,
  staffNames,
} from "../content/acgme/quickLog";
import { asGiven } from "../content/acgme/caseModel";
import { knownFacts } from "../content/caseWorkspace";
import { describeFindings } from "../utils/deidentify";
import { pickTextFile } from "../services/pickText";
import { feel } from "../services/haptics";
import { localDate } from "./QuickLog";
import { cardTitle } from "./log/logListsModel";

const SKIPPED: Record<Exclude<ImportRow["skip"], "not read" | "no date" | undefined>, string> = {
  "in log": "Already in your log: ",
  "in trash": "In your Trash: ",
  duplicate: "Skipped (duplicate): ",
};

export default function CaseImport() {
  const { data: cases } = useStore(acgmeCaseStore);
  const { data: trash } = useStore(trashStore);
  const [pasted, setPasted] = useState("");
  const [read, setRead] = useState<CaseList | null>(null);
  const [note, setNote] = useState("");
  const [anyway, setAnyway] = useState<ImportRow[]>([]);
  const readList = (text: string) => {
    setRead(
      readCaseList(text, cases, defaultsFrom(cases, localDate()), undefined, trash.map((t) => t.case.caseId), homeResidency()),
    );
    setPasted("");
    setNote("");
    setAnyway([]);
  };
  const adding = read ? read.rows.filter((r) => !r.skip || anyway.includes(r)) : [];
  // S-299: a case already here, by its Gas ID, is counted apart from the rows skipped for another reason.
  const inLog = read ? read.rows.filter((r) => r.skip === "in log").length : 0;
  const inTrash = read ? read.rows.filter((r) => r.skip === "in trash").length : 0;
  const unread = read ? read.rows.filter((r) => r.skip === "not read").length : 0;
  const skipped = read ? read.rows.length - adding.length - inLog - inTrash - unread : 0;
  const fromGas = read?.columns.some((c) => c.as === "gas");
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
              if (f) readList(f.text);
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
            onPress={() => readList(pasted)}
          />
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          <Card tone={dropped.length || findings.length || unread ? "amber" : "blue"}>
            <Txt
              bold
            >{[
              `${adding.length} to add`,
              inLog ? `${inLog} already in your log` : "",
              inTrash ? `${inTrash} in your Trash` : "",
              skipped || !(inLog || inTrash || unread) ? `${skipped} skipped` : "",
              unread ? `${unread} not read` : "",
            ]
              .filter(Boolean)
              .join(" · ")}</Txt>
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
              {fromGas
                ? "Read as a case list exported from Gas."
                : `Read as: ${read.columns
                    .filter((c) => c.as !== "dropped" && c.as !== "ignored")
                    .map((c) => `${c.header} → ${c.as}`)
                    .join(", ")}`}
            </Txt>
          </Card>
          {read.rows.map((r, i) => {
            const c = asGiven(r.draft);
            const { asa, ageBand } = knownFacts(c);
            if (r.skip === "not read")
              return (
                <Card key={i}>
                  <Txt bold>{`Not read: line ${r.line}`}</Txt>
                  <Txt muted size={13}>
                    Its cells do not line up with the header, so none of it was kept. Check its commas and quotes, or
                    log the case yourself.
                  </Txt>
                </Card>
              );
            // S-371: a line with no date may be a broken one, with a name where the case should be: say only where it is.
            if (r.skip === "no date")
              return (
                <Card key={i}>
                  <Txt bold>{`Skipped (no date): line ${r.line}`}</Txt>
                  <Txt muted size={13}>Give it a date in the list, or log the case yourself.</Txt>
                </Card>
              );
            const title = c.procedure ?? (fromGas ? cardTitle(c) : "No procedure");
            return (
              <Card key={i} tone={adding.includes(r) ? "green" : undefined}>
                <Txt bold>{`${r.skip && !anyway.includes(r) ? SKIPPED[r.skip] : ""}${title}`}</Txt>
                <Txt muted size={13}>
                  {[
                    c.date || "no date",
                    ageBand,
                    asa,
                    c.kind === "procedure"
                      ? c.anesthesia.join(" + ") || "technique to set"
                      : null,
                    c.kind === "procedure" ? c.category : null,
                    c.attending || "attending to set",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Txt>
                {/* S-390: a row that looks like another case may still be another patient. */}
                {r.skip === "duplicate" ? (
                  <>
                    <Txt muted size={13}>
                      {r.sameAs
                        ? fromGas
                          ? `Same case ID as line ${r.sameAs}.`
                          : `Same as line ${r.sameAs} in the columns Gas reads.`
                        : "Looks like a case already in your log."}
                    </Txt>
                    <Check
                      flat
                      label="Another patient: add it"
                      spoken={`Another patient: add it. Line ${r.line}, ${title}`}
                      checked={anyway.includes(r)}
                      onPress={() =>
                        setAnyway((xs) => (xs.includes(r) ? xs.filter((x) => x !== r) : [...xs, r]))
                      }
                    />
                  </>
                ) : null}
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
                await filingStore.load();
                await addRows(caseRecords, clean, maybeSent);
                feel("caseImported");
                setRead(null);
                setNote(`${clean.length} added under To finish`);
              }}
            />
          ) : null}
          <Button subtle title="Discard" onPress={() => setRead(null)} />
        </View>
      )}
    </Accordion>
  );
}
