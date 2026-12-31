import { useLocalDay } from "../../../services/useServiceDay";
import { useCurrentFilings } from "../../../features/filing/useCurrentFilings";
import { Grid, Panel, PanelRows, Tile } from "../../../components/ui/clinical";
import { useRouter } from "expo-router";
import React, { useState, useSyncExternalStore } from "react";
import { View, useWindowDimensions } from "react-native";
import {
  Accordion,
  Button,
  Choice,
  Icon,
  Notice,
  PressableScale,
  Row,
  RowGroup,
  Screen,
  Txt,
  sentence,
  useTheme,
} from "../../../components/ui";
import { FilledButtons } from "../../../components/ui/theme";
import { FactLine } from "../../../components/ui/FactLine";
import { StaticScope } from "../../../components/ui/StaticScope";
import { useFactLines } from "../../../components/ui/useFactLines";
import { CaseCard } from "../../../components/flow/CaseCard";
import { AX1, metrics, space, type OrDimSetting } from "../../../constants/theme";
import { crisisEntries } from "../../../content/catalog";
import { v1CrisisHref, v1OnlyCrisisEntries } from "../../../content/crisisList";
import { logView } from "../../../content/onboarding";
import { withCase } from "../../../content/routes";
import {
  displayStatus,
  currentCase,
  loggedToday,
} from "../../../content/caseNow";
import { casePlace, dayWord } from "../../../content/caseName";
import { caseHeader, owed } from "../../../content/caseWorkspace";
import { EntryRow } from "../../../features/Discovery";
import { CrisisChip } from "../../../features/CrisisChip";
import { crisisFirst } from "../../../content/crisisOrder";
import { crashProbe } from "../../../features/dev/crashProbe";
import { useSeenAt } from "../../../features/useSeenAt";
import { CasePage } from "../../../features/case/CasePage";
import { useRoomBack, useRoomStage } from "../../../features/case/useRoomPage";
import { caseDeletes } from "../../../features/case/CaseHistory";
import { caseSubtitle, statusWord } from "../../../features/case/caseStatus";
import { refusedText } from "../../../features/case/undoDelete";
import {
  loggedCaseCard,
  loggedLine,
  otherCaseCard,
} from "../../../features/case/orCaseCards";
import { AskAfterLog } from "../../../features/attending/AskAfterLog";
import { LogTodayButton } from "../../../features/log/LogTodayButton";
import { NotMineUndo } from "../../../features/log/NotMine";
import { UnlockCard, useLock } from "../../../features/AppLock";
import { StoreUnread } from "../../../features/StoreHealth";
import { GLOVE_TAB_BAR_NOTICE, roomWords } from "../../../content/shell";
import { useNativeShellPossible } from "../../../services/shell";
import { isEarlierEvent, startedTitle } from "../../../utils/crisisSteps";
import {
  crisisStore,
  preferencesStore,
  usePreference,
  useStore,
  workspaceStore,
} from "../../../services/data";

/**
 * B-16 and D-55: the middle tab. When the resident has a case today (or tomorrow, the evening before; or one in the
 * room since before midnight, S-241), the tab is that case: checklist, drugs, calculators, notes and "Case done · log
 * it" (W-17). D-74: one Crisis chip at the top opens the list of crisis protocols (each one tap from it). With no case, the tab is the OR toolkit:
 * the Crisis chip, Start a case, the tools used in the room, then the full crisis list in one fold (S-056): all 13
 * protocols, the list the Crisis chip opens (S-215).
 * U4.2 (S-086): in both views the room control (glove mode and OR-dim, one control) sits beside the Crisis chip, in
 * its row (RoomRow). Other cases and today's logged cases are drawn with the shared case card. S-108: no
 * filled action button on the tab; Start a case is an unfilled button, as Start another case is.
 */
