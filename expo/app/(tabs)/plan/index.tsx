import React, { useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { PressableScale } from "../../../components/ui/PressableScale";
import { useRouter } from "expo-router";
import {
  Appear,
  Button,
  Icon,
  InstrumentPanel,
  Notice,
  Row,
  RowGroup,
  Screen,
  MessageFooter,
  Skeleton,
  Toast,
  useRoleProps,
  useRoleStyle,
  useTheme,
  NumeralFace,
} from "../../../components/ui";
import { CaseCard, SwipeRow } from "../../../components/flow";
import { ACCESSIBILITY_SCALE } from "../../../components/ui/Row";
import PlanArt from "../../../components/ui/PlanArt";
import { usePagedCount } from "../../../components/ui/usePagedCount";
import { caseRecords, filingStore, maybeSent, useStore, workspaceStore } from "../../../services/data";
import { removePage } from "../../../services/logTrash";
import { useCurrentFilings } from "../../../features/filing/useCurrentFilings";
import { Private, useLock } from "../../../features/AppLock";
import { useLocalDay } from "../../../services/useServiceDay";
import { TomorrowLine } from "../../../features/schedule/DayLines";
import { DICTATION_ENABLED } from "../../../content/dictation";
import { metrics, textRoles, tube } from "../../../constants/theme";
import { lastWordsTogether } from "../../../utils/lastWords";
import { caseDeletes } from "../../../features/case/CaseHistory";
import { unsavedNotes } from "../../../features/case/CaseNotes";
import { DELETED_MESSAGE, refusedText } from "../../../features/case/undoDelete";
import { useRoomPage } from "../../../features/case/useRoomPage";
import {
  cardWhen,
  hasRemovable,
  planSections,
  type PlanCard,
  type PlanSection,
} from "../../../features/plan/planModel";

/**
 * U4.1 (S-085): a list's section header, as iOS groups a list (the secondary role, muted): the day over its plans and
 * "Get ready" over the rows. It reuses the case card's own secondary style, so Plan adds no text style of its own.
 */
/**
 * U4.1 fix: the space above a section header, wider than the 24 it was so the plans, and Get ready below them, read as
 * separate sections as an iOS grouped list spaces them (and the first Get ready row stays out of a 375 x 667 first
 * screen with one plan, now that no footer line sits between them). U4.1 fix 2: 48, from 36, since a Today or Tomorrow
 * card no longer repeats its day: at 36 the first Get ready row showed as a 28 px sliver above the tab bar there.
 * U4.1 fix 3 (density): 32, the space between the large title and Start a case, so day sections sit as far apart as
 * the title and the hero do.
 */
const SECTION_GAP = 32;

/**
 * U4.1 fix 4 (fold): the space above Get ready, twice a day section's. The plans are content and Get ready is a list of
 * places to go, so they are two groups, spaced apart as such. With one plan on a 375 x 667 phone this also keeps the
 * first Get ready row out from under the tab bar (at 32 its top 36 px showed there, and the first screen counted 10
 * controls against the close test's 9; fix 2's comment above).
 */
const GET_READY_GAP = 2 * SECTION_GAP;

/**
 * C2.R (S-860 item 1): with nothing planned there is no plan card to hold Get ready away from, and 100 pt stood empty above
 * it while its last row was under the tab bar on an iPhone Pro Max. 40 pt of it goes back. C2.7: Get ready's own header gives
 * it back, so the line for tomorrow, when there is one, keeps its place between the two.
 */
const EMPTY_TUCK = SECTION_GAP + 8;

function GroupHeader({ children, gap = SECTION_GAP }: { children: string; gap?: number }) {
  const t = useTheme();
  return (
    <Text accessibilityRole="header" style={{ ...textRoles.secondary, color: t.muted, marginTop: gap }}>
      {children}
    </Text>
  );
}

/**
 * U4.1 (S-085): the toast after a removed plan, with the verb the screen uses. The case goes as the case page's
 * Delete does (features/case/undoDelete.ts): nothing is written until the Undo window ends. U4.1 fix: it names which
 * plan by its day ("Plan for Tue 22 Dec removed."), never by procedure, attending or note text (B-14b, as CasePage's
 * toast).
 */
const removedMessage = (when: string) => `Plan for ${when} removed.`;

/**
 * C2.4: what was removed, pinned above the tab bar as every message with Undo is, for as long as its delete waits
 * (caseDeletes.waiting): the Undo never outlives it. At the largest text, and from the third on, one short line stands
 * for all that wait, and its Undo brings them all back; each is still named to VoiceOver.
 */
function RemovedPlans({ waiting }: { waiting: PlanSection["waiting"] }) {
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  const gone = caseDeletes.waiting().flatMap((id) => waiting.filter((w) => w.id === id));
  const said = (w: (typeof gone)[number]) => (w.removable ? removedMessage(w.when) : DELETED_MESSAGE);
  // Three messages would cover half of a small phone, and two of one day read the same: from the third on, one for all.
  const together = large || gone.length > 2;
  const short = (of: typeof gone) => {
    if (of.length === 1) return of[0].removable ? "Plan removed." : DELETED_MESSAGE;
    return of.every((w) => w.removable) ? `${of.length} plans removed.` : `${of.length} cases deleted.`;
  };
  const lines = together && gone.length ? [gone] : gone.map((w) => [w]);
  return (
    <MessageFooter>
      {lines.length
        ? lines.map((of) => (
            <Toast
              key={together ? "all" : of[0].id}
              message={together ? short(of) : said(of[0])}
              spoken={[...of.map(said), ...(of.length > 1 ? ["Undo brings them all back."] : [])].join(" ")}
              onUndo={() => of.forEach((w) => caseDeletes.undo(w.id))}
            />
          ))
        : null}
    </MessageFooter>
  );
}

/** U4.1: whether each plan shows its Remove row (Edit plans, at the foot of the screen, turns it on). */
const EditingContext = React.createContext(false);

/** U4.1 polish: where a case card's text starts (12 padding, the tube, its gap); the Remove row lines up with it. */
const CARD_TEXT_INSET = 12 + tube.track + tube.gap;

/**
 * U4.1 (S-085): one day's planned cases, three at a time. Each is the shared case card (the Log tab's since U3.5);
 * swiping left removes it with Undo, and in Edit each card also has a Remove row (B-10: every swipe has a tap path
 * on the same screen). A case whose removal waits out the Undo window is not drawn; RemovedPlans says so.
 *
 * U4.1 fix: a logged or filed case (the Logged day) is a card with no swipe and no Remove: it is not a plan, and its
 * delete stays on the case page's History fold. If the case page deleted one, its toast keeps that page's words.
 */
function PlanDay({ section, remove }: { section: PlanSection; remove: (c: PlanCard) => void }) {
  const router = useRouter();
  const openInRoom = useRoomPage("/plan");
  const t = useTheme();
  const today = useLocalDay();
  const editing = useContext(EditingContext);
  const [shown, more] = usePagedCount(today + section.day, 3);
  const { cards } = section;
  return (
    <View style={{ gap: 8 }}>
      <GroupHeader>{section.day}</GroupHeader>
      {cards.slice(0, shown).map((c) => {
        const card = (
          // U4.1 fix (fold words): the card's day line shows only where its heading does not already name the day
          // (Later, Earlier, Logged); the count needs no unit word, as the Log tab's cards show it.
          <CaseCard
            title={c.title}
            when={cardWhen(section.day, c.when)}
            facts={c.facts}
            done={c.done}
            total={c.total}
            stage={c.stage}
            standing={c.standing}
            next={c.next}
            wrap
            grouped
            onPress={() => (c.inRoom ? openInRoom(c.id) : router.push(c.href as never))}
          />
        );
        if (!c.removable) return <View key={c.id}>{card}</View>;
        return (
          <SwipeRow key={c.id} radius={22} left={{ label: "Remove", onAction: () => remove(c) }}>
            {/* U4.1 polish (native feel): in Edit, Remove is a row of the card's own surface, under a hairline, in the
                destructive colour (D-60), as an iOS grouped cell's delete row: one surface, one radius, not a second
                outlined button hung under the card. */}
            <View style={{ backgroundColor: t.surface, borderRadius: 22, overflow: "hidden" }}>
              {card}
              {editing ? (
                <>
                  <View
                    accessible={false}
                    style={{ height: StyleSheet.hairlineWidth, marginLeft: CARD_TEXT_INSET, backgroundColor: t.separator }}
                  />
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${c.title}, ${c.when}${c.mark ? `, ${c.mark}` : ""}`}
                    onPress={() => remove(c)}
                    highlight
                    style={{
                      minHeight: metrics.target,
                      justifyContent: "center",
                      paddingLeft: CARD_TEXT_INSET,
                      paddingRight: 12,
                    }}
                  >
                    <Text style={{ ...textRoles.body, color: t.danger }}>Remove</Text>
                  </PressableScale>
                </>
              ) : null}
            </View>
          </SwipeRow>
        );
      })}
      {cards.length > shown && (
        <Button subtle title={`Show more plans (${shown} of ${cards.length} shown)`} onPress={more} />
      )}
    </View>
  );
}

/**
 * U4.1 (S-085): the planned cases under day headings, once the store has loaded (U3.8: no false empty state). The
 * welcome sample never shows here (features/plan/planModel.ts). C2.7: with nothing planned EmptyPlan, above, says so; this
 * stays, so a plan just removed keeps its Undo.
 */
function Preparations() {
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const { data: filing } = useCurrentFilings();
  const today = useLocalDay();
  // Re-read the pending deletes whenever one starts, is undone or is written.
  const version = useSyncExternalStore(caseDeletes.subscribe, caseDeletes.snapshot, caseDeletes.snapshot);
  const planned = useMemo(
    () => planSections(cases, today, caseDeletes.isPending, filing),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `version` changes whenever isPending's answer does.
    [cases, today, version, filing],
  );
  // C2.4: a day whose only plan waits out its Undo has no heading over nothing.
  const sections = planned.filter((s) => s.cards.length);
  const [failure, setFailure] = useState("");
  // S-139: a delete the phone refused brings the case back; say why here, where it shows again.
  useEffect(() => caseDeletes.onFailed((_id, e) => setFailure(refusedText(e))), []);
  const remove = (c: PlanCard) => {
    // U4.1 fix: only a plan is removed here (never a logged or filed case's whole record).
    if (!c.removable) return;
    setFailure("");
    // U2.7: nothing is written until the Undo window ends, so Undo restores the case exactly as it was.
    caseDeletes.start(c.id, async () => {
      // S-376: its entry in Trash, if it has one, keeps what the case still owes.
      await filingStore.load();
      await removePage(caseRecords, c.id, maybeSent);
      // S-113: typed notes a refused save left in memory go with the case.
      unsavedNotes.delete(c.id);
    });
  };
  if (!loaded) return <Skeleton widths={["100%", "70%"]} label="Loading your plans" />;
  // B-20d: a store that cannot be read is named by the storage notice; never "nothing planned".
  if (error) return null;
  return (
    <>
      {failure ? <Notice error>{failure}</Notice> : null}
      {sections.map((s) => (
        <PlanDay key={s.day} section={s} remove={remove} />
      ))}
      <RemovedPlans waiting={planned.flatMap((s) => s.waiting)} />
    </>
  );
}

/**
 * C2.7 (T-C2.7; S-870 item 10, was an empty state under Start a case, with a second drawing): with nothing planned, one
 * instrument panel stands in Start a case's place. It names what will show here (04 §5.11) and holds that one filled action;
 * the board, which plans a whole list at once, is the quieter button under it. At the largest text the words alone fill an
 * iPhone SE's first screen, so the action comes before them.
 */
function EmptyPlan() {
  const router = useRouter();
  const t = useTheme();
  const { fontScale, width } = useWindowDimensions();
  const titleProps = useRoleProps("cardTitle");
  const titleStyle = useRoleStyle("cardTitle");
  const large = fontScale >= ACCESSIBILITY_SCALE;
  const detail = "Cases you plan show here by day, with their checklists.";
  const textAlign = large ? "left" : "center";
  const start = (
    <View style={{ alignSelf: "stretch", marginTop: large ? 0 : 16, marginBottom: large ? 16 : 0 }}>
      <Button title="Start a case" onPress={() => router.push("/capture")} />
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      <InstrumentPanel>
        <View style={{ alignItems: large ? "stretch" : "center" }}>
          {large ? start : null}
          {width >= 365 && fontScale <= 1.3 ? (
            <View style={{ marginBottom: 12 }}>
              <PlanArt width={160} />
            </View>
          ) : null}
          <Text {...titleProps} style={{ ...titleStyle, textAlign, color: t.onHero }}>
            Nothing planned yet
          </Text>
          <Text style={{ ...textRoles.body, textAlign, marginTop: 4, color: t.heroMuted }}>
            {large ? detail : lastWordsTogether(detail)}
          </Text>
          {large ? null : start}
        </View>
      </InstrumentPanel>
      <View style={{ alignItems: large ? "stretch" : "center" }}>
        <Button
          subtle
          title="Paste tonight's board"
          onPress={() => router.push({ pathname: "/capture", params: { mode: "board" } })}
        />
      </View>
    </View>
  );
}

export default function Prepare() {
  const router = useRouter(),
    t = useTheme();
  const { fontScale, width } = useWindowDimensions();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const { locked } = useLock();
  const today = useLocalDay();
  const [editing, setEditing] = useState(false);
  // U4.1 fix: Edit plans shows only when some card can be removed (a logged or filed case cannot). S-220: nor can a
  // plan waiting out its Undo, so this re-reads the pending deletes as Preparations does.
  useSyncExternalStore(caseDeletes.subscribe, caseDeletes.snapshot, caseDeletes.snapshot);
  const planned = planSections(cases, today, caseDeletes.isPending);
  const anyPlan = loaded && hasRemovable(planned);
  // C2.7: known to be empty: read whole (B-20d), not locked, and no card to draw. Until then Start a case is a button.
  const empty = loaded && !error && !locked && !planned.some((s) => s.cards.length);
  const titleStyle = useRoleStyle("cardTitle");
  const titleProps = useRoleProps("cardTitle");
  return (
    <NumeralFace>
    <Screen title="Plan">
      <EditingContext.Provider value={editing && anyPlan}>
        {empty ? <EmptyPlan /> : (
        <PressableScale
          accessibilityRole="button"
          onPress={() => router.push("/capture")}
          scale
          style={{
            backgroundColor: t.hero,
            borderRadius: 22,
            padding: 16,
            flexDirection: "row",
            gap: 8,
            alignItems: "center",
          }}
        >
          {/* U4.1: the card title role, as the case cards below it, so the screen keeps to one set of styles. U4.1 fix:
              the button's name alone (the sentence under it went for the fold's word budget), and the chevron the Get
              ready rows draw, not a typed chevron character. */}
          <Text {...titleProps} style={{ ...titleStyle, flex: 1, color: t.onHero }}>
            Start a case
          </Text>
          {width >= 365 && fontScale <= 1.3 && <PlanArt />}
          <Icon name="chevron-right" color={t.onHero} scale={fontScale} />
        </PressableScale>
        )}
        <Private>
          {/* K-35: tomorrow from the connected calendar, above the preparations it is for. */}
          <TomorrowLine />
          <Preparations />
        </Private>
        {/* U4.1 (S-085): the board, pasted plans, checklists, room preparation and the procedure search are one list
            under the plans, not a block of buttons above them; each row opens its final route (content/routes.ts).
            U4.1 fix 3 (copy): the Library row says where it goes, Find a procedure (its name before U4.1), so the two
            rows are not near-synonyms; the room checklist keeps one noun, preparation, as its screen's title. */}
        <GroupHeader gap={empty ? GET_READY_GAP - EMPTY_TUCK : GET_READY_GAP}>Get ready</GroupHeader>
        <Appear>
          <RowGroup>
            <Row
              title="Tonight's board"
              onPress={() => router.push({ pathname: "/capture", params: { mode: "board" } })}
            />
            <Row
              title="Paste a plan"
              onPress={() => router.push({ pathname: "/capture", params: { mode: "plan" } })}
            />
            <Row title="My checklists" onPress={() => router.push("/my-checklists")} />
            <Row
              title="Room preparation"
              hint="The preparation session checklist, saved on this phone."
              onPress={() => router.push("/(tabs)/today/preflight")}
            />
            <Row
              title="Find a procedure"
              hint="Opens the Library's procedure setups."
              // S-880: a new trip at each tap, so Library opens on Procedure whatever was chosen there since the last one.
              onPress={() => router.push({ pathname: "/library", params: { kind: "procedure", trip: String(Date.now()) } })}
            />
          </RowGroup>
        </Appear>
        {/* D-82: dictated pre-charting moves to 3.0-1; in 2.0 a plan is pasted. */}
        {DICTATION_ENABLED ? (
          <Button
            title="Dictate a pre-chart"
            subtle
            onPress={() => router.push({ pathname: "/capture", params: { mode: "dictation" } })}
          />
        ) : null}
        {/* U4.1: Edit plans, a text button as an iOS list's Edit, turns on a Remove row in each plan's card (the tap
            path beside the swipe, B-10). It is not a row of the Get ready list, which only navigates, and it sits at
            the foot of the screen so the first screen keeps Start a case and the next plan as its only content controls
            (surface budget: beside the plans it would be a third on a 375 x 667 phone). U4.1 fix (lock): it edits the
            plans, so it shows only when they do; while locked nothing draws in its place (Plan is not a covered
            route). */}
        <Private fallback={null}>
          {anyPlan ? (
            <View style={{ alignItems: "flex-end" }}>
              <Button
                plain
                title={editing ? "Done" : "Edit plans"}
                label={editing ? "Done removing plans" : undefined}
                onPress={() => setEditing((e) => !e)}
              />
            </View>
          ) : null}
        </Private>
      </EditingContext.Provider>
    </Screen>
    </NumeralFace>
  );
}
