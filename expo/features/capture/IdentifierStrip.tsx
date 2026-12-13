import React from "react";
import { Button, Card, Txt } from "../../components/ui";
import type { IdentifierType } from "../../utils/deidentify";

export function IdentifierStrip({
  removed,
  clean,
  candidates,
  attending,
  choose,
}: {
  removed: IdentifierType[];
  clean: string;
  candidates: string[];
  attending: string;
  choose: (name: string) => void;
}) {
  return (
    <Card tone="amber">
      <Txt bold>{`Removed before saving · ${removed.join(" · ")}`}</Txt>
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
      <Txt size={13} muted>
        Edit the original above to hide anything missed.
      </Txt>
    </Card>
  );
}
