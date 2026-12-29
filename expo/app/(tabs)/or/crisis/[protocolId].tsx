import { Badge, SymbolGlyph } from "../../../../components/ui/clinical";
import React, { useEffect, useRef, useState, type ComponentRef, type PropsWithChildren, type Ref } from "react";
import { AccessibilityInfo, AppState, Platform, StyleSheet, Text, type TextProps, View, useWindowDimensions } from "react-native";
import { Redirect, useLocalSearchParams } from "expo-router";
import * as Clipboard from "expo-clipboard";
import {
  Screen,
  Txt,
  Heading,
  Card,
  Notice,
  Button,
  Check,
  Field,
  Choice,
  CitationPanel,
  AsyncButton,
  ScreenFooter,
  StaticScope,
  usePageWidth,
  useRoleProps,
  useRoleStyle,
  useTheme,
} from "../../../../components/ui";
import { CrisisLook } from "../../../../components/ui/Card";
import { CloseMessage } from "../../../../components/ui/Toast";
import { capAt } from "../../../../components/ui/Txt";
import { titleFitCap } from "../../../../content/toolLive";
import { AX1, rowFill, textRoles, typeScale } from "../../../../constants/theme";
import { Highlighted } from "../../../../features/CaseChecklist";
import { DoseJump } from "../../../../features/DoseJump";
import { EarlierEvent } from "../../../../features/EarlierEvent";
import { Refused, Revealed } from "../../../../features/Refused";
import { StepsNotSaved } from "../../../../features/StepsNotSaved";
import { StoreUnread } from "../../../../features/StoreHealth";
import { useSeenAt } from "../../../../features/useSeenAt";
import { crises } from "../../../../content/crises";
import { crisisEntries } from "../../../../content/catalog";
import { isV1OnlyCrisis, v1CrisisHref } from "../../../../content/crisisList";
import {
  crisisStore,
  preferencesStore,
  useStore,
  type CrisisSession,
} from "../../../../services/data";
import { dantroleneBolus, numberInput } from "../../../../utils/calculations";
import {
  clockTitle,
  crisisSummary,
  doseStepTitle,
  dropStrayTick,
  elapsedLabel,
  FIRST_DOSE,
  isEarlierEvent,
  overEarlier,
  resumeEvent,
  startedTitle,
  tickKey,
  ticksOf,
  tickStep,
  type StrayTick,
} from "../../../../utils/crisisSteps";
/**
 * Old and v1.0.0 ids open the 2.0 page they match. U4.5 (S-089): with mtp and cardiac-arrest-or here, and the six
 * v1.0.0-only ids sent to their own v1.0.0 screen below, all 13 v1.0.0 protocol ids resolve under /or/crisis.
 */
const aliases: Record<string, string> = {
  "1": "mh",
  "malignant-hyperthermia": "mh",
  "2": "last",
  "3": "anaphylaxis",
  "4": "failed-airway",
  "difficult-airway": "failed-airway",
  "5": "hemorrhage",
  "massive-transfusion": "hemorrhage",
  "6": "hypoxia",
  mtp: "hemorrhage",
  "cardiac-arrest-or": "arrest",
};
/**
 * U4.5 fix (footer at large text): the pinned timer footer caps its own text, so at the largest text sizes it stays
 * near a quarter of an SE screen and the checklist keeps the rest (uncapped at 3.571 it took 300 of 667 px). The time
 * and its label are capped at 2.5, the caveat at 2 (one line on an SE); Copy summary keeps the bar's cap (capText).
 * The cap sits on an enclosing Text: a nested Text that sets none inherits it (React Native TextAttributes::apply),
 * and the secondary and numeralLarge roles set none (constants/theme.ts roleCaps). On the web the same cap is written
 * as data-fscap for the text-size emulation, as Txt.tsx roleProps does.
 */
