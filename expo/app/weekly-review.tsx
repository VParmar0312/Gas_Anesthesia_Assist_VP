import { useCurrentFilings } from "../features/filing/useCurrentFilings";
/**
 * W-15: the weekly review. This week's cases against last week, day by day; what is still owed, named; complete cases
 * waiting to be filed; minimums behind pace with what each needs per month; and the cases planned for the next seven
 * days. Opens from Today. Everything is read from this phone's stores (content/weeklyReview.ts).
 */
import React from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import {
  Button,
  Heading,
  InstrumentPanel,
  Row,
  Screen,
  Skeleton,
  Txt,
  useTheme,
  NumeralFace,
  useNumeralFace,
  EmptyState,
} from "../components/ui";
import { PanelRows } from "../components/ui/clinical";
import {
  acgmeCaseStore,
  caseStore,
  preferencesStore,
  startingTotalsStore,
  targetStore,
  useStore,
  workspaceStore,
} from "../services/data";
import { deriveRequirements } from "../content/cases";
import { useProgressLog, useStart, useUnread } from "../features/log/useProgressLog";
import { logView } from "../content/onboarding";
import { placedRows } from "../content/acgme/targets";
import { paceStart, Residency } from "../content/acgme/pace";
import { changedSinceFiling, weeklyReview } from "../content/weeklyReview";
import { CHECK_LIST } from "../content/acgme/filingScreen";
import { localDate } from "../features/QuickLog";
import { StoreHealth } from "../features/StoreHealth";
import { NOT_COUNTED, TARGETS_UNREAD } from "../content/storeHealth";
import { WeeklyReminderOptIn } from "../features/FilingReminder";
import { FinishChips } from "../features/review/FinishChips";
import { submitAllCount } from "../content/acgme/filingRun";
import { dayTitleIn } from "../utils/dayTitle";
import { ChartValue } from "../features/today/TodayCharts";
import { s as kit } from "../components/ui/styles";
import { capAt, largeContent } from "../components/ui/Txt";
import { roleCaps, textRoles } from "../constants/theme";
import { usePieceFit } from "../components/ui/useFactLines";

const DAY = ["M", "T", "W", "T", "F", "S", "S"];
/** S-190: what VoiceOver reads for each bar: the full day name (the drawn letter alone reads "M", "T", "T"). */
const DAY_NAME = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** S-886 (8): a text button that ends its card gives back its own 12 pt, so its words stand as far from the foot as text does. */
const lastPlain = { marginBottom: -12 } as const;
/** C2.P (papercuts-c2r 18): the space the kit's Heading keeps above itself, which one that is first in its card gives back. */
const HEADING_TOP = 12;
function CardHeading({ children, ...heading }: Pick<React.ComponentProps<typeof Heading>, "role" | "viewer"> & { children: React.ReactNode }) {
  return (
    <View style={{ marginTop: -HEADING_TOP }}>
      <Heading {...heading}>{children}</Heading>
    </View>
  );
}

/**
 * C2.7 (T-C2.7): the week's count, the one large number of this screen, on its words' line. A nested text takes its own cap
 * (RCTAttributedTextUtils.mm reads it from each piece): 1.3x, and past that never smaller than the words beside it. A nested
 * text is no view of its own, so its heading names it in the Large Content Viewer.
 */
function WeekCount({ children }: { children: string }) {
  const { fontScale } = useWindowDimensions();
  const face = useNumeralFace();
  const { numeralHero, cardTitle } = textRoles;
  const cap = Math.max(roleCaps.numeralHero!, (fontScale * cardTitle.fontSize) / numeralHero.fontSize);
  return (
    <Text {...capAt(cap)} style={[numeralHero, face]}>
      {children}
    </Text>
  );
}

/** C2.7: a line of words whose numbers take the screen's numeral face. */
function Digits({ children }: { children: string }) {
  const face = useNumeralFace();
  return children.split(/([+-]?\d+)/).map((part, i) =>
    i % 2 ? (
      <Text key={i} style={[{ fontVariant: ["tabular-nums"] }, face]}>
        {part}
      </Text>
    ) : (
      part
    ),
  );
}

