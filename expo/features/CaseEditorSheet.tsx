import React, {
  type ComponentRef,
  createContext,
  type PropsWithChildren,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  Keyboard,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { ScrollView } from "../components/ui/ScrollView";
import { PressableScale } from "../components/ui/PressableScale";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { type Href, useRouter } from "expo-router";
import { Button, RevealContext, Row, Txt, useGlove, useTheme } from "../components/ui";
import { FilledButtons } from "../components/ui/theme";
import { BAR_CAP_MARK, capAt, largeContent } from "../components/ui/Txt";
import { ScrolledBy } from "../components/ui/Motion";
import { Leaving } from "../components/ui/Pressable";
import { useFirstInApp } from "../components/ui/StackPlace";
import { StaticScope } from "../components/ui/StaticScope";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { FOOTER_TEXT_MAX_SCALE, FooterTextScale } from "../components/ui/Button";
import { BAR_TEXT_MAX_SCALE } from "../components/ui/styles";
import { AX1, leading, metrics, radius, space, typeScale } from "../constants/theme";
import {
  blockSheetDismiss,
  editorLayout,
  mayPin,
  savingAnnouncement,
  titleLines,
} from "../content/editorLayout";
import { registerSheetLeave } from "../content/sheetOpener";
import { GuardedModal, GuardedSheet } from "./AppLock";
import { CrisisHold } from "./CrisisHold";
import { NumberFields } from "./NumberFields";
import { textWidth } from "../utils/factLines";
import { spot } from "../utils/tapGuard";
import { scrolled, useShowIn, useTypedInView } from "./useFieldInView";
import { useKeyboardReveal } from "./useKeyboardReveal";
import { useSettled } from "./useSettled";
import { useSheetGesture } from "./useSheetGesture";
import { useSheetGuard } from "./useSheetGuard";
import { usePulledSheet } from "./usePulledSheet";
import { sheetIsPage } from "./useSheetRoute";
import { useStillThere } from "./useStillThere";
import { useJustLeft } from "./useJustLeft";
import { useTypedOnScreen } from "./useTypedOnScreen";
import { moveReader } from "./moveReader";
import { MoreBelow, Rising, SamePlace, SheetEdge, SheetFooter, SheetGrabber, SheetShown } from "./SheetFooter";
import { useMoreBelow } from "./useMoreBelow";

/**
 * U2.2 fix (Y-11b): how a page inside the editor opens another page. A page pushed from a presented native sheet opens
 * under it (react-native-screens 4.31, RNSScreenStack updateContainer), so on the native sheet the editor lets its
 * route go and dismisses to the page instead; elsewhere (the drawn sheet, any other screen) it is a plain push.
 */
const SheetExitContext = createContext<((href: Href) => void) | null>(null);

export function useSheetExit(): (href: Href) => void {
  const exit = useContext(SheetExitContext);
  const router = useRouter();
  return exit ?? ((href: Href) => router.push(href));
}

/** A subtle link button that opens a page through useSheetExit (inside the native sheet: on the way out of it). */
export function SheetLink({ href, title }: { href: Href; title: string }) {
  const exit = useSheetExit();
  return <Button title={title} subtle onPress={() => exit(href)} />;
}

/** U2.2b: a list row (title and chevron) that opens a page through useSheetExit, for a RowGroup inside the editor. */
export function SheetRow({ href, title }: { href: Href; title: string }) {
  const exit = useSheetExit();
  return <Row title={title} onPress={() => exit(href)} />;
}

/** The few DOM members the web's first focus needs (react-native-web hands host refs over as DOM elements). */
type WebNode = {
  focus?: (options?: { preventScroll?: boolean }) => void;
  contains?: (node: unknown) => boolean;
  isConnected?: boolean;
};
const webPage = () =>
  Platform.OS === "web"
    ? (globalThis as { document?: { activeElement?: WebNode; body?: unknown } }).document
    : undefined;

/**
 * U3.3 third fix pass (native feel), the drawn sheet on the web only. As the sheet opens, react-native-web's modal focus
 * trap moves focus to the sheet's first control, Cancel, and a browser draws its focus ring there when the page has had
 * no pointer input yet (a sheet opened from a link), so Cancel opened boxed. This runs first (it is
 * inside the trap, whose own effect runs after its children's): unless a field already took focus (autoFocus), the
 * sheet's title takes it, as a dialog's heading (its box has tabindex -1: reachable by script, not a Tab stop; it is no
 * control and its style draws no ring). The trap then sees focus inside and leaves it; Tab goes on to the fields and
 * Shift-Tab to the bar, where a keyboard user still sees each control's ring. iOS and Android run nothing here; the
 * native sheet is unchanged.
 * S-280: the trap then took the title for what was focused before the sheet, so closing it left focus on nothing. The
 * control that opened the sheet, read before the sheet is drawn, gets it back.
 */
function SheetFirstFocus({
  title,
  sheet,
}: {
  title: React.RefObject<ComponentRef<typeof View> | null>;
  sheet: React.RefObject<ComponentRef<typeof View> | null>;
}) {
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const doc = (globalThis as { document?: { activeElement?: unknown } }).document;
    const heading = title.current as unknown as WebNode | null;
    const box = sheet.current as unknown as WebNode | null;
    const active = doc?.activeElement;
    if (!heading?.focus || (active && box?.contains?.(active))) return;
    heading.focus({ preventScroll: true });
  }, [title, sheet]);
  const [opener] = useState(() => webPage()?.activeElement);
  useEffect(
    () => () => {
      const page = webPage();
      const left = !page?.activeElement || page.activeElement === page.body;
      if (left && opener?.isConnected) opener.focus?.({ preventScroll: true });
    },
    [opener],
  );
  return null;
}

