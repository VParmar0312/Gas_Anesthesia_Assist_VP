/** D-19: how each ACGME form entry counts toward the minimums, with the Program Requirements section and FAQ rules. */
import React from "react";
import { Accordion, Card, Txt } from "../components/ui";
import { howCasesCount } from "../content/acgme/explain";
import { rules } from "../content/acgme/rules";
import { independence } from "../content/acgme/independence";

export default function HowCasesCount() {
  return (
    <Accordion title="How cases count">
      <Txt muted size={13}>
        {`${rules.source.title}, effective ${rules.source.effective}, ${rules.source.sections}. ${independence} Your program director verifies logs.`}
      </Txt>
      {howCasesCount().map((x) => (
        <Card key={x.ruleId}>
          <Txt bold>{`${x.label} · ${x.minimum}`}</Txt>
          <Txt
            muted
            size={13}
          >{`ACGME PR ${x.pr}${x.nestedIn ? ` · counts within "${x.nestedIn}"` : ""}`}</Txt>
          <Txt>{x.countedBy.join("; ")}</Txt>
        </Card>
      ))}
      <Txt bold>Counting rules</Txt>
      {rules.countingRules.map((r) => (
        <Txt key={r.id}>{`• ${r.text}${r.pr ? ` (PR ${r.pr})` : ""}`}</Txt>
      ))}
      <Txt muted size={13}>
        {rules.countingRulesSource}
      </Txt>
    </Accordion>
  );
}
