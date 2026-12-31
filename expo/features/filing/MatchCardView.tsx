/**
 * D-24: the match card the resident reviews before tapping Submit in Gas (D-13, ADR-001 §3.6–3.7). Fields that need
 * the resident come first, each with "Show me" (scrolls ACGME's page to the field); matching fields are folded away.
 * Submit is offered only when every field matches (D-39); otherwise the resident fixes the page and reads it again.
 * U3.4: while the card is ready, Submit and Submit all (n) sit in the screen's pinned footer (ScreenFooter).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { Accordion, AsyncButton, Button, Card, Notice, ScreenFooter, Txt } from "../../components/ui";
import { QuestionCard } from "../../components/flow";
import { wordFieldOf, wordQuestion, type WordField } from "../../content/acgme/caseWords";
import { MatchCard, MatchRow } from "../../content/acgme/matchCard";
import { independence } from "../../content/acgme/independence";
import { type Offer, type Replaced, replacedBy } from "../../content/acgme/spelling";
import { counted } from "../../utils/counted";

const show = (v: string | string[] | null) =>
  v === null ? "blank" : Array.isArray(v) ? v.join(", ") : v;

/** S-360: what the one tap does, with both words. */
function offered(row: MatchRow, offer: Offer) {
  const { gas, acgme } = replacedBy(row.intended, offer);
  return `${row.status === "match" ? "Optional: this" : "This"} case will say ${acgme.join(", ")}, not ${gas.join(", ")}.${offer.pair ? " Gas will do the same on your next cases." : ""}`;
}

function Row({
  row,
  onShowMe,
  onSpelling,
  onWords,
  taking,
}: {
  row: MatchRow;
  onShowMe?: (row: MatchRow) => void;
  onSpelling?: (offer: Offer) => Promise<void>;
  onWords?: OnWords;
  taking?: boolean;
}) {
  const { offer } = row;
  // S-523: a word the form has no box for is changed or taken off here.
  const field = row.next && onWords ? wordFieldOf(row.id) : undefined;
  const [changing, setChanging] = useState(false);
  const [refused, setRefused] = useState("");
  const change = (words: string[]) => {
    setChanging(false);
    onWords!(row.id, field!, words).catch((e: unknown) => setRefused(e instanceof Error ? e.message : "Could not save. Try again."));
  };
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
      <Txt muted role="secondary">
        {row.why ?? show(row.onPage)}
      </Txt>
      {row.next ? <Txt role="body">{row.next}</Txt> : null}
      {offer && onSpelling ? (
        <>
          <Txt role="body">{offered(row, offer)}</Txt>
          <AsyncButton title="Use ACGME's spelling" label={`Use ACGME's spelling for ${row.label}`} disabled={taking} action={() => onSpelling(offer)} />
        </>
      ) : null}
      {refused ? <Notice error>{refused}</Notice> : null}
      {field && changing ? (
        <>
          <QuestionCard q={wordQuestion(field, [row.intended ?? []].flat())} onAnswer={change} />
          <Button subtle title="Keep it as it is" onPress={() => setChanging(false)} />
        </>
      ) : field ? (
        <Button
          subtle
          title="Change in Gas"
          label={`Change in Gas: ${row.label}`}
          disabled={taking}
          onPress={() => {
            setRefused("");
            setChanging(true);
          }}
        />
      ) : null}
      {row.status !== "match" && onShowMe ? (
        <Button subtle title="Show me" onPress={() => onShowMe(row)} />
      ) : null}
    </Card>
  );
}

/** S-523: the words chosen for the form field `row`, whose case field is `field`. */
type OnWords = (row: string, field: WordField, words: string[]) => Promise<void>;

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
  onWords,
  taking = false,
}: {
  card: MatchCard;
  caseId: string;
  onShowMe?: (row: MatchRow) => void;
  /** S-360: words of this case that ACGME's took the place of, said here because matching rows are folded. */
  replaced?: Replaced[];
  /** The tap on "Use ACGME's spelling". */
  onSpelling?: (offer: Offer) => Promise<void>;
  onWords?: OnWords;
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
  // S-329, S-658: a match that Gas did not make is never folded away.
  const told = card.rows.filter((r) => r.status === "match" && r.by);
  const matches = card.rows.filter((r) => r.status === "match" && !r.by);
  return (
    <View style={{ gap: 8 }} accessibilityLabel={`Match card for ${caseId}`}>
      <Card tone={card.ready ? "green" : "amber"}>
        <Txt role="cardTitle">
          {card.summary}
        </Txt>
        <Txt muted role="secondary">
          {card.ready
            ? `${caseId}: every field on ACGME's page reads back as Gas filled it${told.length ? ", except what is shown below" : ""}.`
            : `${caseId}: set or check the fields below on ACGME's page. Gas sees what you pick or tick there. After any other change, tap Read the page again.`}
        </Txt>
      </Card>
      {replaced.length ? (
        <Card>
          {replaced.map((r) => (
            <Txt key={`${r.field}|${r.gas.join()}|${r.acgme.join()}`} role="body">
              {`ACGME's spelling: ${r.acgme.join(", ")}${r.gas.length ? `, for ${r.gas.join(", ")}` : ""}`}
              {r.kept === false ? ". Gas could not save this for your next cases." : ""}
            </Txt>
          ))}
        </Card>
      ) : null}
      {[...open, ...told].map((r) => (
        <Row key={r.id} row={r} onShowMe={onShowMe} onSpelling={onSpelling} onWords={onWords} taking={taking} />
      ))}
      {matches.length ? (
        <Accordion title={counted(matches.length, "matching field")} tone="green">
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
      <Txt muted role="secondary">
        {independence}
      </Txt>
    </View>
  );
}
