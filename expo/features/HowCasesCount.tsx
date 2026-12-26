/** D-19: how each ACGME form entry counts toward the minimums, with the Program Requirements section and FAQ rules. */
import React from "react";
import { Accordion, Card, Txt } from "../components/ui";
import { howCasesCount } from "../content/acgme/explain";
import { rules } from "../content/acgme/rules";
import { independence } from "../content/acgme/independence";
import { dateTitle } from "../utils/dayTitle";

export default function HowCasesCount() {
  return (
    <Accordion title="How cases count">
      {/* S-172 fix: the effective date stays YYYY-MM-DD in rules.v1.json; it is drawn in words. */}
      <Txt muted role="secondary">
        {`${rules.source.title}, effective ${dateTitle(rules.source.effective)}, ${rules.source.sections}. ${independence} Your program director verifies logs.`}
      </Txt>
      {howCasesCount().map((x) => (
        <Card key={x.ruleId}>
          <Txt bold>{`${x.label} · ${x.minimum}`}</Txt>
          <Txt
            muted
            role="secondary"
          >{`ACGME PR ${x.pr}${x.nestedIn ? ` · counts within "${x.nestedIn}"` : ""}`}</Txt>
          <Txt>{x.countedBy.join("; ")}</Txt>
        </Card>
      ))}
      <Txt bold>Counting rules</Txt>
      {rules.countingRules.map((r) => (
        <Txt key={r.id}>{`• ${r.text}${r.pr ? ` (PR ${r.pr})` : ""}`}</Txt>
      ))}
      <Txt muted role="secondary">
        {rules.countingRulesSource}
      </Txt>
    </Accordion>
  );
}
