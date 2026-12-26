/**
 * U3.7 (S-083): the first-run sheet. Once the welcome sample is logged and its count line shown, Today offers one card,
 * "About your training", whose Set up opens one sheet that asks what the first real case needs, all optional: the role, the CA year (which sets the residency start for
 * pace and the checklist depth), the main site and the usual attending. Site and attending then fill the first real
 * case (defaultsFrom), so it logs without typing them there. Rules: content/onboarding.ts. It is the "About your
 * training" card in a sheet, so the card does not ask again (trainingAsked), and every check script dismisses it with
 * Skip as before. The sheet holds the resident's own answers, so it is a GuardedModal: hidden under the lock (B-14b).
 * It is drawn as an iOS sheet: a title bar with Skip as its leading text button, and one teal Done pinned below.
 * S-173: while Gas is locked neither the card nor the sheet draws (both carry the stored site and attending).
 * U3.7 second pass: the sheet never opens by itself. A full sheet over Today would cover Today's Crisis chip and the tab
 * bar (S-041, D-74); the card sits in Today's list under the Crisis chip, and the sheet opens only on Set up.
 */
import React, { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from "react-native";
import { ScrollView } from "../../components/ui/ScrollView";
import { Pressable } from "../Pressable";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Card, Choice, Field, Notice, Txt, useGlove, useTheme } from "../../components/ui";
import { largeContent } from "../../components/ui/Txt";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { BAR_TEXT_MAX_SCALE } from "../../components/ui/styles";
import { useReducedMotion } from "../../components/ui/useReducedMotion";
import { metrics, space, textRoles } from "../../constants/theme";
import {
  acgmeCaseStore,
  preferencesStore,
  usePreference,
  useStore,
  useStoreSelect,
} from "../../services/data";
import {
  CA_YEARS,
  caYearStart,
  homeName,
  roleChip,
  showFirstRunSheet,
  withTrainingDepth,
} from "../../content/onboarding";
import { useLocalDay } from "../../services/useServiceDay";
import { GuardedModal, useLock } from "../AppLock";
import { refusedText } from "../case/undoDelete";
import { NO_DATES, ResidencyForm } from "../TrainingSetup";
import { useTypedInView } from "../useFieldInView";

/**
 * Web only: no browser focus ring round the focusable scroll area (the whole sheet) or the title, which takes the
 * sheet's first focus. React Native's types list only solid, dotted and dashed; react-native-web passes "none" through
 * to CSS.
 */
const NO_FOCUS_RING = { outlineStyle: "none" } as unknown as ViewStyle;
/**
 * U3.7 fix pass (colour): web only, the title can take focus from script (tabIndex -1: never a Tab stop), so the
 * sheet opens with focus on its title, not on Skip (the browser drew its own blue square ring round Skip). iOS moves
 * VoiceOver into the sheet itself.
 */
const TITLE_FOCUS = Platform.OS === "web" ? ({ tabIndex: -1 } as object) : {};