const FOOTER_TIME_MAX_SCALE = 2.5;
const FOOTER_CAVEAT_MAX_SCALE = 2;
const FOOTER_REFUSED_MAX_SCALE = 1.4;
const NOT_COPIED = "This device did not copy the summary.";
function footerCap(scale: number): TextProps {
  if (Platform.OS !== "web") return { maxFontSizeMultiplier: scale };
  // dataSet is a react-native-web prop that the React Native types do not list.
  return { maxFontSizeMultiplier: scale, dataSet: { fscap: String(scale) } } as TextProps;
}
/**
 * U4.5 fix (typography, rules 2 and 3): a dantrolene result as a plain numeral row inside step 3, not a card in the
 * step's card: the label, then the number in the tabular numeral role and its unit in the regular weight, muted.
 */
function NumeralRow({ label, value, unit }: { label: string; value: number; unit: string }) {
  const t = useTheme();
  const numeral = useRoleStyle("numeralLarge");
  const numeralProps = useRoleProps("numeralLarge");
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Txt muted>{label}</Txt>
      </View>
      <Text selectable {...numeralProps} style={{ ...numeral, color: t.text }}>
        {value}
        <Text style={{ ...textRoles.body, fontWeight: "400", color: t.muted }}> {unit}</Text>
      </Text>
    </View>
  );
}
/** S-729: from AX1 a caution reaches into the page's margins, so its words have the page's whole column. */
function Wide({ children }: PropsWithChildren) {
  return useWindowDimensions().fontScale >= AX1 ? <View style={{ marginHorizontal: -12 }}>{children}</View> : children;
}
type StepProps = PropsWithChildren<{ title: string; subtitle?: string; heading?: Ref<ComponentRef<typeof Text>> }>;
/**
 * U4.5 fix (rule 2): one protocol step as one surface: the crisis shield and the bold numbered title sit on the step's
 * own ground (no tinted header band over a white body), a hairline under them, then the step. The title is the step's
 * heading for VoiceOver; the shield is hidden from it. A ticked step says so under its title (`subtitle`).
 */
