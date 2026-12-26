import React from "react";
import { Button, Card, Txt } from "../../components/ui";
import { SymbolGlyph } from "../../components/ui/clinical";
import { describeFindings, type IdentifierType } from "../../utils/deidentify";

/** S-034: one selected board row with the titled staff names that may be kept for it alone. */
export type RowStaffOffer = {
  row: number;
  label: string;
  names: string[];
  chosen?: string;
};

export function IdentifierStrip({
  removed,
  clean,
  candidates,
  attending,
  choose,
  rows = [],
  chooseRow,
}: {
  removed: IdentifierType[];
  clean: string;
  candidates: string[];
  attending: string;
  choose: (name: string) => void;
  rows?: RowStaffOffer[];
  chooseRow?: (row: number, name: string) => void;
}) {
  return (
    <Card tone="amber" icon={<SymbolGlyph icon="caution" tone="amber" />}>
      <Txt bold>{`Removed before saving · ${describeFindings(removed.map((type) => ({ type })))}`}</Txt>
      <Txt>{clean}</Txt>
      {candidates.map((name) => (
        <Button
          key={name}
          subtle
          selected={attending === name}
          title={`Keep as attending · ${name}`}
          onPress={() => choose(attending === name ? "" : name)}
        />
      ))}
      {chooseRow
        ? rows.map((r) =>
            r.names.map((name) => (
              <Button
                key={`${r.row}:${name}`}
                subtle
                selected={r.chosen === name}
                title={`Keep as attending · ${name} · case ${r.row + 1}, ${r.label}`}
                onPress={() => chooseRow(r.row, name)}
              />
            )),
          )
        : null}
      <Txt role="secondary" muted>
        Edit the original above to hide anything missed.
      </Txt>
    </Card>
  );
}
