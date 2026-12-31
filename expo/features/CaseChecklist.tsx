/**
 * M-07, M-08, M-10, M-11, M-13, M-14: the case checklist on a setup page.
 * Each phase has an icon and tag, slate or amber for a caution (content/sectionStyle.ts); doses and numbers stand out (utils/highlight.ts).
 * Quick view shows the items alone; In-depth view adds each item's sources and where the sources differ.
 * Ticks last only while the page is open; "Make it mine" (packet 029 §1, S-046a) makes an editable, saved copy.
 */
import React, { useState } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import { useCaseRouter } from "./case/usePageCase";
import { AsyncButton, Check, Heading, Icon, Txt, checkSide, drawnUnit, useDoseRoom, usePageWidth, useTheme } from "../components/ui";
import { Panel } from "../components/ui/clinical";
import { CaseChecklist, citeList } from "../content/caseChecklists";
import { sectionStyle } from "../content/sectionStyle";
import { highlightParts, keepPlain, keepTogether, numberCap, spokenIfOpened } from "../utils/highlight";
import {
  fromCaseChecklist,
  partOfCaseChecklist,
} from "../content/myChecklists";
import { wordFitCap } from "../content/toolLive";
import { capAt } from "../components/ui/Txt";
import { useMeasuredRoom } from "../components/ui/useMeasuredRoom";
import { AddPartToCase } from "./case/AddToCase";
import { Private, useLock } from "./AppLock";
import { myChecklistStore } from "../services/data";
import { lineFor, textRoles, typeScale, type Tone, type TypeSize } from "../constants/theme";
import { counted } from "../utils/counted";

/**
 * Text with doses and numbers in bold, in the phase's colour. U2.8c: a dose token never splits from its unit or its
 * comparison sign across lines (keepTogether, utils/highlight.ts), unless at the largest text sizes the two do not fit one
 * line (s5-a, openTooLong); the words are unchanged.
 */
