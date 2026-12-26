/**
 * D-18: set, change or clear the resident's own target for one ACGME minimum. The badge shows both numbers whenever
 * the target differs from the ACGME minimum.
 */
import React from "react";
import { View } from "react-native";
import { AsyncButton, Button, Field, Txt } from "../components/ui";
import { targetStore } from "../services/data";
import {
  targetBadge,
  targetProblem,
  TargetedRow,
} from "../content/acgme/targets";

export default function TargetControl({
  row,
  editing,
  input,
  onInput,
  onEdit,
  onDone,
}: {
  row: TargetedRow;
  editing: boolean;
  input: string;
  onInput: (v: string) => void;
  onEdit: () => void;
  onDone: () => void;
}) {
  const badge = targetBadge(row);
  const problem = editing ? targetProblem(row.ruleId, input) : null;
  if (!editing)
    return (
      <View style={{ gap: 8 }}>
        {badge ? (
          <Txt bold role="secondary">
            {badge}
          </Txt>
        ) : null}
        <Button
          subtle
          title={badge ? "Change my target" : "Set my target"}
          label={`${badge ? "Change" : "Set"} my target: ${row.title}`}
          onPress={onEdit}
        />
      </View>
    );
  return (
    <View style={{ gap: 8 }}>
      <Field
        label={`My target (ACGME minimum ${row.acgmeMinimum})`}
        value={input}
        onChange={onInput}
        keyboard="decimal-pad"
      />
      {problem && input.trim() ? (
        <Txt muted role="secondary">
          {problem}
        </Txt>
      ) : null}
      {problem ? null : (
        <AsyncButton
          title="Save target"
          action={async () => {
            const n = Number(input.trim());
            await targetStore.update((t) => {
              const next = { ...t };
              if (n === row.acgmeMinimum) delete next[row.ruleId];
              else next[row.ruleId] = n;
              return next;
            });
            onDone();
          }}
        />
      )}
      {row.edited ? (
        <AsyncButton
          title="Use the ACGME minimum"
          action={async () => {
            await targetStore.update((t) => {
              const next = { ...t };
              delete next[row.ruleId];
              return next;
            });
            onDone();
          }}
        />
      ) : null}
      <Button subtle title="Cancel" onPress={onDone} />
    </View>
  );
}