export default function OperatingRoom() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("or-home");
  const router = useRouter();
  const t = useTheme();
  const { data: p } = useStore(preferencesStore);
  const { data: events } = useStore(crisisStore);
  const { data: cases } = useStore(workspaceStore);
  const { data: filing } = useCurrentFilings();
  const today = useLocalDay();
  // B-14: while locked the OR tab shows crisis-first, with no case details; protocols and tools stay open.
  const { locked } = useLock();
  // S-948: Back to the card on Today or Plan that opened this page.
  const roomBack = useRoomBack();
  const { fontScale } = useWindowDimensions();
  const cc = currentCase(cases, today);
  const current = locked ? undefined : cc.current;
  const stage = useRoomStage(current);
  const others = cc.others;
  const doneToday = locked ? [] : loggedToday(cases, today);
  // U4.2 (S-086): each logged case is one case card. What it still owes is its caution line (a personal log owes
  // nothing); otherwise its status word leads its facts. Fix pass 4 (states): a logged case shows no checklist count, as
  // on the Log tab (orCaseCards.ts). Fix pass 7: its facts wrap (U4.1's wrap, as on Plan) instead of being cut.
  // Fix pass 8 (rule 2): the section's cards are grouped (fill, no border) in one surface with hairlines between them
  // (RowGroup), so a border, a fill and a rail never stack on one row.
  const loggedList = doneToday.length ? (
    <>
      <Txt bold>{`Logged today (${doneToday.length})`}</Txt>
      <RowGroup>
        {doneToday.map((c) => {
          const acgme = logView(p.role).acgme;
          const o = acgme ? owed(c) : [];
          const status = displayStatus(c, filing[c.draft.caseId]?.status);
          const owes = status === "done" && o.length > 0;
          const card = loggedCaseCard(
            c,
            status,
            !acgme
              ? "Logged"
              : owes
                ? undefined
                : statusWord(c, filing[c.draft.caseId]?.status),
            owes ? o : [],
          );
          // S-418: tomorrow's case, logged the evening before.
          if (c.draft.date !== today) card.when = "Tomorrow";
          return (
            <CaseCard
              key={c.id}
              {...card}
              wrap
              grouped
              onPress={() => router.push(`/case/${c.id}`)}
            />
          );
        })}
      </RowGroup>
    </>
  ) : null;
  // S-237: an event left for hours is not active. A plain row still leads to its page, where Resume is.
  const seenAt = useSeenAt();
  const active = events.filter((e) => !isEarlierEvent(e, seenAt));
  const earlier = events.flatMap((event) => {
    if (active.includes(event)) return [];
    const v2 = crisisEntries.find((e) => e.id === event.protocol);
    const entry = v2 ?? v1OnlyCrisisEntries.find((e) => e.id === event.protocol);
    if (!entry) return [];
    const href = v2
      ? ({ pathname: "/(tabs)/or/crisis/[protocolId]", params: { protocolId: entry.id } } as const)
      : v1CrisisHref(entry.id);
    return (
      <Row
        key={entry.id}
        title={entry.title}
        detail={`Earlier event, ${startedTitle(event.startedAt)}`}
        onPress={() => router.push(href)}
      />
    );
  });
  // C3.1: static, as every way to Crisis: each opens a protocol. (The group reads its rows, so the scope is round it.)
  const earlierEvents = earlier.length ? (
    <StaticScope>
      <RowGroup>{earlier}</RowGroup>
    </StaticScope>
  ) : null;
  const activeEvents = active.length ? (
    <Panel title="Active events" tone="rose" icon="clock">
      <Txt>Resume progress below. Elapsed time is not a medication alarm.</Txt>
      {active.map((event) => {
        const entry = crisisEntries.find((e) => e.id === event.protocol);
        if (entry) return <EntryRow key={entry.id} entry={entry} />;
        // S-318: a protocol with only its v1.0.0 screen keeps its event too.
        const v1 = v1OnlyCrisisEntries.find((e) => e.id === event.protocol);
        return v1 ? <EntryRow key={v1.id} entry={v1} href={v1CrisisHref(v1.id)} /> : null;
      })}
    </Panel>
  ) : null;
  const tools = (
    <>
      <Txt bold>Tools in the room</Txt>
      {/* U2.3b fix 4 (S-077, D-60): the four tiles are slate and told apart by their icons, as on Library and Tools.
          S-086 (critic, rule 2): plain, a fill and no border, as Library's root tiles (Tile plain, U4.4). */}
      <Grid>
        <Tile
          title="Calculators"
          subtitle="Weight, fluids, blood, local, MAC, PONV, drips, antibiotics"
          icon="calculator"
          tone="slate"
          plain
          onPress={() => router.push("/appstore/calculators")}
        />
        <Tile
          title="Pediatric sizing"
          subtitle="ETT, LMA, blade, doses, vitals"
          icon="baby"
          tone="slate"
          plain
          onPress={() => router.push("/appstore/pediatric")}
        />
        <Tile
          title="Airway assessment"
          subtitle="Mallampati, LEMON, STOP-Bang"
          icon="airway"
          tone="slate"
          plain
          onPress={() => router.push("/appstore/airway")}
        />
        <Tile
          title="All tools"
          subtitle="Dilutions, infusions, acid–base and more"
          icon="layers"
          tone="slate"
          plain
          onPress={() => router.push(withCase("/(tabs)/or/tools", current?.id))}
        />
      </Grid>
    </>
  );

  // S-145 (GAS2-S2-13 (a)): at the accessibility text sizes the Crisis chip comes first, under the title, and the
  // subtitle follows it; below AX1 Screen draws the subtitle as before (the same <Txt muted> above the chip).
  const early = crisisFirst(fontScale);

  // C2.R: the two facts lines break between facts, as on the case page.
  const factLines = useFactLines();
  if (current) {
    // S-170: the meta line reads the case's filing status as the case page does (caseSubtitle with the status), and
    // is built from its parts, so it never ends in "Today · ".
    const meta = factLines([
      dayWord(current.draft.date, today),
      casePlace(current, cases),
      ...caseSubtitle(
        current,
        filing[current.draft.caseId]?.status,
        logView(p.role).acgme,
      )
        .split(" · ")
        .slice(1),
    ]
      .filter(Boolean)
      .join(" · "));
    // C2.R (S-863 item 2): the case's own facts, right after that line as on the case page; the Crisis row follows both, and
    // still leads them at the accessibility sizes (S-145).
    const facts = <FactLine facts={caseHeader(current)} />;
    return (
      // S-418: keyed, so when the case is logged or another takes its place the tab starts at its top.
      <Screen
        key={current.id}
        title={current.draft.procedure ?? "Your case"}
        subtitle={early ? undefined : meta}
        onBack={roomBack}
      >
        {early ? null : facts}
        <RoomRow>
          <CrisisChip />
        </RoomRow>
        {early ? <Txt muted>{meta}</Txt> : null}
        {early ? facts : null}
        {/* S-442: the next case takes the place of the one just logged, and the list of the day is far below it. */}
        {doneToday.length ? <Txt muted role="body">{loggedLine(doneToday, today)}</Txt> : null}
        {activeEvents}
        {earlierEvents}
        <StoreUnread store={crisisStore} />
        {/* U4.2 fix (S-108): no filled primary anywhere in the case on the OR tab, the board's class confirmation, an
            inline edit's Save and every fold included (components/ui/theme.tsx FilledButtons). */}
        <FilledButtons.Provider value={false}>
          <CasePage
            initialStage={stage}
            place="or"
            key={current.id}
            c={current}
          />
        </FilledButtons.Provider>
        <NotMineWhileDeleting id={current.id} />
        {/* U4.2 (S-086): the other open cases today and tomorrow, as case cards; each opens on its room stage. Fix pass 4
            (hierarchy): they follow the active case, so its meta line and tools stay under its title. Fix pass 8 (rule 2):
            grouped cards in one surface with hairlines between them, as Plan's lists. */}
        {others.length ? <Txt bold>Other cases</Txt> : null}
        {others.length ? (
          <RowGroup>
            {others.map((c) => (
              <CaseCard
                key={c.id}
                {...otherCaseCard(c, today, cases)}
                grouped
                onPress={() => router.push(`/case/${c.id}?stage=room`)}
              />
            ))}
          </RowGroup>
        ) : null}
        {/* S-108: the batch button is drawn outlined on OR (Today keeps its fill); its D-51 rules are its own. */}
        <FilledButtons.Provider value={false}>
          <LogTodayButton min={2} />
        </FilledButtons.Provider>
        {loggedList}
        <FilledButtons.Provider value={false}>
          <Button subtle title="Start another case" onPress={() => router.push("/capture")} />
        </FilledButtons.Provider>
        {tools}
      </Screen>
    );
  }

  const meta =
    "Crisis references first. Call for help. Use the locally adopted emergency pathway.";
  return (
    <Screen title="In the OR" subtitle={early ? undefined : meta} onBack={roomBack}>
      {/* Y-03a, D-74: the Crisis chip opens the tab, as in the case view, so the crisis list is one tap from the top on
          an iPhone SE. U4.2: the room control sits beside it. S-108 (lead decision, Q1 option b): Start a case is the
          kit's unfilled Button, the control the case view uses for Start another case; no filled button on the tab. */}
      <RoomRow>
        <CrisisChip />
      </RoomRow>
      {early ? <Txt muted>{meta}</Txt> : null}
      {/* S-463: right under the chip, as in the case view: lower down a running event was under an SE's tab bar. */}
      {activeEvents}
      {earlierEvents}
      {locked ? null : <NotMineUndo pinned atOnce />}
      {/* F-09 (U7.3): the case logged last here took its page's messages with it; above the day's list, so it is in view
          however long that is. With a case left, its page has the line. */}
      {locked ? null : <AskAfterLog />}
      <FilledButtons.Provider value={false}>
        <Button
          subtle
          title="Start a case (plan, checklist, log)"
          hint="Your case opens here: checklist, drugs, calculators, notes and logging."
          onPress={() => router.push("/capture")}
        />
      </FilledButtons.Provider>
      {locked ? (
        <UnlockCard />
      ) : (
        <FilledButtons.Provider value={false}>
          <LogTodayButton />
        </FilledButtons.Provider>
      )}
      {loggedList}
      <StoreUnread store={crisisStore} />
      {p.emergencyContact && (
        <Txt bold>Local emergency contact: {p.emergencyContact}</Txt>
      )}
      {tools}
      {/* S-056: the full crisis list repeats the Crisis chip's list, so it folds into one line; the source notice travels
          with it unchanged (D-12). Every protocol stays two taps from the top through the chip (D-74).
          S-215: the fold lists all 13 protocols, as /or/crisis does: the seven 2.0 pages, then the six v1.0.0-only
          protocols, each opening its own v1.0.0 screen unchanged (D-12). The App Store set's row ("Crisis protocols
          (13)") left the fold: with the fold listing 7 it read as a second, larger list. The v1.0.0 set stays one tap
          from the Crisis chip's list ("Version 1.0 crisis cards") and in Tools.
          S-215 fix (native feel, D-74): the fold is a quiet disclosure row (the title, a rose chevron; no box, no +/−),
          so no second rose box sits under the one Crisis chip. S-215 fix (density, rule 2): open, the 13 rows are one
          grouped list, drawn as /or/crisis draws them: one surface (a fill, no border) with flat rows and a hairline
          between them, no CRISIS kind line on each (the fold's title names the list). The amber notice is unchanged. */}
      {/* C3.1: static, as every way to Crisis: it opens at once and never depends on the motion engine. */}
      <StaticScope>
        <Accordion title={`All crisis protocols (${crisisEntries.length + v1OnlyCrisisEntries.length})`} tone="rose" disclosure>
          <Notice caution>
            These summaries are checked against their sources. They do not replace
            the full algorithms, your training or the emergency team.
          </Notice>
          <View style={{ borderRadius: 22, backgroundColor: t.surface, paddingHorizontal: 16, overflow: "hidden" }}>
            <PanelRows>
              {crisisEntries.map((entry) => (
                <EntryRow entry={entry} flat hideKind key={entry.id} />
              ))}
              {v1OnlyCrisisEntries.map((entry) => (
                <EntryRow entry={entry} flat hideKind key={entry.id} href={v1CrisisHref(entry.id)} />
              ))}
            </PanelRows>
          </View>
        </Accordion>
      </StaticScope>
    </Screen>
  );
}