export function Highlighted({
  text,
  tone,
  size = 16,
  numberOfLines,
  numeral = false,
  lead,
  before,
  accessibilityLabel: line,
  column,
  dim = false,
}: {
  text: string;
  tone: Tone;
  size?: TypeSize;
  /** D-91 (Quick lines): drawn to this many lines, the rest one tap away (features/QuickLine.tsx). */
  numberOfLines?: number;
  /**
   * U2.8c (S-080): marked numbers take the numeral text role (17/25, 600, tabular) in the text colour and their units the
   * unit role (400, muted), as in DoseLine and NumberChip on drug pages (true: a 2.0 crisis step). "amounts" (a drug page, S-148): only amounts of
   * drug do; an age, a weight or a time is running text, still not parted from its unit (S-674, keepPlain). "dose":
   * the same in a pediatric dose, where an inhaled agent's percent is an amount too.
   */
  numeral?: boolean | "amounts" | "dose";
  /**
   * U2.8c fix: words that come before `before` in the line (a drug page's "≥ 50 kg: " ahead of its dose chip), drawn
   * through the same parts as `text`, so their numbers keep the numeral role and never split from their units.
   */
  lead?: string;
  /** U2.8c (S-080): drawn in the line before the text, after `lead` (a drug page's dose chip). */
  before?: React.ReactNode;
  /**
   * U2.8c fix: the whole line, spoken in place of the drawn parts where `before` holds a view (a dose chip), which iOS
   * leaves out of a Text's label. Not set on the web, which reads the chip's text in place.
   */
  accessibilityLabel?: string;
  /** S-474: the width the text has, where the page knows it, so that a dose too long for it breaks before its unit. */
  column?: number;
  /**
   * C3.3: a ticked line of a case's checklist: every ink in it is the muted one, never an opacity (S-036). It keeps its
   * weights and figures, and changes at once: a dose is never handed to a motion. In increased contrast muted is the text's
   * own colour, so there the box alone says it.
   */
  dim?: boolean;
}) {
  const t = useTheme();
  // C1.3: at accessibility sizes the line is the width this text was laid out in (useMeasuredRoom). Not on a crisis
  // step (numeral === true), whose room stays the page's: no crisis file is edited in this unit. What does reach a
  // crisis page through the kit is listed in tests/type-rhythm.test.ts ("what reaches a crisis page").
  const given = { ...useDoseRoom(numeral ? textRoles.numeral.fontSize : size, size), column };
  const [read, onLayout] = useMeasuredRoom(given);
  const room = numeral === true ? given : read;
  // A number too long for the width even alone ("1,000,000" on a 320 pt phone) draws the text a little smaller.
  const numbers = (column && text.match(/\d(?:[\d.,]*\d)?%?/g)) || [];
  const accessibilityLabel = line ?? spokenIfOpened(`${lead ?? ""}${text}`, room) ?? `${lead ?? ""}${text}`;
  const draw = (s: string) =>
    keepTogether(highlightParts(s, numeral === "dose"), room).map((p, i) =>
      p.strong && typeof numeral === "string" && !p.amount ? (
        <Text key={i}>
          {p.value}
          {drawnUnit(p.unit ?? "", p.value, room)}
        </Text>
      ) : p.strong && numeral ? (
        // U2.8c (04 §2.4, as DoseLine and NumberChip): the number in the numeral role and the text colour, its unit
        // in the unit role (400, muted) at the running text's size; the two never split (keepTogether).
        <Text key={i}>
          <Text style={{ ...textRoles.numeral, color: t.text }}>{p.value}</Text>
          {p.unit ? <Text style={{ fontWeight: "400", color: t.muted }}>{drawnUnit(p.unit, p.value, room)}</Text> : null}
        </Text>
      ) : p.strong ? (
        <Text
          key={i}
          // S-008 rule 3: a number keeps its width (tabular figures), as in a NumberChip.
          style={{
            fontWeight: "600",
            // Slate says nothing and is close to the muted ink, which says done: there an open line's dose has the ink of its words.
            color: dim ? t.muted : tone === "slate" ? t.text : t.tones[tone].ink,
            fontVariant: ["tabular-nums"],
          }}
        >
          {p.value}
          {drawnUnit(p.unit ?? "", p.value, room)}
        </Text>
      ) : (
        // S-718: a crisis step (numeral) stands in a card, whose lines are 68 pt wider than the checklist row room measures.
        <Text key={i}>
          {numeral === true ? keepPlain(p.text, { ...room, line: room.line + 68 }) : typeof numeral === "string" ? keepPlain(p.text, room) : p.text}
        </Text>
      ),
    );
  return (
    <Text
      // S-372: smaller at the largest text sizes, only where a number would otherwise be cut in two.
      {...capAt(numberCap(`${lead ?? ""}${text}`, room))}
      onLayout={numeral === true ? undefined : onLayout}
      numberOfLines={numberOfLines}
      {...capAt(wordFitCap(numbers, column ?? 0, size))}
      style={{ color: dim ? t.muted : t.text, fontSize: size, lineHeight: lineFor(size) }}
      accessibilityLabel={Platform.OS === "web" ? undefined : accessibilityLabel}
    >
      {lead ? <Text>{draw(lead)}</Text> : null}
      {before}
      {draw(text)}
    </Text>
  );
}