/**
 * U3.8 fix (rule 3, numbers are the heroes): a count beside its words, the words on the left and the number at the
 * end of the row in tabular numerals, so the counts line up down the card. A heading row (`heading`) is the card's
 * title with its count in the large numeral role. The row is one element for VoiceOver, read as "Ready to file: 1";
 * a heading row carries the header role itself (iOS merges the Heading inside it), so it stays in the headings rotor.
 */
function CountRow({
  label,
  n,
  heading = false,
}: {
  label: string;
  n: number;
  heading?: boolean;
}) {
  return (
    <View
      accessible
      accessibilityRole={heading ? "header" : undefined}
      accessibilityLabel={`${label}: ${n}`}
      style={{ flexDirection: "row", alignItems: "baseline", gap: 12, marginTop: heading ? -HEADING_TOP : 0 }}
    >
      <View style={{ flex: 1 }}>
        {heading ? <Heading>{label}</Heading> : <Txt>{label}</Txt>}
      </View>
      <ChartValue large={heading}>{n}</ChartValue>
    </View>
  );
}

/** S-734: a card's title whose number could not be counted. */
function NotCounted({ label }: { label: string }) {
  return (
    <>
      <CardHeading>{label}</CardHeading>
      <Txt muted>{NOT_COUNTED}</Txt>
    </>
  );
}

/**
 * U3.8 fix (rule 3, copy): a minimum behind pace. The minimum on the left; at the end of the row the cases it is behind
 * in the numeral role with its word, "behind", in the lighter secondary text, so the number never stands unnamed; under
 * the minimum, the cases a month that would finish it ("0.8 a month to finish"; in the last month, "3 more to finish").
 * One element for VoiceOver, read as the sentence "Noncardiac thoracic, 3 behind, 0.8 a month to finish".
 */
