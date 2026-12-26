/**
 * D-28: the result of reading the resident's ACGME list (ADR-001 §6.1): already in your log, new from ACGME (import
 * as filed Gas cases to complete), and needs resolution (Gas and ACGME side by side). Gas never edits an ACGME entry;
 * a difference is fixed in Gas or on ACGME by the resident.
 */
import React from "react";
import { View } from "react-native";
import { Accordion, Button, Card, Notice, Txt } from "../../components/ui";
import { SymbolGlyph } from "../../components/ui/clinical";
import { Reconciliation } from "../../content/acgme/reconcile";
import { independence } from "../../content/acgme/independence";

export default function ReconcileView({
  result,
  onImport,
  onOpenCase,
}: {
  result: Reconciliation;
  onImport: () => void;
  onOpenCase: (caseId: string) => void;
}) {
  const { inLog, newFromAcgme, needsResolution } = result;
  return (
    <View style={{ gap: 8 }}>
      <Card tone={needsResolution.length ? "amber" : "green"}>
        <Txt role="cardTitle">
          {`${inLog.length} already in your log · ${newFromAcgme.length} new from ACGME · ${needsResolution.length} to resolve`}
        </Txt>
      </Card>
      {needsResolution.map((n) => (
        <Card
          key={`${n.caseId}-${n.caseNumber}`}
          tone="amber"
          icon={<SymbolGlyph icon="caution" tone="amber" />}
        >
          <Txt bold>{`${n.caseId} ↔ ACGME ${n.caseNumber}`}</Txt>
          {n.differences.map((d) => (
            <Txt key={d.label} role="body">
              {`${d.label}: Gas ${d.gas} · ACGME ${d.acgme}`}
            </Txt>
          ))}
          <Button
            subtle
            title="Open in Gas"
            onPress={() => onOpenCase(n.caseId)}
          />
        </Card>
      ))}
      {newFromAcgme.length ? (
        <Card tone="blue">
          <Txt bold>{`${newFromAcgme.length} on ACGME, not in Gas`}</Txt>
          <Txt muted role="secondary">
            Gas takes only the date, age band and body from the list and marks
            them filed; you complete the rest. A Case ID that is not a Gas label
            is never copied.
          </Txt>
          {newFromAcgme.map((r) => (
            <Txt key={r.caseNumber} role="body">
              {`ACGME ${r.caseNumber}`}
            </Txt>
          ))}
          <Button title={`Import ${newFromAcgme.length}`} onPress={onImport} />
        </Card>
      ) : null}
      {inLog.length ? (
        <Accordion title={`${inLog.length} already in your log`} tone="green">
          {inLog.map((x) => (
            <Txt
              key={x.caseNumber}
              role="body"
            >{`${x.caseId} · ACGME ${x.caseNumber}`}</Txt>
          ))}
        </Accordion>
      ) : null}
      {!inLog.length && !newFromAcgme.length && !needsResolution.length ? (
        <Notice caution>No cases were found on the ACGME list page.</Notice>
      ) : null}
      <Txt muted role="secondary">
        {independence}
      </Txt>
    </View>
  );
}
