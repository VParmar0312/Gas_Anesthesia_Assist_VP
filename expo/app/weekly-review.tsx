import { useCurrentFilings } from "../features/filing/useCurrentFilings";
/**
 * W-15: the weekly review. This week's cases against last week, day by day; what is still owed, named; complete cases
 * waiting to be filed; minimums behind pace with what each needs per month; and the cases planned for the next seven
 * days. Opens from Today. Everything is read from this phone's stores (content/weeklyReview.ts).
 */
import React from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { Button, Card, Heading, Screen, Txt, useTheme } from "../components/ui";
import {
  acgmeCaseStore,
  caseStore,
  preferencesStore,
  targetStore,
  useStore,
  workspaceStore,
} from "../services/data";
import { deriveRequirements } from "../content/cases";
import { logView } from "../content/onboarding";
import { applyTargets } from "../content/acgme/targets";
import { paceRows, Residency } from "../content/acgme/pace";
import { changedSinceFiling, weeklyReview } from "../content/weeklyReview";
import { localDate } from "../features/QuickLog";
import { StoreHealth } from "../features/StoreHealth";
import { WeeklyReminderOptIn } from "../features/FilingReminder";

const DAY = ["M", "T", "W", "T", "F", "S", "S"];

export default function WeeklyReviewScreen() {
  const router = useRouter();
  const t = useTheme();
  const { data: legacy } = useStore(caseStore);
  const { data: log } = useStore(acgmeCaseStore);
  const { data: targets } = useStore(targetStore);
  const { data: prefs } = useStore(preferencesStore);
  const {
    data: workspace,
    loaded: workspaceLoaded,
    error: workspaceError,
  } = useStore(workspaceStore);
  const {
    data: filing,
    loaded: filingLoaded,
    error: filingError,
  } = useCurrentFilings();
  const { acgme } = logView(prefs.role);
  const today = localDate();
  const residency: Residency | null = prefs.residencyStart
    ? {
        start: prefs.residencyStart,
        years: prefs.residencyYears === "4" ? 4 : 3,
      }
    : null;
  const requirements = applyTargets(deriveRequirements(legacy, log), targets);
  const r = weeklyReview(
    log,
    workspace,
    residency ? paceRows(requirements, residency, today) : null,
    today,
    filing,
  );
  const changed = changedSinceFiling(log, filing);
  const most = Math.max(1, ...r.byDay.map((d) => d.n));
  const diff = r.logged - r.lastWeek;
  return (
    <Screen
      title="Weekly review"
      subtitle={`Week of ${r.week.start} to ${r.week.end}`}
      back
    >
      <StoreHealth />
      <Card>
        <Heading>{`${r.logged} logged this week`}</Heading>
        <Txt muted>
          {`${r.lastWeek} last week${diff ? ` (${diff > 0 ? "+" : ""}${diff})` : ""}`}
        </Txt>
        <View
          accessible
          accessibilityLabel={r.byDay
            .map((d, i) => `${DAY[i]} ${d.n}`)
            .join(", ")}
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 8,
            height: 72,
          }}
        >
          {r.byDay.map((d, i) => (
            <View
              key={d.date}
              style={{ flex: 1, alignItems: "center", gap: 4 }}
            >
              <View
                style={{
                  width: "70%",
                  height: Math.max(2, (d.n / most) * 44),
                  borderRadius: 8,
                  backgroundColor: d.n ? t.accent : t.line,
                }}
              />
              <Txt size={12} muted>
                {DAY[i]}
              </Txt>
            </View>
          ))}
        </View>
      </Card>

      {acgme &&
      workspaceLoaded &&
      !workspaceError &&
      filingLoaded &&
      !filingError ? (
        <Card>
          <Heading>{`Logged but not filed: ${r.notFiled.total}`}</Heading>
          <Txt>{`Filed on ACGME this week: ${r.filedThisWeek}`}</Txt>
          <Txt>{`Ready to file: ${r.notFiled.ready}`}</Txt>
          {r.notFiled.submitted ? (
            <Txt>{`Awaiting list confirmation: ${r.notFiled.submitted}`}</Txt>
          ) : null}
          {r.notFiled.incomplete ? (
            <Txt>{`Still to complete or confirm: ${r.notFiled.incomplete} (under To finish)`}</Txt>
          ) : null}
          {r.notFiled.waiting ? (
            <Txt>{`Can be filed later: ${r.notFiled.waiting} (dated after today)`}</Txt>
          ) : null}
          {changed ? (
            <Txt>{`Changed in Gas after filing: ${changed}. Change these on ACGME yourself.`}</Txt>
          ) : null}
          <Txt muted size={13}>
            A case counts as filed once Gas finds it on your ACGME case list.
          </Txt>
          {r.firstReady ? (
            <Button
              title={`File ready cases on ACGME (${r.notFiled.ready})`}
              onPress={() => router.push(`/file/${r.firstReady}`)}
            />
          ) : null}
          <Button
            subtle
            title="Open the case log"
            onPress={() => router.push("/(tabs)/log")}
          />
        </Card>
      ) : (
        <Button
          subtle
          title="Open the case log"
          onPress={() => router.push("/(tabs)/log")}
        />
      )}

      {acgme && (
        <>
          <Card>
            <Heading>{`To finish: ${r.toFinish.length}`}</Heading>
            {r.toFinish.length ? (
              r.toFinish
                .slice(0, 10)
                .map((t) => (
                  <Button
                    key={`${t.kind}-${t.id}`}
                    subtle
                    title={[
                      t.title,
                      t.owed.join(", "),
                      t.confirmations?.length
                        ? "Confirm " + t.confirmations.join(", ")
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    onPress={() =>
                      t.kind === "case"
                        ? router.push(`/case/${t.id}`)
                        : router.push("/(tabs)/log")
                    }
                  />
                ))
            ) : (
              <Txt muted>Nothing owed.</Txt>
            )}
          </Card>

          <Card>
            <Heading>Minimums behind pace</Heading>
            {!residency ? (
              <Txt muted>
                Set when your residency started (Log → Pace and forecast) to see
                which minimums are behind.
              </Txt>
            ) : r.behind.length ? (
              r.behind.map((b) => (
                <Txt key={b.title}>
                  {`${b.title}: ${b.behindBy} behind${b.perMonth !== null ? ` · ${b.perMonth} a month to finish` : ""}`}
                </Txt>
              ))
            ) : (
              <Txt muted>Every minimum is on pace or met.</Txt>
            )}
          </Card>
        </>
      )}

      <Card>
        <Heading>Next seven days</Heading>
        {r.upcoming.length ? (
          r.upcoming.map((u) => (
            <Button
              key={u.id}
              subtle
              title={`${u.date} · ${u.title}`}
              onPress={() => router.push(`/case/${u.id}`)}
            />
          ))
        ) : workspaceLoaded && !workspaceError ? (
          <Txt muted>No cases planned yet.</Txt>
        ) : null}
        <Button
          subtle
          title="Start a case"
          onPress={() => router.push("/case/new")}
        />
      </Card>
      <WeeklyReminderOptIn />
    </Screen>
  );
}