/** B-15b. Never dismiss a draft on a backdrop tap. Keep the actual draft with its owner across lock and return.
 * U2.2 (Y-11b): with `nativeSheet` the route itself is an iOS form sheet (app/_layout.tsx), so this draws the page
 * only: no backdrop or banner. A swipe down while `guard` holds is blocked and asks first (`onBlocked`).
 * T-C3.6a: one bar, one footer and one discard question for both. The bar is one row and never scrolls: Close or Cancel, the
 * title, Crisis; while it asks, Keep editing, Discard, Crisis, with the question under it and the form and footer put away.
 * S-951: the drawn sheet of an iPhone is a page sheet of iOS's own over the page (`pulls`), so a finger pulls it down from its bar
 * or from its top; it closes as Close does. While `dirty` holds iOS gives the sheet back and the question is asked; a save in
 * progress keeps it. It is no route: Crisis is pushed, and the page under it stays, as before. */
export function CaseEditorSheet({
  title,
  children,
  actions,
  toast,
  banner,
  onCancel,
  onEscape,
  dirty,
  busy = false,
  closeLabel = "Cancel",
  nativeSheet = false,
  guard = dirty,
  onBlocked,
  onLeave,
  staysFor,
  onShown,
  atOnce = false,
  seenTo,
  below,
  shows,
  losing = "Only the edits in this window will be lost. Saved cases stay unchanged.",
  typed: holdsText = dirty || guard,
}: PropsWithChildren<{
  title: string;
  actions?: React.ReactNode;
  /** S-244: a Toast kept in view, above `actions` or, where those scroll, pinned by itself. */
  toast?: React.ReactNode;
  banner?: React.ReactNode;
  onCancel: () => void;
  /** T-C3.6c: VoiceOver's escape gesture, Android's Back and a browser's Escape, where these are not the leading button's: on the
   * first run that is Skip, which answers for good, and they only put the sheet away, as a pull down does. */
  onEscape?: () => void;
  dirty: boolean;
  busy?: boolean;
  /** S-004: a sheet that holds no draft (a calculator opened from a case) closes with "Close". */
  closeLabel?: string;
  /** U2.2: the route is a native form sheet (nativeSheetOn in content/shell.ts). */
  nativeSheet?: boolean;
  /** U2.2: a swipe down is blocked while this holds; `dirty` unless the owner keeps a draft this sheet does not show. */
  guard?: boolean;
  /** S-834 (D-153): it holds typed text, so the app switcher hides it; given where the sheet asks nothing before it closes. */
  typed?: boolean;
  /** U2.2: called when a swipe down was blocked; shows the discard bar unless given. */
  onBlocked?: () => void;
  /** U2.2 fix: runs before the native sheet steps aside for another page (Crisis, a link): the owner holds its draft. */
  onLeave?: () => void;
  /** S-231: true for a link to this same page (another mode of it): the native sheet stays up and only switches. */
  staysFor?: (href: string) => boolean;
  /** S-573: it is on the screen, again after the lock, so its first field can take the cursor. */
  onShown?: () => void;
  /** Start a case only: it takes taps at once, with no wait for the second tap of a double one (S-313). */
  atOnce?: boolean;
  /**
   * S-887: how far down `children` all goes that must be seen before `actions` are used; null until it is laid out. The
   * footer is pinned only when that is whole in the first view, else it stands after the last row. Left out: as it fits.
   */
  seenTo?: number | null;
  /** S-887: said at the end of the drawn sheet while `actions` stand further down, out of sight; a press goes there. */
  below?: string;
  /** S-887: names what `children` are now; when that changes, what takes the place is shown from its top (the log's entry). */
  shows?: string;
  /** S-892: what the discard question says is lost, where that is not every edit in the sheet. */
  losing?: string;
}>) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const glove = useGlove();
  const reduced = useReducedMotion();
  const router = useRouter();
  const pulls = !nativeSheet && sheetIsPage();
  const { fontScale, width, height } = useWindowDimensions();
  // S-337: opened cold from a link, the native sheet is the app's first page and iOS draws it over the whole screen.
  // Its bar then sat under the clock, where iOS takes the taps, so Cancel did nothing: it starts below the status bar.
  const first = useFirstInApp();
  const [firstPage] = useState(nativeSheet && first);
  const [size, setSize] = useState({ width, height });
  const [confirm, setConfirm] = useState(false);
  const [left, leave] = useJustLeft();
  const here = useStillThere();
  const [sheetHeight, setSheetHeight] = useState(0);
  const [barHeight, setBarHeight] = useState(0);
  const [footHeight, setFootHeight] = useState(0);
  // S-313: the sheet opens under the finger, so for BOUNCE_MS its body and footer take no taps (the second tap on
  // "Case done · log it" turned Emergency on). Cancel and Crisis in the bar work at once.
  const settled = useSettled(atOnce);
  // U3.3 third fix pass: the drawn sheet's title and box, for its first focus on the web (SheetFirstFocus).
  const titleRef = useRef<ComponentRef<typeof View>>(null);
  // T-C3.6a: the title's words and the discard question, for VoiceOver.
  const wordsRef = useRef<ComponentRef<typeof Text>>(null);
  const askRef = useRef<ComponentRef<typeof View>>(null);
  const sheetRef = useRef<ComponentRef<typeof View>>(null);
  // S-530: the drawn sheet's scroll view; Next on the number pad brings the next field into it.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // S-611: and the field being typed in stands above the keyboard, as on a page (the native sheet has `reveal`, below).
  // The discard question opens at its first line; Keep editing goes back to where the form was (`formAt`).
  const formAt = useRef(0);
  const stripRef = useRef(0);
  const typed = useTypedInView(scrollRef, 0, shows, { on: confirm, from: formAt }, stripRef);
  const showIn = useShowIn(scrollRef, stripRef);
  /**
   * S-940: with "interactive" and the keyboard up, iOS gives a finger's whole drag to the scroll view and none of it to the sheet, so
   * the first pull in the content only put the keyboard away. With nothing typed the keyboard goes as the drag begins, as on a page,
   * and one pull closes the sheet. With something typed the keyboard still goes first and the next pull closes or asks.
   */
  const keyboardGoes = holdsText ? "interactive" : "on-drag";
  // Its button is whole once no more than the space under it is out of sight.
  const under = useMoreBelow(scrollRef, 2 * space.md, typed);
  // S-888 (45): how far down the sheet is, told as it scrolls: as `shows` changes a browser has cut it to what is there now.
  const down = useRef(0);
  const follow = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    down.current = e.nativeEvent.contentOffset.y;
  };
  // U2.2: always called; false on the drawn sheet, so the web never gets a beforeunload prompt from it.
  const allowLeave = useSheetGuard(
    blockSheetDismiss({ nativeSheet, guard, busy }),
    () => {
      Keyboard.dismiss();
      if (onBlocked) onBlocked();
      else setConfirm(true);
    },
  );
  useTypedOnScreen(holdsText);
  // S-138 (5): while a save runs the swipe down is not blocked above (the save replaces the route itself), so on the
  // native sheet the gesture is switched off instead: the save finishes and opens its page.
  useSheetGesture(nativeSheet, busy);
  // S-138 (6): "Saving…" is spoken. iOS and Android announce it; the web has a polite live region (below).
  const saving = savingAnnouncement(busy);
  useEffect(() => {
    if (saving && Platform.OS !== "web")
      AccessibilityInfo.announceForAccessibility(saving);
  }, [saving]);
  // The keyboard's frame is in window points and the sheet starts below the top of the window. A full-height sheet
  // (detent 1) ends at the bottom of the window, so its top is the window's height less its own. Layout, unlike a
  // window measure, is not moved by the sheet's slide-in, which runs while the autofocused field brings the keyboard.
  const keyboardOffset = sheetHeight ? Math.max(0, height - sheetHeight) : 0;
  // S-138 (7, native check): on the native sheet the focused field is scrolled above the keyboard (largest text: the
  // autofocused note field sat under it). iOS native sheet only; the drawn sheet's scroll gets nothing (web unchanged).
  // Last pass: while the discard question shows, no reveal, and the question opens at its first line.
  const reveal = useKeyboardReveal({
    enabled: nativeSheet && Platform.OS === "ios",
    reduced,
    sheetTop: keyboardOffset,
    hold: confirm,
    shows,
  });
  const layout = editorLayout(
    size.width,
    size.height,
    fontScale,
    glove,
    !!banner,
  );
  const { scrollHeader } = layout;
  // iOS leaves its own strip of the page above a sheet that it draws.
  const inset = pulls ? 0 : layout.inset;
  // A drawn sheet comes over the page with no change of path, so features/useBounceGuard.ts does not see it: where its opener stood
  // there can now be Crisis or a row, and the second tap of a double one would press it.
  useLayoutEffect(() => {
    if (!nativeSheet) spot.changed();
  }, [nativeSheet]);
  /**
   * U2.2 fix: from the native sheet, crisis and links leave the sheet. S-836 (1): with this router (expo-router 58) a page
   * pushed from a form sheet is shown as a modal over it, and one that sets its header's options is drawn again without end
   * ("Maximum update depth exceeded"; before that it opened under the sheet). So nothing is pushed from here.
   * The owner holds its draft first (onLeave; content/captureHold.ts), then the guard is let go, so a dirty draft never
   * blocks crisis; dismissTo pops the sheet and opens the page. The next open of the sheet gives the draft back.
   * S-138 (2), accepted as it is: dismissTo pops back to the tabs, so a case page under the sheet (Start a case opened
   * to add to a case) is closed too; its draft stays held for that case (content/captureHold.ts). Dismissing only the
   * sheet and then pushing the page would keep it, but U2.2 chose "crisis above nothing" on purpose, its tests pin
   * dismissTo here and in GuardedSheet (app-lock.test.ts), and a push right after the dismiss has to be seen on a
   * phone not to land under the closing sheet. Changing it is the lead's pinned-test procedure, not this unit.
   */
  const letGo = () => {
    onLeave?.();
    allowLeave();
  };
  const leaveSheet = (href: Href) => {
    letGo();
    router.dismissTo(href);
  };
  // S-231: a link to the page that is already up closes nothing, so nothing is held and the guard stays on; the router
  // only gives the page its new parameters. Every other link leaves.
  const openLink = (href: Href) => {
    if (!staysFor?.(String(href))) return leaveSheet(href);
    setConfirm(false);
    router.dismissTo(href);
  };
  // S-158 / S-132: while the native sheet is up, a notification tap or a deep link (content/sheetOpener.ts) leaves
  // the same way: the draft is held, the route let go, then dismissTo. The ref keeps the newest openLink; the drawn
  // sheet registers nothing, so there such an open stays a plain push.
  const leaveRef = useRef(openLink);
  useEffect(() => {
    leaveRef.current = openLink;
  });
  useEffect(
    () =>
      nativeSheet
        ? registerSheetLeave((h) => leaveRef.current(h as Href))
        : undefined,
    [nativeSheet],
  );
  // T-C3.6a: the title stands in the middle of the bar, between Close and Crisis, at every text size. The place on either side is
  // as wide as Crisis, so that it is the middle. One that needs more than two lines there (a calculator's) stays in the page.
  // S-108: where no button is filled (the OR tab's case), Close is no colour either, as the kit's plain button.
  const link = useContext(FilledButtons) ? theme.accent : theme.text;
  const barScale = Math.min(fontScale, BAR_TEXT_MAX_SCALE);
  const page = Math.min(size.width, metrics.contentWidth);
  const side = Math.ceil(textWidth("Crisis", (glove ? typeScale.body.size : typeScale.callout.size) * barScale)) + 2 * space.lg + 2;
  const inBar = titleLines(title, page - 2 * (space.lg + side + space.xs), typeScale.body.size * barScale) <= 2;
  // C2.P (papercuts-c2r 14): in the page, at the largest text, a title is drawn on one line where that leaves it at least as
  // large as the words under it, so that the first field is not pushed under the keyboard.
  const titleRoom = Math.min(size.width, metrics.contentWidth) - 2 * space.lg;
  const oneLine = Math.floor((titleRoom / textWidth(title, typeScale.title2.size)) * 100) / 100;
  const fitted =
    fontScale >= AX1 && oneLine < fontScale && oneLine * typeScale.title2.size >= fontScale * typeScale.callout.size;
  const titleFit = fitted ? { ...capAt(oneLine), ...largeContent(title) } : null;
  // S-887: the entry's rows are measured from the top of what the sheet holds, a side's padding down its body. The log sheet's own
  // titles all fit the bar; under one in the page nothing is known of the rows' places, so the footer is not pinned.
  const pinActions =
    layout.pinActions &&
    (seenTo === undefined || inBar) &&
    mayPin(seenTo == null ? seenTo : space.lg + seenTo, size.height - (nativeSheet ? 0 : inset), barHeight, footHeight);
  // Line 23 of the judge's brief: VoiceOver goes to the question as it appears, and back to the form's title on Keep editing.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current === confirm) return;
    asked.current = confirm;
    if (confirm) Keyboard.dismiss();
    moveReader(() => (confirm ? askRef.current : wordsRef.current));
  }, [confirm]);
  const cancel = () => {
    if (busy) return;
    if (!confirm) formAt.current = scrolled(scrollRef.current).y;
    // Keep editing comes up where Close was, and would take the second tap of a double one.
    spot.changed();
    // S-892: the keyboard goes once it asks (the effect above): a browser tells the field that it lost the focus at once, and an
    // answer that is typed in a question would be saved by the way out.
    if (dirty) return setConfirm(!confirm);
    Keyboard.dismiss();
    onCancel();
  };
  const escape = () => {
    if (!onEscape || dirty || confirm) return cancel();
    if (busy) return;
    Keyboard.dismiss();
    onEscape();
  };
  const pull = usePulledSheet({
    on: pulls,
    holds: dirty || busy || confirm,
    busy,
    // While it asks, a second pull leaves the question where it is.
    close: () => void (confirm || escape()),
  });
  const question = (
    <View ref={askRef} accessible accessibilityLiveRegion="polite" style={{ paddingHorizontal: space.lg, paddingVertical: space.md }}>
      <Txt bold>Discard your changes?</Txt>
      <Txt muted role="body">
        {losing}
      </Txt>
    </View>
  );
  // U3.3 third fix pass: the heading takes the web's first focus (SheetFirstFocus). On the web its box is a script-only focus
  // target (tabindex -1, no Tab stop) and, being no control, draws no ring.
  const heading = (
    <View
      ref={titleRef}
      tabIndex={Platform.OS === "web" ? -1 : undefined}
      style={[Platform.OS === "web" ? { outlineStyle: "solid", outlineWidth: 0 } : undefined, inBar ? { flex: 1 } : undefined]}
    >
      {inBar ? (
        <Text
          ref={wordsRef}
          accessibilityRole="header"
          {...capAt(BAR_TEXT_MAX_SCALE)}
          {...largeContent(title)}
          style={{
            fontSize: typeScale.body.size,
            lineHeight: leading(typeScale.body.size, barScale, false),
            fontWeight: "600",
            textAlign: "center",
            color: theme.text,
          }}
        >
          {title}
        </Text>
      ) : (
        <Text
          ref={wordsRef}
          accessibilityRole="header"
          {...titleFit}
          style={{
            fontSize: typeScale.title2.size,
            lineHeight: typeScale.title2.line,
            fontWeight: "600",
            color: theme.text,
          }}
        >
          {title}
        </Text>
      )}
    </View>
  );
  const bar = (
    <View
      onLayout={({ nativeEvent }) => setBarHeight(nativeEvent.layout.height)}
      style={{
        paddingHorizontal: space.lg,
        // S-138 (7) native check, last pass: iOS draws the native sheet's grabber 5 pt below the sheet's top, 5 pt tall
        // (Gas SE capture: rows 70-79 px of 2x, sheet top at 60 px), over the middle of this row. The row starts 16 pt
        // down, 6 pt clear of it. S-951: so does the drawn sheet's where a finger pulls it; elsewhere it has none and keeps 8 pt.
        paddingTop: nativeSheet || pulls ? space.lg : space.sm,
        paddingBottom: space.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: theme.separator,
        backgroundColor: theme.bg,
      }}
    >
      {/* S-138 (7), T-C3.6a: one row at every text size, on both sheets, over what scrolls (D-74: Crisis never scrolls off). Its
          text is capped like the stack's bar (BAR_TEXT_MAX_SCALE), Cancel shrinks first, and Crisis and Discard keep the
          kit's 48 pt target (the glove target in glove mode). */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.xs }}>
        {/* U2.2 fix, U3.3 fix (native feel): Cancel is a plain bar button (text only, as iOS draws it), so it never reads as a
            selected chip. 44 pt target or more, the glove target in glove mode. */}
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          aria-disabled={busy}
          disabled={busy}
          busy={busy}
          onPress={cancel}
          // C1.3: the bar's capped words are shown large on a long press with Larger Text on.
          {...largeContent(confirm ? "Keep editing" : closeLabel)}
          {...BAR_CAP_MARK}
          style={[
            {
              minHeight: glove ? metrics.gloveTarget : 44,
              // As wide as Crisis, with the side it takes back.
              minWidth: side + space.xs,
              // S-138 (7): in the one-row bar Cancel ("Keep editing") is the one that gives way and truncates, so
              // Crisis (the kit Button's default flexShrink 0) always stays whole on screen.
              flexShrink: 1,
              justifyContent: "center",
              paddingHorizontal: space.xs,
              // C2.P (papercuts-c2r 15): its own side stands outside the column, so its word starts where the page's do.
              marginLeft: -space.xs,
            },
            Platform.OS === "web" && { outlineColor: link },
          ]}
        >
          <Text
            maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
            numberOfLines={1}
            style={{
              fontSize: typeScale.body.size,
              lineHeight: typeScale.body.line,
              color: link,
            }}
          >
            {confirm ? "Keep editing" : closeLabel}
          </Text>
        </PressableScale>
        {confirm ? (
          // S-888 (78): the danger colour and no pill, so that only Crisis beside it looks like Crisis.
          <Button
            capText
            title="Discard"
            danger
            plain
            disabled={busy}
            onPress={
              nativeSheet
                ? () => {
                    // The draft is dropped on purpose: let the route go.
                    allowLeave();
                    onCancel();
                  }
                : onCancel
            }
          />
        ) : inBar ? (
          heading
        ) : null}
        <View style={{ minWidth: side, alignItems: "flex-end" }}>
          {/* C3.1: static, so it never depends on the motion engine. */}
          <StaticScope>
            <CrisisHold laid={[size.width, size.height, inset, barHeight].join(" ")} here={here}>
            <Button
              capText
              title="Crisis"
              danger
              onPress={() => {
                Keyboard.dismiss();
                setConfirm(false);
                if (nativeSheet) return leaveSheet("/(tabs)/or/crisis");
                leave();
                router.push("/(tabs)/or/crisis");
              }}
              // S-041, D-74: it opens the crisis list itself. U3.3 fix (native feel), the drawn sheet: the same tinted chip as
              // the stack bar's Crisis (components/ui/index.tsx), so it never outranks the footer's one filled primary. On
              // the native sheet it is the bar's only filled control (U2.2 fix, editor-layout.test.ts).
              subtle={!nativeSheet}
            />
            </CrisisHold>
          </StaticScope>
        </View>
      </View>
    </View>
  );
  // The native sheet keeps it above the keyboard unless the space is too short for the header too (B-15b).
  const pinned = nativeSheet && seenTo === undefined ? pinActions || !scrollHeader : pinActions;
  const footer =
    actions && !confirm ? (
      <SheetFooter atOnce={atOnce} height={setFootHeight}>
        {pinned ? toast : null}
        <FooterTextScale.Provider value={nativeSheet ? FOOTER_TEXT_MAX_SCALE : undefined}>
          {actions}
        </FooterTextScale.Provider>
      </SheetFooter>
    ) : null;
  /** The message where the footer is not pinned, or there is none. */
  const loose = !pinned && !confirm && toast ? <View style={{ paddingHorizontal: space.lg }}>{toast}</View> : null;
  // S-940: where nothing stands under the scroll view, what it holds runs on to the edge of an iPhone's page sheet, and the home
  // bar's strip is at the end of that; over a footer or a message it ends where they begin.
  const strip = pulls && !loose && !(footer && (pinned || below)) ? safe.bottom : 0;
  useLayoutEffect(() => {
    stripRef.current = strip;
  }, [strip]);
  // S-892: while it asks, and as Crisis opens, the form is on its way out: a field that loses the focus sends nothing
  // (components/flow/QuestionCard.tsx).
  const form = (
    <Leaving.Provider value={confirm || left}>
      <ScrolledBy.Provider value={shows === undefined ? null : down}>{children}</ScrolledBy.Provider>
    </Leaving.Provider>
  );
  const measure = (w: number, h: number) =>
    setSize((prev) =>
      prev.width === w && prev.height === h ? prev : { width: w, height: h },
    );
  if (nativeSheet) {
    return (
      <GuardedSheet onLeave={letGo}>
        <SheetExitContext.Provider value={leaveSheet}>
          <SafeAreaView
            edges={firstPage ? ["top", "bottom", "left", "right"] : ["bottom", "left", "right"]}
            style={{ flex: 1, backgroundColor: theme.bg }}
            onLayout={({ nativeEvent: { layout } }) => {
              const h = Math.round(layout.height);
              setSheetHeight((prev) => (prev === h ? prev : h));
            }}
          >
            {/* S-530: Next and Done over a number pad, as on the drawn sheet. */}
            <NumberFields scroll={reveal.ref ?? scrollRef}>
            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : undefined}
              keyboardVerticalOffset={keyboardOffset}
              // S-328: iOS lays the sheet out at the window's height first and at its own a moment later, and React
              // Native works the padding out again only when a keyboard event or this view's height changes, never when
              // the offset does. The footer's second button then stayed under the keyboard. The one point goes away in
              // the same commit as the offset arrives, so the padding is worked out again with it.
              style={{ flex: 1, marginBottom: keyboardOffset ? 0 : 1 }}
            >
              <View
                onAccessibilityEscape={escape}
                style={{
                  flex: 1,
                  width: "100%",
                  maxWidth: metrics.contentWidth,
                  alignSelf: "center",
                }}
                onLayout={({ nativeEvent: { layout } }) =>
                  measure(Math.round(layout.width), Math.round(layout.height))
                }
              >
                {/* S-138 (7) review, D-74: on the native sheet the bar (Cancel, Crisis; Keep editing, Discard, Crisis
                    while it asks) stays above the scroll area at every size, so neither the keyboard reveal below nor a
                    long discard question ever scrolls Crisis or the choice off the sheet. Its one row is short (text
                    capped), and the scroll area's measured top then starts under it. Only the discard question goes
                    inside the scroll, under the row (no keyboard: Cancel dismisses it). */}
                {bar}
                <ScrollView
                  {...reveal}
                  style={{ flex: 1 }}
                  onScroll={(e) => {
                    follow(e);
                    reveal.onScroll?.(e);
                  }}
                  keyboardDismissMode={Platform.OS === "ios" ? keyboardGoes : "on-drag"}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingBottom: space.md }}
                >
                  {confirm && question}
                  <View
                    pointerEvents={busy || confirm || !settled ? "none" : "auto"}
                    accessibilityElementsHidden={confirm}
                    importantForAccessibility={
                      confirm ? "no-hide-descendants" : "auto"
                    }
                    style={{
                      padding: space.lg,
                      gap: space.md,
                      display: confirm ? "none" : "flex",
                    }}
                  >
                    {inBar ? null : heading}
                    <RevealContext.Provider value={reveal.show ?? null}>{form}</RevealContext.Provider>
                  </View>
                  {!pinned && footer}
                </ScrollView>
                {pinned && footer}
                {loose}
                <SamePlace scroll={reveal.ref ?? scrollRef} at={down} asks={confirm} />
              </View>
            </KeyboardAvoidingView>
            </NumberFields>
            <SheetShown tell={onShown} />
          </SafeAreaView>
        </SheetExitContext.Provider>
      </GuardedSheet>
    );
  }
  if (pull.away) return null;
  return (
    <GuardedModal
      transparent={!pulls}
      visible
      accessibilityLabel={title}
      animationType={reduced ? "none" : "slide"}
      presentationStyle={pulls ? "pageSheet" : undefined}
      backdropColor={pulls ? theme.bg : undefined}
      // S-951: while it is off a pull is given back, and iOS then asks to close (onRequestClose); while it is on, iOS has closed.
      allowSwipeDismissal={pull.may}
      onRequestClose={pulls ? pull.pulled : escape}
      onShow={onShown}
      supportedOrientations={["portrait", "landscape"]}
    >
      <NumberFields scroll={scrollRef}>
      <Rising slides={!reduced && !atOnce}>
      <RevealContext.Provider value={showIn}>
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: pulls ? theme.bg : banner ? theme.hero : "rgba(12,18,32,0.55)",
        }}
        onLayout={
          pulls
            ? ({ nativeEvent: { layout: own } }) => {
                const h = Math.round(own.height);
                setSheetHeight((prev) => (prev === h ? prev : h));
              }
            : undefined
        }
      >
        {/* S-248: the sheet ends above the home bar, so the strip under it takes the sheet's colour, its footer's too,
            instead of showing the page behind. Nothing on the web (no inset). */}
        {safe.bottom > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: safe.left,
              right: safe.right,
              bottom: 0,
              height: safe.bottom,
              alignItems: "center",
            }}
          >
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: metrics.contentWidth,
                backgroundColor: theme.bg,
              }}
            />
          </View>
        )}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          // As on the native sheet above (S-328): the keyboard's place is the window's, and a page sheet starts further down.
          keyboardVerticalOffset={keyboardOffset}
          style={{ flex: 1, marginBottom: pulls && !keyboardOffset ? 1 : 0 }}
        >
          <View
            style={{ flex: 1, justifyContent: "flex-end" }}
            onLayout={({ nativeEvent: { layout } }) =>
              measure(Math.round(layout.width), Math.round(layout.height))
            }
          >
            {banner && inset > 0 ? (
              <View
                style={{
                  height: inset,
                  maxWidth: metrics.contentWidth,
                  width: "100%",
                  alignSelf: "center",
                }}
              >
                {banner}
              </View>
            ) : null}
            <View
              ref={sheetRef}
              accessibilityViewIsModal
              onAccessibilityEscape={escape}
              style={{
                flex: 1,
                width: "100%",
                maxWidth: metrics.contentWidth,
                alignSelf: "center",
                marginTop: banner ? 0 : inset,
                marginBottom: -strip,
                overflow: "hidden",
                backgroundColor: theme.bg,
                borderTopLeftRadius: inset ? radius.card : 0,
                borderTopRightRadius: inset ? radius.card : 0,
              }}
            >
              {bar}
              <ScrollView
                ref={scrollRef}
                {...typed}
                {...(seenTo === undefined ? null : under.props)}
                scrollEventThrottle={16}
                onScroll={(e) => {
                  follow(e);
                  if (seenTo !== undefined) under.props.onScroll(e);
                }}
                style={{ flex: 1 }}
                tabIndex={Platform.OS === "web" ? 0 : undefined}
                keyboardDismissMode={
                  Platform.OS === "web"
                    ? "none"
                    : Platform.OS === "ios"
                      ? keyboardGoes
                      : "on-drag"
                }
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: space.md + strip }}
              >
                {confirm && question}
                <View
                  pointerEvents={busy || confirm || !settled ? "none" : "auto"}
                  accessibilityElementsHidden={confirm}
                  importantForAccessibility={
                    confirm ? "no-hide-descendants" : "auto"
                  }
                  style={{
                    padding: space.lg,
                    gap: space.md,
                    display: confirm ? "none" : "flex",
                  }}
                >
                  {inBar ? null : heading}
                  <SheetFirstFocus title={titleRef} sheet={sheetRef} />
                  {form}
                </View>
                {!pinned && footer}
              </ScrollView>
              {pinned && footer}
              {loose}
              <SamePlace scroll={scrollRef} at={down} asks={confirm} />
              {below && footer && !pinned && !loose && seenTo != null && footHeight > 0 && under.more ? (
                <MoreBelow words={below} color={link} onPress={under.down} />
              ) : null}
              {/* In the dark its ground is close to that of the page behind it. */}
              {theme.dark && inset ? <SheetEdge /> : null}
              {pulls ? <SheetGrabber /> : null}
              {/* S-138 (6): the web's way to speak "Saving…": a polite live region, off screen, empty until a save. */}
              {Platform.OS === "web" ? (
                <Text
                  accessibilityLiveRegion="polite"
                  aria-live="polite"
                  style={{
                    position: "absolute",
                    left: -10000,
                    width: 1,
                    height: 1,
                    overflow: "hidden",
                  }}
                >
                  {saving ?? ""}
                </Text>
              ) : null}
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      </RevealContext.Provider>
      </Rising>
      </NumberFields>
    </GuardedModal>
  );
}