function BehindRow({
  title,
  behindBy,
  need,
}: {
  title: string;
  behindBy: number;
  need: string;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${title}, ${behindBy} behind, ${need}`}
      style={{ gap: 2 }}
    >
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Txt>{title}</Txt>
        </View>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
          <ChartValue>{behindBy}</ChartValue>
          <Txt muted role="secondary">behind</Txt>
        </View>
      </View>
      <Txt muted role="secondary">{need}</Txt>
    </View>
  );
}

/**
 * U3.8 fix (native feel, rule 2): a section of this screen is one grouped surface, a fill and no border (a border or a
 * fill, never both). The kit's Card keeps its border elsewhere; on this screen every section is a fill.
 */
function Section({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    // C3.2: cut to its corner, which a held last row's ground would pass by under a point.
    <View style={[kit.card, { backgroundColor: t.surface, borderWidth: 0, overflow: "hidden" }]}>
      {children}
    </View>
  );
}

/**
 * U3.8 fix (native feel): label and value lines as one grouped list, a hairline between lines, starting at the text and
 * running to the section's trailing edge as an iOS list's separators do. A line that is not drawn (null) takes no
 * hairline.
 */
function Lines({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const lines = React.Children.toArray(children);
  return (
    <View>
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {i > 0 ? (
            <View
              accessible={false}
              style={{
                height: StyleSheet.hairlineWidth,
                marginRight: -16,
                backgroundColor: t.separator,
              }}
            />
          ) : null}
          <View style={{ paddingVertical: 12 }}>{line}</View>
        </React.Fragment>
      ))}
    </View>
  );
}

/**
 * U3.8 fix (rule 2): a grouped list inside a card. The rows' own 16 pt side padding takes the card's place, so a row's
 * text lines up with the card's heading and the other rows of the card, as an iOS list section does. C3.2 (S-888 (3)): the
 * rows draw no surface or corner of their own, so a held one's ground is square and flush with the card's sides.
 */
function InCard({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ marginHorizontal: -16 }}>
      <PanelRows inset={16}>{children}</PanelRows>
    </View>
  );
}

export default function WeeklyReviewScreen() {
  const router = useRouter();
  const t = useTheme();
  const { data: legacy, loaded: legacyLoaded } = useStore(caseStore);
  const { data: log, loaded: logLoaded } = useStore(acgmeCaseStore);
  // S-343: the minimums count each case with only the answers it was given.
  const counting = useProgressLog();
  const start = useStart();
  const { loaded: totalsLoaded } = useStore(startingTotalsStore);
  const { data: targets, loaded: targetsLoaded } = useStore(targetStore);
  const { data: prefs, loaded: prefsLoaded } = useStore(preferencesStore);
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
  const unread = useUnread();
  /** S-739: under each count while some cases could not be read. */
  const short = unread.short ? <Txt muted role="secondary">{unread.short}</Txt> : null;
  /** S-791: the same under a count of some days, for a case that can be of those days. */
  const weeks = unread.weeks ? <Txt muted role="secondary">{unread.weeks}</Txt> : null;
  const next = unread.next ? <Txt muted role="secondary">{unread.next}</Txt> : null;
  const listsUnread = unread.log || !!workspaceError || !!filingError;
  const { acgme } = logView(prefs.role);
  const today = localDate();
  const residency: Residency | null = prefs.residencyStart
    ? {
        start: prefs.residencyStart,
        years: prefs.residencyYears === "4" ? 4 : 3,
      }
    : null;
  const r = weeklyReview(
    log,
    workspace,
    residency ? placedRows(deriveRequirements(legacy, counting, paceStart(residency), start), targets, residency, today) : null,
    today,
    filing,
  );
  const changed = changedSinceFiling(log, filing);
  // U3.8 (S-084): a count or an empty message waits for the stores it reads, so it never shows a false zero.
  const finishLoaded = logLoaded && workspaceLoaded && filingLoaded;
  const paceLoaded = prefsLoaded && legacyLoaded && targetsLoaded && totalsLoaded && logLoaded;
  // U3.8: the n the filing screen's "Submit all (n)" offers when this button opens the first ready case (D-72: the
  // button only opens it; the resident starts Submit all there).
  const fileCount = r.firstReady ? submitAllCount(r.firstReady, r.readyIds) : 0;
  // U3.8 (rule 8): a day as Today's title writes it, with the year only outside this one.
  const day = (d: string) => dayTitleIn(d, today);
  // C2.R (S-863 item 19): in the subtitle a day is one piece on its line ("Mon 21 Dec"), as in dayRangeIn. Not in a row's
  // title: its size fit does not know a joined date, so at the largest text the date broke inside a word ("27 D / ec").
  const whole = (d: string) => day(d).replace(/ /g, "\u00a0");
  // "to" keeps to the second day, so it is never alone on a line; at the largest text the line is a little smaller for it.
  const weekLine = `Week of ${whole(r.week.start)} to\u00a0${whole(r.week.end)}`;
  const weekFit = usePieceFit(weekLine);
  const most = Math.max(1, ...r.byDay.map((d) => d.n));
  const diff = r.logged - r.lastWeek;
  const weekHead = { role: "cardTitle", viewer: largeContent(`${r.logged} logged this week`) } as const;
  return (
    // C1.3: the rounded numeral face for this screen's counts (iOS only; components/ui/NumeralFace.tsx).
    <NumeralFace>
    <Screen
      title="Weekly review"
      subtitle={weekLine}
      subtitleMaxScale={weekFit}
      back
    >
      <StoreHealth />
      {/* C2.7 (T-C2.7): the week is what this screen is about, so its count and its bars stand on the instrument panel. The
          space after the number is the number's own: 8 pt at its size. */}
      {unread.log ? (
        <Section>
          <NotCounted label="Logged this week" />
        </Section>
      ) : logLoaded ? (
        <>
          <InstrumentPanel>
            <CardHeading {...weekHead}>
              <WeekCount>{`${r.logged} `}</WeekCount>
              logged this week
            </CardHeading>
            <Txt muted>
              <Digits>{`${r.lastWeek} last week${diff ? `\u00a0(${diff > 0 ? "+" : ""}${diff})` : ""}`}</Digits>
            </Txt>
            {/* S-176: the week's bars read the case log too, so they wait for it with the counts (no row of empty
                days while it loads). */}
            {/* S-182: the row has no fixed height, so a day label grown by the phone's text size pushes the row down
                instead of lifting the bars over the line above. Each bar sits in a fixed 44 px slot (no text in it)
                with its label under the slot, in normal flow. */}
            <View
              accessible
              accessibilityLabel={r.byDay
                .map((d, i) => `${DAY_NAME[i]} ${d.n}`)
                .join(", ")}
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                gap: 8,
                paddingTop: 12,
              }}
            >
              {r.byDay.map((d, i) => (
                <View
                  key={d.date}
                  style={{ flex: 1, alignItems: "center", gap: 4 }}
                >
                  <View
                    style={{
                      height: 44,
                      width: "100%",
                      justifyContent: "flex-end",
                      alignItems: "center",
                    }}
                  >
                    <View
                      style={{
                        width: "70%",
                        height: Math.max(2, (d.n / most) * 44),
                        borderRadius: 8,
                        backgroundColor: d.n ? t.panel.mark : t.panel.track,
                      }}
                    />
                  </View>
                  <Txt role="label" muted>
                    {DAY[i]}
                  </Txt>
                </View>
              ))}
            </View>
          </InstrumentPanel>
          {weeks}
        </>
      ) : (
        <Section>
          <Skeleton widths={["60%", "40%"]} label="Loading this week" />
        </Section>
      )}

      {/* U3.8 fix: the counts below read the case log too, so the card waits for it as well (no false 0 / 0 / 0). */}
      {acgme && finishLoaded && !listsUnread ? (
        <Section>
          <CountRow heading label="Logged but not filed" n={r.notFiled.total} />
          {short}
          <Lines>
            <CountRow label="Filed on ACGME this week" n={r.filedThisWeek} />
            <CountRow label="Ready to file" n={r.notFiled.ready} />
            {r.notFiled.toCheck ? <CountRow label={CHECK_LIST} n={r.notFiled.toCheck} /> : null}
            {r.notFiled.submitted ? (
              <CountRow label="Awaiting list confirmation" n={r.notFiled.submitted} />
            ) : null}
            {r.notFiled.incomplete ? (
              <CountRow
                label="Still to complete or confirm (under To finish)"
                n={r.notFiled.incomplete}
              />
            ) : null}
            {r.notFiled.waiting ? (
              <Txt>{`Can be filed later: ${r.notFiled.waiting} (dated after today)`}</Txt>
            ) : null}
            {changed ? (
              <View style={{ gap: 2 }}>
                <CountRow label="Changed in Gas after filing" n={changed} />
                <Txt muted role="secondary">Change these on ACGME yourself.</Txt>
              </View>
            ) : null}
          </Lines>
          <Txt muted role="secondary">
            A case counts as filed once Gas finds it on your ACGME case list.
          </Txt>
          {r.firstReady ? (
            <Button
              title={`File ready cases on ACGME (${fileCount})`}
              onPress={() => router.push(`/file/${r.firstReady}`)}
            />
          ) : null}
          {/* Text only under the filled button; alone, it is a button. */}
          <View style={r.firstReady ? lastPlain : null}>
            <Button
              plain={!!r.firstReady}
              subtle={!r.firstReady}
              title="Open the case log"
              onPress={() => router.push("/(tabs)/log")}
            />
          </View>
        </Section>
      ) : acgme && !finishLoaded && !workspaceError && !filingError ? (
        // U3.8 fix (rule 9): while the counts load, the card keeps its loaded shape and place: the count rows, the File
        // button's slot, then the case-log button, as the loaded card orders them.
        <Section>
          <Skeleton widths={["70%", "90%", "90%"]} label="Loading what is not filed" />
          <Skeleton widths={["100%"]} height={48} label="Loading the File button" />
          <View style={lastPlain}>
            <Button
              plain
              title="Open the case log"
              onPress={() => router.push("/(tabs)/log")}
            />
          </View>
        </Section>
      ) : (
        <Button
          subtle
          title="Open the case log"
          onPress={() => router.push("/(tabs)/log")}
        />
      )}

      {acgme && (
        <>
          <Section>
            {!finishLoaded ? (
              <Skeleton widths={["50%", "80%"]} label="Loading cases to finish" />
            ) : listsUnread ? (
              <NotCounted label="To finish" />
            ) : (
              <CountRow heading label="To finish" n={r.toFinish.length} />
            )}
            {finishLoaded && !listsUnread ? short : null}
            {!finishLoaded ? null : !r.toFinish.length ? (
              listsUnread || short ? null : <EmptyState section>Nothing owed.</EmptyState>
            ) : (
              // U3.8 fix (rule 2): a case to finish is a row of a grouped list (left-aligned, a chevron, a hairline
              // between rows), not a bordered button like Open the case log and Start a case.
              <InCard>
                {r.toFinish.slice(0, 10).map((t) => {
                  // toFinish titles read "date · procedure" (content/todayCases.ts); the day reads as Today writes it.
                  const [date, ...rest] = t.title.split(" · ");
                  return (
                    <React.Fragment key={`${t.kind}-${t.id}`}>
                      <Row
                        title={[day(date), rest.join(" · ")]
                          .filter(Boolean)
                          .join(" · ")}
                        detail={[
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
                      {t.kind === "log" ? (
                        <FinishChips
                          inset
                          entry={log.find((c) => c.caseId === t.id)}
                          log={log}
                        />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </InCard>
            )}
            {finishLoaded && r.toFinish.length > 10 ? (
              <Txt muted role="secondary">{`${r.toFinish.length - 10} more on the Log tab`}</Txt>
            ) : null}
          </Section>

          <Section>
            <CardHeading>Behind pace</CardHeading>
            {residency && !unread.pace ? short : null}
            {residency && !unread.pace && unread.targets ? <Txt muted role="secondary">{TARGETS_UNREAD}</Txt> : null}
            {unread.pace ? (
              <Txt muted>{NOT_COUNTED}</Txt>
            ) : !paceLoaded ? (
              <Skeleton widths={["80%"]} label="Loading your minimums" />
            ) : !residency ? (
              <Txt muted>
                Set when your residency started (Log → Pace and forecast) to see
                which minimums are behind.
              </Txt>
            ) : !r.behind.length && !r.majorityShort && r.unsure ? (
              <Txt muted>
                {`No minimum is known to be behind. ${r.unsure} cannot be judged from ACGME's number alone: see Progress on the Log tab.`}
              </Txt>
            ) : !r.behind.length && !r.majorityShort ? (
              paceLoaded && <Txt muted>Every minimum is on pace or met.</Txt>
            ) : (
              <Lines>
                {r.behind.map((b) => (
                  <BehindRow
                    key={b.title}
                    title={b.title}
                    behindBy={b.behindBy}
                    need={b.need}
                  />
                ))}
                {r.behindMore > 0 ? (
                  <Txt muted role="secondary">{`${r.behindMore} more on the Log tab, under Progress`}</Txt>
                ) : null}
                {/* S-471, S-542: the number is not behind, but with too few open cases it is not on pace either. */}
                {r.majorityShort ? <Txt muted>{r.majorityShort}</Txt> : null}
                {r.behindOpen ? <Txt muted>{r.behindOpen}</Txt> : null}
              </Lines>
            )}
          </Section>
        </>
      )}

      <Section>
        <CardHeading>Next seven days</CardHeading>
        {r.upcoming.length ? (
          // U3.8 fix (rule 2): a planned case is a grouped list row, as To finish's are; Start a case stays a button.
          <InCard>
            {r.upcoming.map((u) => (
              <Row
                key={u.id}
                title={`${day(u.date)} · ${u.title}`}
                onPress={() => router.push(`/case/${u.id}`)}
              />
            ))}
          </InCard>
        ) : workspaceLoaded && !workspaceError ? (
          next ?? <EmptyState section>No cases planned yet.</EmptyState>
        ) : null}
        <Button
          subtle
          title="Start a case"
          onPress={() => router.push("/case/new")}
        />
      </Section>
      <WeeklyReminderOptIn />
    </Screen>
    </NumeralFace>
  );
}
