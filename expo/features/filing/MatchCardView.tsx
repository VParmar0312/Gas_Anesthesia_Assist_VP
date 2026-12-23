/**
 * D-24: the match card the resident reviews before tapping Submit in Gas (D-13, ADR-001 §3.6–3.7). Fields that need
 * the resident come first, each with "Show me" (scrolls ACGME's page to the field); matching fields are folded away.
 * Submit is offered only when every field matches (D-39); otherwise the resident fixes the page and reads it again.
 * U3.4: while the card is ready, Submit and Submit all (n) sit in the screen's pinned footer (ScreenFooter).
 */
import React from "react";
import { View } from "react-native";
import { Accordion, AsyncButton, Button, Card, ScreenFooter, Txt } from "../../components/ui";
import { MatchCard, MatchRow } from "../../content/acgme/matchCard";
import { independence } from "../../content/acgme/independence";
import { type Offer, type Replaced, replacedBy } from "../../content/acgme/spelling";

const show = (v: string | string[] | null) =>
  v === null ? "blank" : Array.isArray(v) ? v.join(", ") : v;

/** S-360: what the one tap does, with both words. */
function offered(row: MatchRow, offer: Offer) {
  const { gas, acgme } = replacedBy(row.intended, offer);
  return `This case will say ${acgme.join(", ")}, not ${gas.join(", ")}.${offer.pair ? " Gas will do the same on your next cases." : ""}`;
}

function Row({
  row,
  onShowMe,
  onSpelling,
  taking,
}: {
  row: MatchRow;
  onShowMe?: (row: MatchRow) => void;
  onSpelling?: (offer: Offer) => Promise<void>;
  taking?: boolean;
}) {
  const { offer } = row;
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
          : row.status === "set" || offer
            ? "amber"
            : "rose"
      }
    >
      <Txt bold>{heading}</Txt>
      <Txt muted size={13}>
        {row.why ?? show(row.onPage)}
      </Txt>
      {row.next ? <Txt size={15}>{row.next}</Txt> : null}
      {offer && onSpelling ? (
        <>
          <Txt size={15}>{offered(row, offer)}</Txt>
          <AsyncButton title="Use ACGME's spelling" label={`Use ACGME's spelling for ${row.label}`} disabled={taking} action={() => onSpelling(offer)} />
        </>
      ) : null}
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
  replaced = [],
  onSpelling,
  taking = false,
}: {
  card: MatchCard;
  caseId: string;
  onShowMe?: (row: MatchRow) => void;
  /** S-360: words of this case that ACGME's took the place of, said here because matching rows are folded. */
  replaced?: Replaced[];
  /** The tap on "Use ACGME's spelling". */
  onSpelling?: (offer: Offer) => Promise<void>;
  /** One such tap is being saved: the other offers wait, for each is refused once the case has changed. */
  taking?: boolean;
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
            : `${caseId}: set or check the fields below on ACGME's page. Gas sees what you pick or tick there. After any other change, tap Read the page again.`}
        </Txt>
      </Card>
      {replaced.length ? (
        <Card>
          {replaced.map((r) => (
            <Txt key={`${r.field}|${r.gas.join()}|${r.acgme.join()}`} size={15}>
              {`ACGME's spelling: ${r.acgme.join(", ")}${r.gas.length ? `, for ${r.gas.join(", ")}` : ""}`}
              {r.kept === false ? ". Gas could not save this for your next cases." : ""}
            </Txt>
          ))}
        </Card>
      ) : null}
      {open.map((r) => (
        <Row key={r.id} row={r} onShowMe={onShowMe} onSpelling={onSpelling} taking={taking} />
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
