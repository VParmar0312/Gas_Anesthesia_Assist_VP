/**
 * D-24: the match card the resident reviews before tapping Submit in Gas (D-13, ADR-001 §3.6–3.7). Fields that need
 * the resident come first, each with "Show me" (scrolls ACGME's page to the field); matching fields are folded away.
 * Submit is offered only when every field matches (D-39); otherwise the resident fixes the page and reads it again.
 * U3.4: while the card is ready, Submit and Submit all (n) sit in the screen's pinned footer (ScreenFooter).
 */
import React from "react";
import { View } from "react-native";
import { Accordion, Button, Card, ScreenFooter, Txt } from "../../components/ui";
import { MatchCard, MatchRow } from "../../content/acgme/matchCard";
import { independence } from "../../content/acgme/independence";

const show = (v: string | string[] | null) =>
  v === null ? "blank" : Array.isArray(v) ? v.join(", ") : v;

function Row({
  row,
  onShowMe,
}: {
  row: MatchRow;
  onShowMe?: (row: MatchRow) => void;
}) {
  const heading =
    row.status === "set"
      ? `To set: ${row.label}`
      : row.status === "check"
        ? `To check: ${row.label}`
        : row.label;
  return (
    <Card
      tone={
        row.status === "match"
          ? undefined
          : row.status === "set"
            ? "amber"
            : "rose"
      }
    >
      <Txt bold>{heading}</Txt>
      <Txt muted size={13}>
        {row.why ?? show(row.onPage)}
      </Txt>
      {row.status !== "match" && onShowMe ? (
        <Button subtle title="Show me" onPress={() => onShowMe(row)} />
      ) : null}
    </Card>
  );
}

export default function MatchCardView({
  card,
  caseId,
  onShowMe,
  onReadAgain,
  onSubmit,
  onSubmitAll,
  allCount = 0,
  submitting = false,
}: {
  card: MatchCard;
  caseId: string;
  onShowMe?: (row: MatchRow) => void;
  onReadAgain: () => void;
  onSubmit: () => void;
  /** S-058, D-72: file every ready case in turn, stopping at the first that does not read back. */
  onSubmitAll?: () => void;
  /** The n in "Submit all (n)": this case and the other ready cases. Shown only from 2. */
  allCount?: number;
  submitting?: boolean;
}) {
  const open = card.rows.filter((r) => r.status !== "match");
  const matches = card.rows.filter((r) => r.status === "match");
  return (
    <View style={{ gap: 8 }} accessibilityLabel={`Match card for ${caseId}`}>
      <Card tone={card.ready ? "green" : "amber"}>
        <Txt bold size={17}>
          {card.summary}
        </Txt>
        <Txt muted size={13}>
          {card.ready
            ? `${caseId}: every field on ACGME's page reads back as Gas filled it.`
            : `${caseId}: set or check the fields below on ACGME's page, then read it again.`}
        </Txt>
      </Card>
      {open.map((r) => (
        <Row key={r.id} row={r} onShowMe={onShowMe} />
      ))}
      {matches.length ? (
        <Accordion title={`${matches.length} matching fields`} tone="green">
          {matches.map((r) => (
            <Row key={r.id} row={r} />
          ))}
        </Accordion>
      ) : null}
      {card.ready ? (
        // U3.4 (S-058): Submit stays in view, pinned under the scroll, while the card is ready; it still only acts on
        // the resident's tap (D-13). "Read the page again" and the independence line stay in the body.
        <ScreenFooter>
          <View style={{ gap: 8 }}>
            <Button
              title={submitting ? "Submitting…" : "Submit in Gas"}
              disabled={submitting}
              onPress={onSubmit}
            />
            {onSubmitAll && allCount >= 2 ? (
              <Button
                subtle
                title={`Submit all (${allCount})`}
                disabled={submitting}
                onPress={onSubmitAll}
              />
            ) : null}
          </View>
        </ScreenFooter>
      ) : null}
      <Button subtle disabled={submitting} title="Read the page again" onPress={onReadAgain} />
      <Txt muted size={13}>
        {independence}
      </Txt>
    </View>
  );
}
