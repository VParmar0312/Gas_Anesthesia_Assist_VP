import { checklistProgress } from "../../../content/caseSections";
import React, { useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import Discovery from "../../../features/Discovery";
import { Appear, Button, Heading, Txt, useTheme } from "../../../components/ui";
import { ChevronRight } from "../../../components/ui/icons";
import PlanArt from "../../../components/ui/PlanArt";
import { Progress } from "../../../components/ui/clinical";
import { usePagedCount } from "../../../components/ui/usePagedCount";
import { useStore, workspaceStore } from "../../../services/data";
import { Private } from "../../../features/AppLock";
import { useLocalDay } from "../../../services/useServiceDay";
import { planGroups } from "../../../content/todayCases";
import { TomorrowLine } from "../../../features/schedule/DayLines";
import { DICTATION_ENABLED } from "../../../content/dictation";
import { typeScale } from "../../../constants/theme";
import { dayTitle } from "../../../utils/dayTitle";

type Day = keyof ReturnType<typeof planGroups>;
function Preparations() {
  const router = useRouter(),
    t = useTheme();
  const { data: cases } = useStore(workspaceStore);
  const today = useLocalDay();
  const groups = React.useMemo(() => planGroups(cases, today), [cases, today]);
  const [choice, setChoice] = useState<Day>();
  const days = (Object.keys(groups) as Day[]).filter(
    (day) => groups[day].length,
  );
  const day = choice && groups[choice].length ? choice : days[0];
  const [shown, more] = usePagedCount(today + day, 3);
  if (!day) return null;
  const rows = groups[day];
  return (
    <>
      <Heading>Your plans</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {days.map((d) => (
          <Button
            key={d}
            title={`${d} (${groups[d].length})`}
            subtle
            selected={day === d}
            onPress={() => setChoice(d)}
          />
        ))}
      </View>
      <Appear key={day}>
        <View style={{ gap: 8 }}>
          {rows.slice(0, shown).map((c) => {
            const { done, total } = checklistProgress(c.checklist);
            const title = c.draft.procedure || "Case";
            // U1.6b (rule 8): the day as Today writes it ("Sat 19 Dec"), with the year only outside this one.
            const date = dayTitle(
              c.draft.date,
              today.slice(0, 4) !== c.draft.date.slice(0, 4),
            );
            return (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                onPress={() => router.push(`/case/${c.id}`)}
                style={({ pressed }) => ({
                  padding: 16,
                  gap: 12,
                  borderRadius: 22,
                  backgroundColor: pressed ? t.raised : t.surface,
                  borderWidth: 1,
                  borderColor: t.line,
                })}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <Txt size={13} muted>
                      {date} · {c.draft.caseId}
                    </Txt>
                    <Txt bold size={17}>
                      {title}
                    </Txt>
                  </View>
                  <ChevronRight color={t.accent} size={20} />
                </View>
                {total ? (
                  <Progress
                    label={done === total ? "Checklist complete" : "Checklist"}
                    value={done}
                    total={total}
                  />
                ) : (
                  <Txt muted size={15}>
                    No checklist yet
                  </Txt>
                )}
              </Pressable>
            );
          })}
          {rows.length > shown && (
            <Button
              subtle
              title={`Show more plans (${shown} of ${rows.length} shown)`}
              onPress={more}
            />
          )}
        </View>
      </Appear>
    </>
  );
}

export default function Prepare() {
  const router = useRouter(),
    t = useTheme();
  const { fontScale, width } = useWindowDimensions();
  return (
    <Discovery
      initialKind="procedure"
      title="Plan"
      lead={
        <>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/case/new")}
            style={({ pressed }) => ({
              backgroundColor: t.hero,
              borderRadius: 22,
              padding: 16,
              flexDirection: "row",
              gap: 8,
              alignItems: "center",
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <View style={{ flex: 1, gap: 8 }}>
              <Text
                style={{ fontSize: typeScale.title2.size, fontWeight: "700", color: t.onHero }}
              >
                Start a case ›
              </Text>
              <Text
                style={{ fontSize: typeScale.subhead.size, lineHeight: 20, color: t.heroMuted }}
              >
                Begin with a procedure or a few details.
              </Text>
            </View>
            {width >= 365 && fontScale <= 1.3 && <PlanArt />}
          </Pressable>
          {/* S-046a (packet 029 §1): My checklists is one entry in Plan's top row, beside the board. U1.6b (rule 1): both
              are unfilled, so Start a case above stays the screen's one focal element. */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button
              title="Tonight's board"
              fill
              subtle
              onPress={() => router.push("/board")}
            />
            <Button
              title="My checklists"
              fill
              subtle
              onPress={() => router.push("/my-checklists")}
            />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Button
              title="Paste a plan"
              fill
              subtle
              onPress={() => router.push("/paste-plan")}
            />
            {/* D-82: dictated pre-charting moves to 3.0-1; in 2.0 a plan is pasted. */}
            {DICTATION_ENABLED ? (
              <Button
                title="Dictate a pre-chart"
                fill
                subtle
                onPress={() => router.push("/pre-chart")}
              />
            ) : null}
          </View>
          <Private>
            {/* K-35: tomorrow from the connected calendar, above the preparations it is for. */}
            <TomorrowLine />
            <Preparations />
          </Private>
          {/* S-006: the room setup session moved here from Today (03 §4.1: Plan holds saved templates and
              checklists); My checklists moved to the top row in S-046a. */}
          <Button
            title="Room setup"
            subtle
            hint="The preparation session checklist, saved on this phone."
            onPress={() => router.push("/preflight")}
          />
          <Heading>Find a procedure</Heading>
        </>
      }
    />
  );
}
