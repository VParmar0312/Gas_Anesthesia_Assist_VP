/** S-007, S-095, S-096: one minimum on Log's Progress. */
import React, { memo } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { PanelRows, Progress } from "../../components/ui/clinical";
import { Appear, Button, Card, Row, Txt, usePageWidth } from "../../components/ui";
import { radius, textRoles } from "../../constants/theme";
import { guidanceFor, servicesLine } from "../../content/acgme/guidance";
import { majorityShort, majorityWords, needWords, openCheck, openNotKnown, openOwed } from "../../content/acgme/pace";
import type { Template } from "../../content/acgme/quickLog";
import { rules } from "../../content/acgme/rules";
import { startLine } from "../../content/acgme/startingTotals";
import type { PlacedRow } from "../../content/acgme/targets";
import { wordFitCap } from "../../content/toolLive";
import TargetControl from "../TargetControl";

/** The target being typed: the minimum it is for, and the text. */
export type TargetDraft = { ruleId: string; input: string } | null;
/** What the screen's and a card's sides take of the width. */
export const CARD_SIDES = 74;

/** One minimum: its bar, its pace, what is already coming for it, what fills it, and the resident's own target. */
export const MinimumCard = memo(function MinimumCard({
  row: r,
  yearCount,
  today,
  titleScale,
  large,
  target,
  onTarget,
  planned,
  rotation,
  templates,
  open,
  onOpen,
  onStarter,
}: {
  row: PlacedRow;
  yearCount: number;
  today: string;
  titleScale: number | undefined;
  /** From the largest standard text size the two buttons stack, as a Row's parts do. */
  large: boolean;
  target: TargetDraft;
  onTarget: (next: TargetDraft) => void;
  planned: string;
  rotation: string;
  templates: readonly Template[];
  open: boolean;
  onOpen: (id: string) => void;
  onStarter: (id: string) => void;
}) {
  return (
    // C3.3: it cuts at its corner, as the weekly review's do: a held row of its list is as wide as the card.
    <View style={{ borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden" }}>
      <Card>
        <Progress label={r.title} value={r.completed} total={r.minimum} start={r.fromAcgme?.count} owed={openOwed(r)} known={r.status !== "unsure"} labelMaxScale={titleScale} />
        {r.fromAcgme && <Txt role="secondary">{startLine(r.fromAcgme, r.completed, today)}</Txt>}
        <Txt muted role="secondary">
          {paceLine(r, yearCount)}
        </Txt>
        {planned ? (
          <Txt role="secondary" bold>
            {planned}
          </Txt>
        ) : null}
        {rotation ? <Txt role="secondary">{rotation}</Txt> : null}
        <View style={large || target ? { gap: 8 } : { flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {r.status === "met" ? null : (
            <Button subtle title="Find cases" label={`Find cases: ${r.title}`} expanded={open} onPress={() => onOpen(r.id)} />
          )}
          <TargetControl
            row={r}
            editing={!!target}
            input={target?.input ?? ""}
            onInput={(input) => onTarget({ ruleId: r.ruleId, input })}
            onEdit={() => onTarget({ ruleId: r.ruleId, input: String(r.minimum) })}
            onDone={() => onTarget(null)}
          />
        </View>
        {open && r.status !== "met" ? <WhatFills row={r} templates={templates} onStarter={onStarter} /> : null}
      </Card>
    </View>
  );
});

/** S-095: the services that usually have these cases, and the starters and case setups that are logged as one. */
function WhatFills({ row, templates, onStarter }: { row: PlacedRow; templates: readonly Template[]; onStarter: (id: string) => void }) {
  const router = useRouter();
  const width = usePageWidth();
  const { services, starters, setups, counts } = guidanceFor(row.ruleId, templates, majorityShort(row));
  // The card's sides, and the chevron at its largest with its gap.
  const titleMaxScale = wordFitCap([...starters, ...setups].map((s) => s.title), width - CARD_SIDES - 52, textRoles.body.fontSize);
  return (
    <Appear>
      <View style={{ gap: 8 }}>
        {services.length ? <Txt>{servicesLine(services)}</Txt> : null}
        {counts.length ? <Txt muted role="secondary">{`What counts: ${counts.join("; ")}.`}</Txt> : null}
        {starters.length || setups.length ? (
          <View style={{ marginHorizontal: -16 }}>
            <PanelRows inset={16}>
              {starters.map((s) => (
                <Row key={s.id} title={s.title} titleMaxScale={titleMaxScale} detail="Starts a case to log" onPress={() => onStarter(s.id)} />
              ))}
              {setups.map((s) => (
                <Row
                  key={s.id}
                  title={s.title}
                  titleMaxScale={titleMaxScale}
                  detail="Case setup"
                  onPress={() => router.push({ pathname: "/library/[id]", params: { id: s.id } })}
                />
              ))}
            </PanelRows>
          </View>
        ) : null}
      </View>
    </Appear>
  );
}

/** One line under each progress bar: pace when the residency dates are set, and always this year and the PR section. */
function paceLine(r: PlacedRow, yearCount: number): string {
  const pr = r.pr || rules.minimums.find((m) => m.id === r.ruleId)?.pr || "";
  const parts: string[] = [];
  const short = majorityShort(r) && r.status !== "behind";
  if (short) parts.push(majorityWords(r));
  else if (r.status === "met") parts.push("Met");
  else if (r.status === "on pace") parts.push(`On pace (expected ${r.expected} by today)`);
  else if (r.status === "behind") parts.push(`Behind ${r.edited ? "your target " : ""}by ${r.behindBy} (expected ${r.expected} by today)`);
  else if (r.status === "unsure" && r.expected !== undefined)
    parts.push(`Expected ${r.undated ? "at least " : ""}${r.expected} by today`);
  // S-471: behind its number, and with too few open as well.
  if (r.status === "behind" && majorityShort(r)) parts.push(majorityWords(r));
  if (openNotKnown(r)) parts.push(openCheck);
  if (r.undated && r.status !== "met") parts.push("no forecast: ACGME's number has no dates");
  if (r.expected !== undefined && r.status !== "met" && !short) {
    if (r.forecast !== null && r.forecast !== undefined) parts.push(`forecast ${r.forecast} at this rate`);
    if (r.missing) parts.push(needWords(r, r.edited ? "reach your target" : "reach the minimum"));
  }
  parts.push(`${r.fromAcgme ? "in Gas " : ""}this year ${yearCount}`);
  parts.push(`ACGME PR ${pr}`);
  return parts.join(" · ");
}