/** S-244: its Undo is in the footer the case's page draws, which is away while that case is being deleted. */
function NotMineWhileDeleting({ id }: { id: string }) {
  useSyncExternalStore(caseDeletes.subscribe, caseDeletes.snapshot, caseDeletes.snapshot);
  return caseDeletes.isPending(id) ? <NotMineUndo pinned atOnce /> : null;
}

/** The Crisis chip's least height: a control that starts this far down the row stands under it. */
const CHIP_LEAST = 48;
/**
 * The least width of the Crisis chip beside the control. "Crisis" is whole on one line in it at every size below AX1, and on a
 * 430-pt phone the control stands beside it with glove mode and OR-dim both named (8 pt to spare).
 */
const CHIP_BASE = 128;
/** U4.2 (S-086): the room control's settings, in the order the open panel lists them. */
const DIM_SETTINGS: readonly OrDimSetting[] = ["auto", "on", "off"];
const GLOVE_SETTINGS = ["off", "on"] as const;

/**
 * U4.2 (S-086): the Crisis chip's row, in both views. The chip leads it (D-74); the room control sits beside it: one
 * pressable, plain muted text with no box, that opens glove mode and OR-dim in place under the row. Its closed words
 * say what each is set to (roomWords). It costs no height of its own. The case's facts are drawn above this row, under the
 * title (C2.R, S-863 item 2); from AX1 they follow it (S-145) and the control wraps under the chip. 44 pt target, 64 in
 * glove mode.
 */