/** A row of tags naming the sections on this page, each with its icon (meaning never rests on colour). */
export function Legend({ titles }: { titles: string[] }) {
  const t = useTheme();
  const seen = [
    ...new Map(
      titles.map((x) => [sectionStyle(x).kind, sectionStyle(x)]),
    ).values(),
  ];
  return (
    <View
      style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
      accessibilityLabel="Section key"
    >
      {seen.map((s) => {
        // U2.3 (D-60 FR4): the chip draws its section's icon, so the key is read by icon and tag, not colour.
        return (
          <View
            key={s.kind}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: t.tones[s.tone].line,
              backgroundColor: t.tones[s.tone].fill,
              paddingHorizontal: 8,
              paddingVertical: 4,
            }}
          >
            <Icon name={s.icon} size={16} color={t.tones[s.tone].ink} />
            <Text
              style={{
                color: t.tones[s.tone].ink,
                fontSize: typeScale.footnote.size,
                fontWeight: "600",
              }}
            >
              {s.tag}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function CaseChecklistView({
  list,
  title,
  mode,
}: {
  list: CaseChecklist;
  title: string;
  mode: "quick" | "learn";
}) {
  const router = useCaseRouter();
  const { locked } = useLock();
  const [done, setDone] = useState<string[]>([]);
  const total = list.phases.reduce((n, ph) => n + ph.items.length, 0);
  const toggle = (k: string) =>
    setDone((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));
  const deep = mode === "learn";
  // The page's sides and the panel's take 72; the box and its gap stand beside the words.
  const column = usePageWidth() - 72 - checkSide(useWindowDimensions().fontScale);
  return (
    <>
      <Heading>{`Case checklist (${done.length}/${total})`}</Heading>
      <Txt muted role="secondary">
        {list.curated
          ? `Written for this case from several textbooks read together${deep ? "; each item shows its sources" : ""}.`
          : `Built from this case's setup (${citeList(list.phases[0]?.items[0]?.sources ?? [])}).`}
        {
          locked
            ? " Ticks last only while this page is open."
            : " Ticks last only while this page is open; “Make it mine” keeps an editable copy."
        }
      </Txt>
      <Legend titles={list.phases.map((ph) => ph.phase)} />
      {/* S-515: a copy of the resident's own waits for the unlock, as New checklist does. */}
      <Private fallback={null}>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {/* S-062: the favourite is the header star (features/FavoriteIcon.tsx), as on every Library page. */}
        <View style={{ flexGrow: 1, gap: 8, maxWidth: "100%" }}>
          {/* S-046a: packet 029 §1 names the copy "Make it mine" on Library setup pages. */}
          <AsyncButton
            title="Make it mine"
            action={async () => {
              const id = `my-${Date.now()}`;
              await myChecklistStore.update((v) => [
                fromCaseChecklist(list, title, id, new Date()),
                ...v,
              ]);
              router.push(`/my-checklists/${id}`);
            }}
          />
        </View>
        {/* S-054: copy in part. The items ticked on this page become a checklist of the resident's own. */}
        {done.length > 0 && done.length < total ? (
          <View style={{ flexGrow: 1 }}>
            {/* Review: secondary, so the page keeps one filled action (S-002). */}
            <AsyncButton
              subtle
              title={`Copy the ${done.length} ticked to my checklists`}
              action={async () => {
                const id = `my-${Date.now()}`;
                await myChecklistStore.update((v) => [
                  fromCaseChecklist(
                    partOfCaseChecklist(list, done),
                    `${title} (part)`,
                    id,
                    new Date(),
                    list,
                  ),
                  ...v,
                ]);
                router.push(`/my-checklists/${id}`);
              }}
            />
          </View>
        ) : null}
      </View>
      </Private>
      <AddPartToCase list={list} keys={done} label={title} />
      {list.phases.map((ph) => {
        const st = sectionStyle(ph.phase);
        return (
          <Panel
            key={ph.phase}
            title={ph.phase}
            subtitle={st.tag}
            tone={st.tone}
            icon={st.icon}
          >
            {ph.items.map((it, i) => {
              const k = `${ph.phase}|${i}`;
              return (
                <React.Fragment key={k}>
                  <Check
                    flat
                    label={it.text}
                    labelNode={<Highlighted text={it.text} tone={st.tone} column={column} />}
                    checked={done.includes(k)}
                    onPress={() => toggle(k)}
                  />
                  {deep && list.curated ? (
                    <Txt muted role="secondary">
                      {citeList(it.sources)}
                    </Txt>
                  ) : null}
                </React.Fragment>
              );
            })}
          </Panel>
        );
      })}
      {list.differences.length ? (
        deep ? (
          <Panel
            title="Where the sources differ"
            subtitle={
              list.differences.some((d) => d.adopted)
                ? "What Gas follows, and the evidence for it"
                : "Check before you rely on one number"
            }
            tone="amber"
            icon="caution"
          >
            {list.differences.map((d) => (
              <React.Fragment key={d.topic}>
                <Txt bold>{d.topic}</Txt>
                <Highlighted text={d.detail} tone="slate" size={15} />
                {d.adopted ? (
                  <>
                    <Txt bold role="body">
                      {d.adopted.basis === "book"
                        ? "Gas follows (book-based)"
                        : "Gas follows"}
                    </Txt>
                    <Highlighted text={d.adopted.text} tone="slate" size={15} />
                    <Txt muted role="secondary">
                      {d.adopted.why}
                    </Txt>
                    <Txt muted role="secondary">
                      {citeList(d.adopted.sources)}
                    </Txt>
                  </>
                ) : null}
              </React.Fragment>
            ))}
          </Panel>
        ) : (
          <Txt muted role="secondary">
            {`The sources differ on ${counted(list.differences.length, "point")} (${list.differences
              .map((d) => d.topic.toLowerCase())
              .join(", ")}); switch to In-depth to see them${
              list.differences.some((d) => d.adopted)
                ? " and the view Gas follows"
                : ""
            }.`}
          </Txt>
        )
      ) : null}
    </>
  );
}