function Step({ title, subtitle, heading, children }: StepProps) {
  const t = useTheme();
  const titleStyle = useRoleStyle("cardTitle");
  // S-424: from AX1 the shield stands above the title, and the words take the page's whole column. A title with a word
  // still too long for that is drawn a little smaller.
  const stacked = useWindowDimensions().fontScale >= AX1;
  const column = usePageWidth() - 40;
  const cap = stacked ? capAt(titleFitCap(title, column, textRoles.cardTitle.fontSize)) : null;
  const titleProps = { ...useRoleProps("cardTitle"), ref: heading, ...cap };
  return (
    <View style={{ borderRadius: 22, backgroundColor: t.surface, padding: 16, ...(stacked ? { paddingHorizontal: 8, marginHorizontal: -10 } : null), gap: 12 }}>
      <View style={stacked ? { gap: 8 } : { flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SymbolGlyph icon="crisis" tone="rose" />
        </View>
        <View style={{ ...(stacked ? null : rowFill), gap: 4 }}>
          <Text accessibilityRole="header" {...titleProps} style={{ ...titleStyle, fontWeight: "700", color: t.text }}>
            {title}
          </Text>
          {subtitle && (
            <Txt size={13} muted>
              {subtitle}
            </Txt>
          )}
        </View>
      </View>
      <View accessible={false} style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} />
      {children}
    </View>
  );
}
/**
 * U4.5 fix (VoiceOver): a heading in the running-text size, bold, with the header role on the Text itself (iOS skips a
 * header role on a View that is not accessible, so a View wrapper lost it).
 */
function SubHeading({ children }: { children: string }) {
  const t = useTheme();
  const body = useRoleStyle("body");
  const bodyProps = useRoleProps("body");
  return (
    <Text accessibilityRole="header" {...bodyProps} style={{ ...body, fontWeight: "700", color: t.text }}>
      {children}
    </Text>
  );
}
export default function Protocol() {
  // C2.3: the notices of a crisis page keep their look until the crisis screens' unit (C9).
  // C3.1 (design rule 12): nothing on a crisis page moves, whatever engine the root installed.
  return (
    <StaticScope>
      <CrisisLook.Provider value>
        <ProtocolPage />
      </CrisisLook.Provider>
    </StaticScope>
  );
}
function ProtocolPage() {
  const { protocolId } = useLocalSearchParams<{ protocolId: string }>();
  const id = aliases[protocolId] ?? protocolId;
  const guide = crises.find((c) => c.id === id),
    entry = crisisEntries.find((c) => c.id === id);
  const { data, loaded } = useStore(crisisStore),
    { data: p, loaded: prefsLoaded } = useStore(preferencesStore);
  const [now, setNow] = useState(() => Date.now()),
    [reset, setReset] = useState(false),
    [starting, setStarting] = useState(false),
    [ending, setEnding] = useState(false),
    // S-463: why each step's last tick was refused, by step, said under it until that step is saved: one that went when
    // another step was tapped moved the page under the finger. "" is Copy summary's, said above it in the footer (S-730).
    [failure, setFailure] = useState<Readonly<Record<string, string>>>({}),
    [weight, setWeight] = useState(""),
    [form, setForm] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [bolus, setBolus] = useState({ dose: null as ReturnType<typeof dantroleneBolus> | null, refused: "", tries: 0 }),
    [copied, setCopied] = useState(false);
  // S-316: the helper's result, or why Calculate refused; setting or clearing one clears the other. `tries` counts them,
  // so the same reason twice shows (and scrolls into view) twice.
  const { dose, refused } = bolus;
  const setDose = (next: typeof dose, why = "") => setBolus((b) => ({ dose: next, refused: why, tries: b.tries + 1 }));
  // U4.5 (S-089): the clock time each step was ticked, kept in this page's memory only (the saved session gains no
  // field); after a reload a ticked step shows without a time in the copied summary. U4.5 fix (states): state, not a
  // ref, so a tick shows its time on the step at once.
  const [tickedAt, setTickedAt] = useState<ReadonlyMap<string, number>>(() => new Map());
  // S-214: the step whose tick started this protocol's event, and its tick time, while nothing else has happened since
  // (page memory only, never stored). Unticking it within STRAY_TICK_WINDOW_MS takes the event away again
  // (dropStrayTick), so a stray tick leaves no Active events panel on the OR tab. Any other tick, Calculate, a confirm
  // or an end sets it back to null, it starts null after a reload, and an untick after the window keeps the event, so a
  // real event (a start time and a tick time) is never cleared by an untick. S-229: a ref, read and written inside the
  // store's update, so a second tap before the first save finishes sees it.
  const strayTick = useRef<StrayTick>(null);
  // S-237: the earlier event a tick has just replaced, so taking that tick back brings it back (page memory only).
  const replaced = useRef<CrisisSession | undefined>(undefined);
  const t = useTheme();
  const large = useWindowDimensions().fontScale >= AX1;
  // S-237: an event left for hours is not shown as this patient's: no ticks and no timer until Resume, and the weight,
  // the dose and an open question go with it.
  const saved = data.find((s) => s.protocol === id);
  const seenAt = useSeenAt(saved, () => {
    setWeight("");
    setForm("");
    setConfirmed(false);
    setDose(null);
    setFailure({});
    setStarting(false);
    setEnding(false);
    setReset(false);
  });
  const earlier = saved && isEarlierEvent(saved, seenAt) ? saved : undefined;
  const session = earlier ? undefined : saved;
  const tickTimes = ticksOf(session, tickedAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000),
      sub = AppState.addEventListener("change", () => setNow(Date.now()));
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  useEffect(() => {
    if (!copied) return;
    const done = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(done);
  }, [copied]);
  // S-352: the first step with a drug dose, its heading and its detail, for the button at the top of the page.
  const firstDose = FIRST_DOSE[id];
  const doseStep = useRef<ComponentRef<typeof View>>(null);
  const doseHeading = useRef<ComponentRef<typeof Text>>(null);
  const doseDetail = useRef<ComponentRef<typeof View>>(null);
  // U4.5 (S-089): a v1.0.0 protocol with no 2.0 page opens its own v1.0.0 screen, unchanged (D-12).
  if ((!guide || !entry) && protocolId && isV1OnlyCrisis(protocolId))
    return <Redirect href={v1CrisisHref(protocolId)} />;
  if (!guide || !entry)
    return (
      <Screen title="Protocol unavailable" back>
        <Txt>Return to the crisis library.</Txt>
      </Screen>
    );
  const elapsed = session
    ? Math.max(0, Math.floor((now - session.startedAt) / 1000))
    : 0;
  // U4.5 (S-089): a step ticks without Start; the first tick starts the event and its clock (tickStep).
  const toggle = (step: string) => {
    if (!loaded)
      return setFailure((f) => ({ ...f, [step]: "Storage still loading. Try again in a moment." }));
    const tick = { at: null as number | null, event: 0, dropped: false };
    void crisisStore
      .update(overEarlier(id, earlier, replaced, (v) => {
        const at = Date.now();
        tick.at = v.some((s) => s.protocol === id && s.checked.includes(step))
          ? null
          : at;
        const next = dropStrayTick(tickStep(v, id, step, at), id, step, strayTick.current, at);
        tick.dropped = !next.some((s) => s.protocol === id);
        tick.event = [...next, ...v].find((s) => s.protocol === id)!.startedAt;
        if (!v.some((s) => s.protocol === id)) strayTick.current = { step, at };
        // A dropped event keeps it, so an untick whose save failed can be tried again; the next tick writes over it.
        else if (!tick.dropped) strayTick.current = null;
        return next;
      }))
      .then(() => {
        setFailure((f) => ({ ...f, [step]: "" }));
        // S-229: the event is gone, so a question about it must not wait for the next one.
        if (tick.dropped) {
          setEnding(false);
          setReset(false);
        }
        setTickedAt((m) => {
          const next = new Map(m);
          if (tick.at === null) next.delete(tickKey(tick.event, step));
          else next.set(tickKey(tick.event, step), tick.at);
          return next;
        });
      })
      .catch((e) => setFailure((f) => ({ ...f, [step]: e.message })));
  };
  // U4.5 (S-089): copies the ticked step titles with their clock times; reads memory and the session, writes nothing.
  const copySummary = () => {
    if (!session) return;
    const refused = () => {
      setCopied(false);
      setFailure((f) => ({ ...f, "": NOT_COPIED }));
      if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(NOT_COPIED);
    };
    Clipboard.setStringAsync(
      crisisSummary(
        { title: entry.title, actions: guide.actions },
        session,
        tickTimes,
      ),
    ).then((done) => {
      // A browser that refuses answers false instead of failing.
      if (!done) return refused();
      setCopied(true);
      setFailure((f) => ({ ...f, "": "" }));
    }, refused);
  };
  const stepDone = (step: string) => {
    if (!session?.checked.includes(step)) return undefined;
    const at = tickTimes.get(step);
    return at === undefined ? "Ticked" : `Ticked ${clockTitle(at)}`;
  };
  const dantroleneHelper = (
    <>
      {/* U4.5 fix (hierarchy): inside step 3 the helper's title is a heading in the running-text size, bold: as large as
          its own field labels and below the step's title (cardTitle), set off from the step's tick by a hairline. */}
      <View accessible={false} style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} />
      <SubHeading>Dantrolene initial bolus arithmetic</SubHeading>
      <Field
        label="Confirmed patient weight"
        unit="kg"
        keyboard="decimal-pad"
        value={weight}
        onChange={(v) => {
          setWeight(v);
          setDose(null);
          setConfirmed(false);
        }}
      />
      <Choice
        label="Exact vial formulation"
        value={form}
        onChange={(v) => {
          setForm(v);
          setDose(null);
          setConfirmed(false);
        }}
        options={["Dantrium / Revonto 20 mg", "Ryanodex 250 mg"]}
      />
      <Check
        label="I confirmed measured weight and the available formulation."
        flat
        checked={confirmed}
        onPress={() => {
          setConfirmed(!confirmed);
          setDose(null);
        }}
      />
      <Button
        title="Calculate 2.5 mg/kg initial bolus"
        onPress={() => {
          // S-214: a dose worked out is event data, so the tick that started the event is no longer a stray one.
          strayTick.current = null;
          try {
            if (!confirmed || !form)
              throw Error("Confirm weight and formulation first.");
            setDose(
              dantroleneBolus(
                numberInput(weight, "Weight", 1, 300),
                form.includes("250") ? "250mg" : "20mg",
              ),
            );
          } catch (e) {
            const why = (e as Error).message;
            setDose(null, why);
            if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(why);
          }
        }}
      />
      {/* S-316: beside the button it answers; at the top of the page it was about 1,300 px above it. */}
      {refused ? <Refused key={bolus.tries} reason={refused} /> : null}
      {/* S-413: the dose too, or it was drawn under the timer bar and Calculate looked dead. */}
      <Revealed
        key={`dose-${bolus.tries}`}
        say={dose ? `Initial bolus amount ${dose.doseMg} mg. Vials required to supply this amount: ${dose.vials}.` : undefined}
      >
        {dose && (
          <>
            <View accessible={false} style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} />
            <NumeralRow label="Initial bolus amount" value={dose.doseMg} unit="mg" />
            <View accessible={false} style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line }} />
            <NumeralRow label="Vials required to supply this amount" value={dose.vials} unit="vial(s)" />
            <Txt>
              {`Reconstitute each vial with ${dose.diluentPerVialMl} mL sterile water according to the exact product instructions. A vial count is not the dose to administer.`}
            </Txt>
          </>
        )}
      </Revealed>
    </>
  );
  return (
    <Screen title={entry.title} back crisis={false}>
      <Badge label="CRISIS REFERENCE · CALL FOR HELP" tone="rose" />
      {firstDose && (
        <DoseJump
          key={id}
          title={doseStepTitle(firstDose)}
          step={doseStep}
          heading={doseHeading}
          dose={doseDetail}
          ready={loaded && prefsLoaded}
          event={!!saved}
        />
      )}
      <Wide>
        <Notice caution>{guide.scope}</Notice>
      </Wide>
      {p.emergencyContact && (
        <Txt bold>Local contact: {p.emergencyContact}</Txt>
      )}
      <StoreUnread store={crisisStore} />
      <Heading>Actions</Heading>
      {guide.actions.map((a, i) => (
        <View key={a.id} ref={a.id === firstDose?.step ? doseStep : undefined}>
          <Step
            heading={a.id === firstDose?.step ? doseHeading : undefined}
            title={`${i + 1}. ${a.title}`}
            // U4.5 fix (states): a ticked step says so under its title, with the time it was ticked when this page kept it.
            subtitle={stepDone(a.id)}
          >
            <View ref={a.id === firstDose?.step ? doseDetail : undefined}>
              <Highlighted text={a.detail} tone="slate" size={17} numeral />
            </View>
            {/* U4.5 fix (Y-05a): a flat tick, so the step stays the one surface (no card inside a card). */}
            <Check
              label="Action acknowledged (clinical reassessment still required)"
              flat
              // S-273: named by its step, so ticks read one by one can be told apart; the visible words stay in the name.
              spoken={`${i + 1}. ${a.title}: Action acknowledged (clinical reassessment still required)`}
              checked={!!session?.checked.includes(a.id)}
              onPress={() => toggle(a.id)}
            />
            {/* S-463: under the tick it answers, so neither that step nor one above it moves. */}
            {failure[a.id] && <Notice error>{failure[a.id]}</Notice>}
            {/* U4.5 (S-089): the dantrolene helper sits under its own step, all three gates kept. */}
            {id === "mh" && a.id === "3" && dantroleneHelper}
          </Step>
        </View>
      ))}
      {guide.cautions.map((c) => (
        <Wide key={c}>
          <Notice caution>{c}</Notice>
        </Wide>
      ))}
      <Card>
        {session ? (
          <>
            {/* U4.5 fix (copy, rule 8): "Started Mon 21 Dec, 8:15 AM", as the copied summary writes it. */}
            <Txt bold>Started {startedTitle(session.startedAt)}</Txt>
            <Txt muted>
              Elapsed wall-clock time, not a dosing alarm. Verify the event
              start when returning to the app. Device clock changes can affect
              this timer.
            </Txt>
            <Button
              title="End this event"
              subtle
              onPress={() => setEnding(true)}
            />
            {ending && (
              <>
                <Notice caution>
                  End this event and clear its active progress? The previous
                  saved state remains in local recovery data.
                </Notice>
                <AsyncButton
                  title="Confirm end event"
                  action={async () => {
                    await crisisStore.update((v) =>
                      v.filter((s) => s.protocol !== id),
                    );
                    setTickedAt(new Map());
                    strayTick.current = null;
                    setEnding(false);
                    setReset(false);
                    setWeight("");
                    setForm("");
                    setConfirmed(false);
                    setDose(null);
                    setFailure({});
                  }}
                />
                <Button
                  title="Continue event"
                  subtle
                  onPress={() => setEnding(false)}
                />
              </>
            )}
            <Button
              title="Reset / start a different event"
              subtle
              onPress={() => setReset(true)}
            />
          </>
        ) : (
          <>
            <Txt>
              Read actions immediately. Ticking an action or starting an event
              saves checkmarks and starts elapsed time.
            </Txt>
            {!starting ? (
              // U4.5 fix (hierarchy): subtle, so Calculate is the page's one filled primary; a tick starts the event too.
              <Button
                title="Start new event"
                subtle
                onPress={() => setStarting(true)}
              />
            ) : (
              <>
                <Txt>Start a new saved event and elapsed timer?</Txt>
                <AsyncButton
                  title="Confirm start event"
                  action={async () => {
                    if (!loaded)
                      throw Error(
                        "Storage still loading. Actions remain available above.",
                      );
                    await crisisStore.update((v) => [
                      ...v.filter((s) => s.protocol !== id),
                      { protocol: id, startedAt: Date.now(), checked: [] },
                    ]);
                    setTickedAt(new Map());
                    strayTick.current = null;
                    setWeight("");
                    setForm("");
                    setConfirmed(false);
                    setDose(null);
                    setFailure({});
                    setStarting(false);
                  }}
                />
                <Button
                  title="Read without starting"
                  subtle
                  onPress={() => setStarting(false)}
                />
              </>
            )}
          </>
        )}
        {reset && (
          <>
            <Notice caution>
              Clear saved progress and restart elapsed time for this protocol?
            </Notice>
            <AsyncButton
              title="Confirm new event"
              action={async () => {
                await crisisStore.update((v) => [
                  ...v.filter((s) => s.protocol !== id),
                  { protocol: id, startedAt: Date.now(), checked: [] },
                ]);
                setTickedAt(new Map());
                strayTick.current = null;
                setEnding(false);
                setReset(false);
                setWeight("");
                setForm("");
                setConfirmed(false);
                setDose(null);
                setFailure({});
              }}
            />
            <Button title="Keep event" subtle onPress={() => setReset(false)} />
          </>
        )}
      </Card>
      {session && (
        // U4.5 (S-089): pinned below the page, so the elapsed time stays in view while the steps scroll.
        <ScreenFooter>
          <StepsNotSaved style={{ marginBottom: 8 }} />
          {/* S-730: the footer grows upward, so Copy summary stays under the finger; its words are capped as the caveat's.
              From AX1 the sentence would cover the steps: two words, and a cross that gives the steps their room back. */}
          {failure[""] ? (
            <View style={{ marginBottom: 8, flexDirection: "row", alignItems: "center", gap: 4 }}>
              <View style={{ flexGrow: 1, flexShrink: 1 }}>
                <Notice error>
                  <Text
                    {...footerCap(large ? FOOTER_REFUSED_MAX_SCALE : FOOTER_CAVEAT_MAX_SCALE)}
                    style={{ ...textRoles.secondary, color: t.text }}
                  >
                    {large ? "Not copied." : failure[""]}
                  </Text>
                </Notice>
              </View>
              {large ? <CloseMessage onPress={() => setFailure((f) => ({ ...f, "": "" }))} /> : null}
            </View>
          ) : null}
          {/* U4.5 fix (large text): the bar wraps. The timer column takes its own width (flexBasis auto), so when the
              time, its caveat and Copy summary no longer fit one row (from the larger text sizes on an SE) Copy summary
              moves under the timer instead of squeezing it; its label is capped at the bar's scale (capText), with the
              large content viewer on iOS. */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
            {/* U4.5 fix (rule 3): a muted label, the time alone in the tabular numeral role, and the timer's caveat in
                view while the full sentence above is scrolled away. U4.5 fix (density): the caveat at the caption size
                (12 pt), one line beside Copy summary on an SE at the default size, so the bar is one row there.
                U4.5 fix (VoiceOver): one accessible element, so iOS reads the timer: its label is the elapsed time and
                the caveat (a role or hint on a View that is not accessible is never read). */}
            <View
              style={{ flexGrow: 1, flexShrink: 1 }}
              accessible
              accessibilityRole="timer"
              accessibilityLabel={elapsedLabel(elapsed)}
            >
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 }}>
                {/* U4.5 fix (footer at large text): label and time in one capped Text (footerCap), set on the time's
                    line, so they share a baseline; the space between them is the gap. */}
                <Text
                  {...footerCap(FOOTER_TIME_MAX_SCALE)}
                  style={{ fontSize: textRoles.numeralLarge.fontSize, lineHeight: textRoles.numeralLarge.lineHeight }}
                >
                  {/* S-235: iOS sets the whole line's height from its first span, so "Elapsed" carries the time's
                      line height; with its own, the digits were cut off at the top. */}
                  <Text
                    style={{
                      color: t.muted,
                      fontSize: textRoles.secondary.fontSize,
                      lineHeight: textRoles.numeralLarge.lineHeight,
                    }}
                  >
                    Elapsed
                  </Text> <Txt role="numeralLarge">
                    {Math.floor(elapsed / 60)}:
                    {String(elapsed % 60).padStart(2, "0")}
                  </Txt>
                </Text>
              </View>
              <Text {...footerCap(FOOTER_CAVEAT_MAX_SCALE)} style={{ fontSize: typeScale.caption.size, lineHeight: typeScale.caption.line }}>
                <Txt size={12} muted>
                  Wall clock, not a dosing alarm
                </Txt>
              </Text>
            </View>
            <Button
              title={copied ? "Summary copied" : "Copy summary"}
              subtle
              capText
              onPress={copySummary}
            />
          </View>
        </ScreenFooter>
      )}
      {earlier && (
        <EarlierEvent
          footer
          event={earlier}
          onResume={() => {
            strayTick.current = null;
            setStarting(false);
            return crisisStore.update((v) => resumeEvent(v, earlier, Date.now()));
          }}
        />
      )}
      {/* U4.5 fix (native feel): Sources as a grouped disclosure row (one surface, a trailing chevron), not a +/− fold. */}
      <CitationPanel ids={entry.sources} row />
    </Screen>
  );
}