export function FirstRunSheet() {
  const theme = useTheme();
  const glove = useGlove();
  const reduced = useReducedMotion();
  const today = useLocalDay();
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  const log = useStore(acgmeCaseStore);
  // S-173: the card and the sheet show the stored main site and usual attending, so neither draws while Gas is locked
  // (on the web there is no lock and locked is always false).
  const { locked } = useLock();
  const p = {
    role: usePreference("role"),
    trainingAsked: usePreference("trainingAsked"),
    homeSite: usePreference("homeSite"),
    homeAttending: usePreference("homeAttending"),
  };
  // Filled from the stored values each time Set up opens the sheet (openSheet), never from the first render.
  const [site, setSite] = useState("");
  const [attending, setAttending] = useState("");
  const [ca, setCa] = useState("");
  const [length, setLength] = useState("3 years");
  const [exact, setExact] = useState(false);
  const dates = useState(NO_DATES);
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState("");
  // S-596: at the accessibility text sizes the reason stands first in the scrolling form, which moves to it; in the
  // pinned footer it covered the whole form and pushed Done off the screen.
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (problem && large) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [problem, large]);
  const title = useRef<React.ComponentRef<typeof Text>>(null);
  // S-611: the field being typed in and Done stand above the keyboard, whose place is told in the window; the sheet starts
  // below the window's top and ends at its foot.
  const typed = useTypedInView(scroll);
  const { height } = useWindowDimensions();
  const [sheetHeight, setSheetHeight] = useState(0);
  useEffect(() => {
    // The modal's focus trap (a child, so its effect runs first) focuses the first control, Skip; move it to the title.
    if (open && Platform.OS === "web")
      (title.current as unknown as { focus?: () => void } | null)?.focus?.();
  }, [open]);
  if (locked || !loaded || !log.loaded || !showFirstRunSheet(p, log.data)) return null;

  // S-596: the sheet covers Today and its notice, so a write the phone refused is said here and the sheet stays.
  const keep = (change: Parameters<typeof preferencesStore.update>[0]) => {
    setProblem("");
    void preferencesStore.update(change).catch((e) => setProblem(refusedText(e)));
  };
  const years = length.startsWith("4") ? (4 as const) : (3 as const);
  const setYear = (label: string, programYears: 3 | 4) => {
    const n = (CA_YEARS.indexOf(label as (typeof CA_YEARS)[number]) + 1) as 1 | 2 | 3;
    if (!n) return;
    // The depth follows the training year, as the residency form's Save does (S-010).
    keep((v) =>
      withTrainingDepth(
        {
          ...v,
          residencyStart: caYearStart(n, programYears, today),
          residencyYears: programYears === 4 ? "4" : "3",
        },
        today,
      ),
    );
  };
  const reason = problem ? <Notice error>{problem}</Notice> : null;
  // Leaving the sheet any way but Done keeps what was chosen and asks nothing again.
  const skip = () => keep((v) => ({ ...v, trainingAsked: true }));
  // Done keeps the site and attending under the log sheet's rules for typed names; one that looks like patient
  // information is refused with the reason, and the sheet stays open.
  const done = () => {
    const kept = { site: homeName(site), attending: homeName(p.role === "student" ? "" : attending) };
    const refused = kept.site.problem ?? kept.attending.problem;
    if (refused) return setProblem(refused);
    keep((v) => ({
      ...v,
      homeSite: kept.site.value,
      homeAttending: kept.attending.value,
      trainingAsked: true,
    }));
  };
  // Closing the sheet by a swipe or the escape gesture keeps what was chosen and the card on Today.
  const close = () => setOpen(false);
  // U3.7 fix pass 3: Set up copies the stored site and attending in as they are now. Today mounts this before the
  // preferences load and its tab stays mounted while Preferences changes them, so a value read on the first render
  // would be empty or old, and Done would write it over the saved one.
  const openSheet = () => {
    setSite(p.homeSite ?? "");
    setAttending(p.homeAttending ?? "");
    setProblem("");
    setOpen(true);
  };
  if (!open)
    return (
      <Card tone="slate">
        <Txt role="cardTitle">
          About your training
        </Txt>
        <Txt muted role="body">
          Optional. Your year, main site and usual attending, so your first
          real case logs without typing them.
        </Txt>
        <Button title="Set up" onPress={openSheet} />
        <Button subtle title="Skip" onPress={skip} />
      </Card>
    );
  return (
    <GuardedModal
      accessibilityLabel="About your training"
      visible
      presentationStyle="pageSheet"
      animationType={reduced ? "none" : "slide"}
      onRequestClose={close}
    >
      <SafeAreaView
        style={{ flex: 1, backgroundColor: theme.bg }}
        accessibilityViewIsModal
        onAccessibilityEscape={close}
        onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={sheetHeight ? Math.max(0, height - sheetHeight) : 0}
          style={{
            flex: 1,
            width: "100%",
            maxWidth: metrics.contentWidth,
            alignSelf: "center",
          }}
        >
          {/* The sheet's title bar, as iOS draws one: Skip is its leading text button, the title is centred, and the
              trailing slot keeps the title centred. Bar text is capped so the bar holds at the largest text size. */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              minHeight: glove ? metrics.gloveTarget : 52,
              paddingHorizontal: space.sm,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: theme.line,
              backgroundColor: theme.surface,
            }}
          >
            <View style={{ flex: 1, alignItems: "flex-start" }}>
              <Pressable
                accessibilityRole="button"
                onPress={skip}
                // C1.3: the bar's capped words are shown large on a long press with Larger Text on.
                {...largeContent("Skip")}
                style={({ pressed }) => ({
                  minHeight: glove ? metrics.gloveTarget : 44,
                  minWidth: 44,
                  justifyContent: "center",
                  paddingHorizontal: space.sm,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text
                  maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
                  style={{ ...textRoles.body, color: theme.accent }}
                >
                  Skip
                </Text>
              </Pressable>
            </View>
            <Text
              ref={title}
              {...TITLE_FOCUS}
              accessibilityRole="header"
              maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
              {...largeContent("About your training")}
              numberOfLines={1}
              style={[
                { ...textRoles.cardTitle, color: theme.text, flexShrink: 1, textAlign: "center" },
                Platform.OS === "web" ? NO_FOCUS_RING : undefined,
              ]}
            >
              About your training
            </Text>
            <View style={{ flex: 1 }} />
          </View>
          <ScrollView
            ref={scroll}
            {...typed}
            tabIndex={Platform.OS === "web" ? 0 : undefined}
            // Web only: the scroll area takes focus so the keyboard can scroll it; the browser's focus ring would draw
            // round the whole sheet. Chips, fields and buttons keep their own focus rings.
            style={Platform.OS === "web" ? NO_FOCUS_RING : undefined}
            contentContainerStyle={{ padding: space.xl, gap: space.lg }}
            keyboardShouldPersistTaps="handled"
          >
            {large ? reason : null}
            {/* U3.7 fix pass 2 (density): one line of intro and the three roles on one row, so the Year chips sit
                fully above the Done bar at 375×667 and the default text size. Where to change it later is the last
                line of the sheet. */}
            <Txt muted role="body">
              Optional. Fills your first case for you.
            </Txt>
            <Choice
              label="I am"
              options={["resident", "attending", "student"]}
              value={p.role}
              onChange={(role) =>
                keep((v) =>
                  withTrainingDepth({ ...v, role: role as typeof v.role }, today),
                )
              }
              display={roleChip}
            />
            {/* The two answers the first real case needs come first, above the fold at 375×667. */}
            <Field
              label="Main site (optional)"
              value={site}
              onChange={(v) => {
                setSite(v);
                setProblem("");
              }}
              placeholder="As on your ACGME list"
            />
            {p.role === "student" ? null : (
              <Field
                label="Usual attending (optional)"
                value={attending}
                onChange={(v) => {
                  setAttending(v);
                  setProblem("");
                }}
                placeholder="As on your ACGME list"
              />
            )}
            {p.role === "resident" ? (
              <>
                <Choice
                  label="Year"
                  options={CA_YEARS}
                  value={ca}
                  onChange={(v) => {
                    setCa(v);
                    setYear(v, years);
                  }}
                />
                <Choice
                  label="Program length"
                  options={["3 years", "4 years"]}
                  value={length}
                  onChange={(v) => {
                    setLength(v);
                    if (ca) setYear(ca, v.startsWith("4") ? 4 : 3);
                  }}
                />
                {exact ? (
                  <ResidencyForm onSaved={() => setExact(false)} draft={dates} />
                ) : (
                  <Button
                    subtle
                    title="Enter the exact start date"
                    hint="For a residency that did not start on 1 July."
                    onPress={() => {
                      // It starts empty, with the length chosen above.
                      dates[1]({ ...NO_DATES, length });
                      setExact(true);
                    }}
                  />
                )}
              </>
            ) : null}
            {p.role === "student" ? (
              <Txt muted role="body">
                The Log tab keeps a personal log of the cases you take part in,
                without ACGME filing or minimums.
              </Txt>
            ) : null}
            <Txt muted role="secondary">
              Later: site and attending in Preferences, year on the Log tab.
            </Txt>
          </ScrollView>
          <View
            style={{
              padding: space.lg,
              gap: space.sm,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: theme.line,
              backgroundColor: theme.surface,
            }}
          >
            {large ? null : reason}
            <Button title="Done" onPress={done} />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GuardedModal>
  );
}