function RoomRow({ children }: { children: React.ReactNode }) {
  const glove = usePreference("glove") === "on";
  const dim: OrDimSetting = usePreference("orDim") ?? "auto";
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState("");
  const keep = (write: Promise<void>) => {
    setFailed("");
    write.catch((e) => setFailed(refusedText(e)));
  };
  const { fontScale } = useWindowDimensions();
  // U1.8: the native tab bar keeps its size until Gas reopens; the JavaScript bar resizes at once.
  const nativeShell = useNativeShellPossible();
  const words = roomWords(glove, dim);
  // C2.P (papercuts-c2r 19): on a line of its own under the chip the control starts at the page's edge, as the words above and
  // under it do. `left` moves it and changes nothing else. Its end margin (S-886, 5; S-888, 14) takes 12 pt more of the row than it
  // did, so the chip may be 12 pt narrower before the row breaks (CHIP_BASE), and it breaks where it always did.
  const [under, setUnder] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
        }}
      >
        {/* s5-a (U5.1): from AX1 the chip has the whole row; beside "Display" on a Pro Max it broke as "Crisi / s". */}
        {/* S-247: both are widths, not a flexBasis: React Native keeps the first basis it works out, so on an iPhone Duo the
            chip stayed as wide as the window, and after the largest text it kept the whole row (C2.R). */}
        <View style={crisisFirst(fontScale) ? { width: "100%" } : { flexGrow: 1, width: CHIP_BASE }}>{children}</View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={words.replace(" · ", ", ")}
          accessibilityHint="Shows the glove mode and OR-dim settings"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          onPress={() => setOpen(!open)}
          onLayout={(e) => setUnder(e.nativeEvent.layout.y >= CHIP_LEAST)}
          style={{
            left: under ? -4 : 0,
            // S-886 (5), S-888 (14): its chevron stands over the prep line's: 12 pt in, and at the page's edge from AX1.
            marginRight: (fontScale >= AX1 ? 0 : space.md) - 4,
            minHeight: glove ? metrics.gloveTarget : 44,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 4,
          }}
        >
          {/* The subtitle's text role (16 pt regular, muted), so the row adds no text style to the screen. */}
          <Txt muted>{words}</Txt>
          <Icon name={open ? "chevron-up" : "chevron-down"} />
        </PressableScale>
      </View>
      {open ? (
        <View style={{ gap: 12 }}>
          {/* B-28: glove mode is one tap once the settings are open. */}
          <Choice
            label="Glove mode"
            options={GLOVE_SETTINGS}
            value={glove ? "on" : "off"}
            display={sentence}
            onChange={(v) =>
              keep(preferencesStore.update((x) => ({
                ...x,
                glove: v as (typeof GLOVE_SETTINGS)[number],
              })))
            }
          />
          <Choice
            label="OR-dim"
            options={DIM_SETTINGS}
            value={dim}
            display={sentence}
            onChange={(v) =>
              keep(preferencesStore.update((x) => ({
                ...x,
                orDim: v as OrDimSetting,
              })))
            }
          />
          {failed ? <Notice error appear>{failed}</Notice> : null}
          <Txt muted role="body">
            Auto dims this tab whenever Gas is dark.
          </Txt>
          {nativeShell ? (
            <Txt muted role="secondary">
              {GLOVE_TAB_BAR_NOTICE}
            </Txt>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
