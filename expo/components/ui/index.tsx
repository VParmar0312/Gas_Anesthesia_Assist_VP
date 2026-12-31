import React, {
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
} from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { ScrollView } from "./ScrollView";
import { PressableScale } from "./PressableScale";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useNavigation,
  usePathname,
  useRoute,
  useRouter,
  type NativeStackNavigationOptions,
} from "expo-router";
import { HeaderHeightContext } from "expo-router/react-navigation";
import { BottomTabBarHeightContext } from "expo-router/tabs";
import { Icon } from "./Icon";
import Constants from "expo-constants";
import { feedbackInHeader } from "../../content/feedback";
import { BACK_ITEM, barItems, type BarAction, type BarItemSpec } from "../../content/barItems";
import { headerCrisisOnRoot, headerPrefsOnRoot, headerRightShown, isCrisisScreen, TAB_ROOTS } from "../../content/routes";
import { BarBack } from "./BarBack";
import { barGround, SystemItems, useSystemBar } from "./BarSystem";
import { useBarEdge } from "./useBarEdge";
import { useHeld, useHeldItems } from "./useHeldItems";
import { useAnotherUnder } from "./StackPlace";
import { NativeTabBar } from "./NativeTabBar";
import { Button, DOCKED_TEXT_MAX_SCALE, DockedTextScale } from "./Button";
import { BAR_EDGE_INSET, s } from "./styles";
import { Appear } from "./Appear";
import { useLeaving } from "./Motion";
import { AnyFinger } from "./Pressable";
import { MotionScopeContext, StaticScope } from "./StaticScope";
import { PaletteContext, useTheme } from "./theme";
import { Txt, useRoleProps, useRoleStyle, useTitleFit } from "./Txt";
import { useTitleOnScroll } from "../../features/V1Frame";
import { useTitleLayout } from "../../features/titleBottom";
import { useKeyboardHeight } from "../../features/KeyboardDone";
import { NumberFields } from "../../features/NumberFields";
import { REVEAL_MARGIN, useFieldInView } from "../../features/useFieldInView";
import { useReducedMotion } from "./useReducedMotion";
import { fromRest, restsBelowBar, scrollY } from "../../utils/barOffset";
import { createSlot, type Slot } from "../../utils/slot";
import { otherTabOpened, type TabsState } from "../../utils/tabsCopy";

// U1.4 (S-074): one file per component; this file keeps the screen frame and re-exports the kit, so every
// `from "components/ui"` import is unchanged.
export { useTheme, useGlove } from "./theme";
export { Txt, drawnUnit, roleProps, useDoseRoom, useRoleProps, useRoleStyle } from "./Txt";
export { Card } from "./Card";
export { Heading } from "./Heading";
// C1.3 (T-C1.3): the vertical tiers and the numeral face of a screen.
export { Section } from "./Section";
export { NumeralFace, useNumeralFace } from "./NumeralFace";
export { Button } from "./Button";
export { Field } from "./Field";
export { Choice, sentence } from "./Choice";
export { Check, checkSide } from "./Check";
export { Appear, Notice, Accordion, AsyncButton } from "./Appear";
export { Result } from "./Result";
export { CitationPanel } from "./CitationPanel";
// U1.7 (B-15): the primitives.
export { Icon, iconMap, iconNames, type IconName, type IconSize } from "./Icon";
export { PressableScale, PRESSED_OPACITY, type PressableScaleProps } from "./PressableScale";
export { Row, RowGroup } from "./Row";
export { Chip } from "./Chip";
export { Segmented } from "./Segmented";
export { SwitchRow } from "./SwitchRow";
export { FLOATING_SHADOW, FloatingSurface } from "./FloatingSurface";
export { CloseMessage, Toast } from "./Toast";
export { Skeleton } from "./Skeleton";
export { ScreenSkeleton } from "./ScreenSkeleton";
export { GasMark } from "./GasMark";
export { Spot, spotNames } from "./spots";
// C1.1 (design rule 12): what moves; the default installs no engine.
export { StaticScope, useStaticScope } from "./StaticScope";
// C3.1 (craft program §3.4): the named motions, drawn by the engine the root layout installs.
export {
  MotionAdvance,
  MotionAppear,
  MotionComplete,
  MotionFill,
  MotionFold,
  MotionHighlight,
  MotionHold,
  MotionInk,
  MotionLeave,
  MotionLevel,
  MotionReceipt,
  MotionRoll,
  MotionSeal,
  MotionSlide,
  MotionSwap,
  MotionSwipe,
  MotionTick,
} from "./Motion";
export { EmptyState } from "./EmptyState";
export { InstrumentPanel } from "./InstrumentPanel";
export { BAR_EDGE_INSET } from "./styles";
export { BarBack } from "./BarBack";
export { usePageWidth } from "./usePageWidth";
/**
 * W-09a: a footer pinned below the screen's scroll view. A child anywhere on the screen renders <ScreenFooter> with
 * the content; Screen draws it outside the ScrollView so it stays in view. Only one footer is shown (the last set).
 */
const FooterContext = React.createContext<
  ((node: React.ReactNode) => void) | null
>(null);
export function ScreenFooter({ children }: PropsWithChildren) {
  const set = useContext(FooterContext);
  // Runs after every render of the owner so the pinned copy shows its current state; Screen's own re-render does not
  // re-render the owner (same children element), so this cannot loop.
  useEffect(() => {
    set?.(children);
  });
  useEffect(() => () => set?.(null), [set]);
  return set ? null : <>{children}</>;
}
/** C3.2: a footer that is a message and nothing else. It is there until the message has left (useLeaving). */
export function MessageFooter({ children }: PropsWithChildren) {
  const message = useLeaving(children);
  return message ? <ScreenFooter>{message}</ScreenFooter> : null;
}
/**
 * U4.6 fix 8 (accessibility): keeps a node (the calculator's field being typed in) wholly in the band of the screen's
 * scroll view that is in view: under the bar and above the pinned footer, which sits above the keyboard (iOS: the
 * KeyboardAvoidingView's padding; web: the keyboard's height as padding). Set a node while it has focus and null when it
 * is left; Screen scrolls it into the band then, and again whenever the band changes (the keyboard comes up, the footer
 * grows). Outside a Screen it does nothing.
 */
type Measurable = {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
};
/** S-167: the native sheet gives its own (features/useKeyboardReveal.ts). */
export const RevealContext = React.createContext<((node: Measurable | null) => void) | null>(null);
export const useRevealInScreen = (): ((node: Measurable | null) => void) =>
  useContext(RevealContext) ?? noReveal;
const noReveal = () => undefined;
/**
 * S-352: `toTop` scrolls a node to the top of the page once. `fits` says whether a node is wholly on the first screen when
 * `spare` (a node above it) is taken away; false once the page has moved, and while iOS has not yet put it below the bar.
 * Neither keeps the node, so the keyboard or a footer never scrolls back to it, as a reveal does. Outside a Screen they
 * do nothing.
 */
type Boxed = { getBoundingClientRect: () => { top: number; bottom: number; height: number } };
type ScreenPlace = { toTop: (node: Boxed | null) => void; fits: (node: Boxed | null, spare: Boxed | null) => boolean };
const PlaceContext = React.createContext<ScreenPlace>({ toTop: noReveal, fits: () => false });
export const useScreenPlace = () => useContext(PlaceContext);
/**
 * U1.8 (Y-11): the bar's right-hand controls. Screen hands this slot a fresh copy on every render, and the bar reads it
 * here, so `actions` (a new element on every render) never re-runs setOptions, which would re-render without end.
 */
type BarSlot = Slot<React.ReactNode>;
/** The in-page screen title's letter spacing (pt per character); its word-fit cap counts it (useTitleFit, S-131). */
const TITLE_TRACKING = -0.7;

function BarRight({ slot }: { slot: BarSlot }) {
  const node = useSyncExternalStore(slot.subscribe, slot.get, slot.get);
  // The iOS bar sets its own margins; the web bar puts its right-hand items at the edge.
  return <View style={{ paddingRight: BAR_EDGE_INSET }}>{node}</View>;
}
/**
 * C2.5: the solid bar's lower edge, once the page has scrolled under it: a dark card is 1.08:1 from the dark bar, so without
 * a line the two run together. It alone is drawn again when the page leaves its top. A clear bar has the system's own edge.
 */
function BarEdge({ scrolled }: { scrolled: Slot<boolean> }) {
  const t = useTheme();
  if (!useSyncExternalStore(scrolled.subscribe, scrolled.get, scrolled.get)) return null;
  return <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, backgroundColor: t.line }} />;
}
/**
 * S-314: a push into a tab from a page outside the tabs (Crisis from a tool, a drug or a case) opens a second copy of the
 * tabs over that page, and Back inside the copy would go to its Today. Closes the copy instead, so the page is there
 * again with what was typed in it. False when the tabs are not over another page, or another tab was opened in the copy:
 * closing it would lose what was typed there.
 */
type Nav = { getParent: () => Nav | undefined; getState: () => TabsState | undefined; goBack: () => void };
function closeTabsCopy(navigation: Nav): boolean {
  const tabs = navigation.getParent(), opened = tabs?.getState(), copy = tabs?.getParent();
  if (!copy?.getState()?.index || !opened || otherTabOpened(opened)) return false;
  copy.goBack();
  return true;
}
/**
 * What an item is for the system's bar, without its press. Nor `selected`: iOS fills a disc behind such an item, and a saved
 * page's star was louder than Crisis. The filled star, its ink and "Remove favorite" say it.
 */
const asSpec = ({ onPress: _press, busy: _busy, selected: _selected, ...what }: BarAction): BarItemSpec => what;

export function Screen(props: ScreenProps) {
  // S-255: asked here, so that a page opened over this one does not draw it again: only the answer reaches it.
  const under = useAnotherUnder(useRoute().key);
  return <Page {...props} under={under} />;
}
type ScreenProps = {
  title: string;
  subtitle?: string;
  /** C2.R: the line's own text-size cap, where a part of it that must stay whole (a date) would not fit the page. */
  subtitleMaxScale?: number;
  children: React.ReactNode;
  back?: boolean;
  /** Y-03: false on a crisis protocol itself, where a Crisis button would only lead away from it. */
  crisis?: boolean;
  /** S-049: where Back goes when the screen was opened from another tab (Preferences returns to that tab). */
  onBack?: () => void;
  /** S-008 (packet 008): page actions as icons in the bar (favourite), instead of full-width buttons. */
  actions?: React.ReactNode;
  /**
   * C2.5: the same actions as data, for the system's own bar items: what is to be seen of them now, so nothing (null) for one
   * that is hidden while the phone is locked or its store is read. Every page with `actions` gives them.
   */
  barActions?: readonly (BarAction | null | undefined)[];
  /** K-34: pull to refresh, for a screen whose content is read from elsewhere (a calendar feed). */
  onRefresh?: () => Promise<unknown>;
  /** S-529: on iOS, what is in view stays where it is when something above it grows, shrinks or goes. */
  steady?: boolean;
  /** C3.2: the shape of the content was drawn before it (useShapeDrawn), so it fades in over its place, once. */
  arrived?: boolean;
};
const Page = React.memo(function Page({
  title,
  subtitle,
  subtitleMaxScale,
  children,
  back = false,
  crisis = true,
  onBack,
  actions,
  barActions,
  onRefresh,
  steady = false,
  arrived = false,
  under,
}: ScreenProps & { under: boolean }) {
  const [refreshing, setRefreshing] = useState(false);
  const t = useTheme(),
    scope = useContext(MotionScopeContext),
    router = useRouter(),
    pathname = usePathname(),
    navigation = useNavigation(),
    route = useRoute(),
    insets = useSafeAreaInsets();
  // U1.8 (MF1): the stack's bar now sits above the page, so the keyboard offset is the bar's height; without it a
  // pinned footer's input stays under the keyboard by that much. 0 where no bar is drawn.
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  // Inside the JavaScript tab bar the bar itself clears the home indicator; elsewhere (the root stack, the native tabs,
  // whose own safe area includes their floating bar) the pinned footer does.
  // C2.5: the system's own bar items on a clear bar, or the React controls on the solid one: one answer for both. A crisis
  // page keeps the solid bar.
  const clear = useSystemBar() === true && !isCrisisScreen(route.name);
  // How much of the page a clear bar stands over: iOS puts the page below it by its scroll offset (utils/barOffset.ts).
  const over = clear ? headerHeight : 0;
  const { edge, dragged } = useBarEdge(t, clear);
  const inJsTabs = useContext(BottomTabBarHeightContext) !== undefined;
  // C2.R: over the native tab bar the pinned button keeps the 8 pt under it that it has above it (it stood on the bar).
  const overBar = useContext(NativeTabBar) ? 8 : 0;
  const [footer, setFooter] = useState<React.ReactNode>(null);
  // U4.6 fix 8: the keyboard's height (web: the visual viewport it covers), and the node kept in view while it is up.
  const keyboard = useKeyboardHeight();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const revealTarget = useRef<Measurable | null>(null);
  // S-316: what a reveal reads when it runs. `under` is the height of the iOS tab bar and home indicator drawn over the
  // foot of the scroll view, which a footer, the JavaScript tab bar or the keyboard otherwise keeps clear of it.
  const reduced = useReducedMotion();
  const band = useRef({ under: 0, animated: false });
  useLayoutEffect(() => {
    band.current = {
      under: footer || inJsTabs ? 0 : Math.max(0, insets.bottom - keyboard),
      animated: Platform.OS === "ios" && !reduced,
    };
  });
  const typed = useFieldInView({ scroll: scrollRef, top: headerHeight, band });
  const revealNow = useCallback(() => {
    const node = revealTarget.current;
    const scroll = scrollRef.current as (ComponentRef<typeof ScrollView> & Partial<Measurable>) | null;
    const frame = scroll?.measureInWindow?.bind(scroll);
    const content = scroll?.getInnerViewRef();
    if (!node || !scroll || !frame || !content) return;
    node.measureInWindow((_x, y, _w, h) =>
      // S-246: how far the page is scrolled is measured with the rest; the last scroll event is late when the page shrinks.
      content.measureInWindow((_cx, cy) => frame((_sx, sy, _sw, height) => {
        const sh = height - band.current.under;
        // The band: the scroll view's frame (it ends at the footer), under the bar even where the bar is drawn over it.
        const top = Math.max(sy, headerHeight) + REVEAL_MARGIN;
        const bottom = sy + sh - REVEAL_MARGIN;
        let by = y + h > bottom ? y + h - bottom : 0;
        if (y - by < top) by = y - top;
        if (Math.abs(by) < 1) return;
        scroll.scrollTo({ y: scrollY(sy - cy + by, headerHeight, sy), animated: band.current.animated });
      })),
    );
  }, [headerHeight]);
  const place = useMemo<ScreenPlace>(() => {
    const boxes = () => {
      const scroll = scrollRef.current;
      const frame = (scroll as Partial<Boxed> | null)?.getBoundingClientRect?.();
      const content = scroll?.getInnerViewRef()?.getBoundingClientRect();
      return scroll && frame && content ? { scroll, frame, content } : null;
    };
    return {
      toTop: (node) => {
        const at = boxes();
        if (!node || !at) return;
        typed.leave();
        const bar = Math.max(0, headerHeight - at.frame.top);
        // No further than a finger can scroll: iOS does not stop there by itself (scrollToOverflowEnabled below). That is so
        // where iOS adds the bars' room at the foot: in the tabs, and on every page under a clear bar. On a page of the root
        // stack under a solid bar it adds none, and this is too far by `under`, which is 0 over a footer.
        const most = at.content.height - at.frame.height + band.current.under;
        const y = Math.min(node.getBoundingClientRect().top - at.content.top - bar - REVEAL_MARGIN, most);
        at.scroll.scrollTo({ y: scrollY(y, headerHeight, at.frame.top), animated: band.current.animated });
      },
      fits: (node, spare) => {
        const at = boxes(), box = node?.getBoundingClientRect();
        // iOS moves the page below the stack's bar only after its first layout, and the bar's height is a guess until
        // then: everything still reads too high.
        if (!spare || !at || !box?.height || !restsBelowBar(at.content.top, headerHeight, at.frame.top)) return false;
        const gone = spare.getBoundingClientRect().height + s.screen.gap;
        return box.bottom - gone <= at.frame.bottom - band.current.under;
      },
    };
  }, [headerHeight, typed]);
  // S-581: a node set here goes before the field being typed in.
  const revealSoon = useCallback(() => {
    if (revealTarget.current) requestAnimationFrame(revealNow);
    else typed.show();
  }, [revealNow, typed]);
  const reveal = useCallback(
    (node: Measurable | null) => {
      revealTarget.current = node;
      if (node) typed.leave();
      revealSoon();
    },
    [revealSoon, typed],
  );
  useEffect(() => revealSoon(), [keyboard, revealSoon]);
  // U1.6 (S-013): the title takes the screenTitle role; at AX1 and up it drops to the cardTitle size, with no cap
  // (04 §2.4, GAS2-U16-1 (a)).
  const titleStyle = useRoleStyle("screenTitle");
  const titleProps = useRoleProps("screenTitle");
  // C1.3 (S-131): from AX1 a title whose longest word is wider than the page is drawn a little smaller, never split.
  const titleFit = useTitleFit(title, TITLE_TRACKING);
  const [slot] = useState(() => createSlot<React.ReactNode>(null));
  // S-009 (04 §3): the title sits in the page; the bar shows it once it has scrolled away. This hook alone sets
  // headerTitle (MotionStack's default is ""), so re-running the bar's options never blanks a title already shown.
  const titleScroll = useTitleOnScroll(title);
  // C2.5 (S-122): the title says where its last line ends, so the bar never shows it beside a line still on the page.
  const titleLayout = useTitleLayout(over);
  const [scrolled] = useState(() => createSlot(false));
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    titleScroll.onScroll?.(e);
    scrolled.set(fromRest(e.nativeEvent.contentOffset.y, over) > 0);
  };
  const hasOnBack = onBack !== undefined;
  // The stack draws its own Back only above another screen in the same stack. Ask this stack alone: canGoBack() also
  // asks the tabs (which answer yes on every tab but Today), so a screen opened first in another tab's stack (Plan's
  // Crisis to /or/crisis, a link straight to /log/new-case) would have no Back at all.
  const firstInStack = !under;
  // U2.6 (S-006): a bar with nothing in it is not drawn. Only Today's root comes here: no Back, no gear (its foot
  // button is its way into Preferences), no header Crisis (D-74) and, outside tester builds, no Feedback; a tester
  // build keeps the bar for Feedback. Decided from the path while this screen is in front, so a screen pushed over
  // Today never redraws Today's bar mid-transition. The page then keeps the top inset the bar covered (iOS status bar).
  const inFront = () => navigation.isFocused();
  const openedOn = useHeld(pathname, inFront);
  const bare =
    !back &&
    !onBack &&
    !headerPrefsOnRoot(openedOn) &&
    !(crisis && headerCrisisOnRoot(openedOn)) &&
    !feedbackInHeader({ platform: Platform.OS, profile: Constants.expoConfig?.extra?.buildProfile });
  // S-160: no right item when the right-hand group (below) would be empty, as on a crisis protocol and the crisis list;
  // iOS 26 draws a glass circle around any headerRight, even an empty one. From openedOn, so a blurred Today or OR never
  // gains a right item from a pushed page's path (S-117); in front, openedOn is the path the group is drawn from.
  // C2.5: a page's actions count only while there is something of them to see: never on a locked phone, nor before their
  // store is read.
  const own = barActions?.filter((x) => x != null);
  const feedback = feedbackInHeader({ platform: Platform.OS, profile: Constants.expoConfig?.extra?.buildProfile });
  const hasRight = headerRightShown({
    back,
    crisis,
    hasActions: own ? own.length > 0 : actions != null && actions !== false,
    feedback,
    path: openedOn,
  });
  // First in its stack (opened from another tab, or straight from a link): the kit draws Back, which steps back
  // through the tabs where it can and otherwise opens the app's start, as before U1.8.
  const ownBack = !!onBack || (back && firstInStack);
  const leave = () =>
    onBack
      ? onBack()
      : (firstInStack && closeTabsCopy(navigation)) || (router.canGoBack() ? router.back() : router.replace("/"));
  const leaveRef = useRef(leave);
  useLayoutEffect(() => {
    leaveRef.current = leave;
  });
  // S-838: iOS draws its Back above any other page of the stack. The crisis list, opened from another tab before OR was, is
  // the first page of OR's, and the OR tab's own root then stood above it with a Back. A tab's root has none; the Crisis
  // chip on it is the way to the list again.
  const tabRoot = !back && (openedOn === "/" || (TAB_ROOTS as readonly string[]).includes(openedOn));
  // C2.5 (T-C2.5): the same controls as the system's own items (content/barItems.ts), drawn when the bar is clear.
  const preferences = (more?: object) => () =>
    router.push({ pathname: "/(tabs)/today/about", params: { from: openedOn, ...more } });
  // A page first drawn under another one is in front for one pass with that one's path still held: its items wait for its own.
  const settled = () => inFront() && openedOn === pathname;
  const rightItems = useHeldItems(
    barItems<BarItemSpec>({ path: openedOn, back, crisis, actions: own?.map(asSpec) ?? [], feedback }),
    {
      ...Object.fromEntries((own ?? []).map((x) => [x.key, x.onPress])),
      feedback: preferences({ feedback: "1" }),
      preferences: preferences(),
      crisis: () => router.push("/(tabs)/or/crisis"),
    },
    settled,
  );
  const leftItems = useHeldItems(ownBack ? [BACK_ITEM] : [], { back: leave }, settled);
  // U1.8 (Y-11): the stack's own bar (native on iOS) carries Back, and Preferences or Crisis on the right, so the page
  // starts with its title. Swipe-back and the system Back stay on, except where onBack decides where Back goes.
  useLayoutEffect(() => {
    // U3.8 fix (native feel): on the web the stack's own Back is a bare arrow, so a screen pushed in its stack (the
    // board or the plan review opened from Start a case) showed an arrow while one opened first showed the chevron and
    // "Back". There the kit draws its Back on every back screen; on iOS the system Back (chevron and "Back") stays.
    const webBack = back && Platform.OS === "web";
    const options: NativeStackNavigationOptions = {
      headerShown: true,
      headerBackVisible: !hasOnBack && !tabRoot,
      gestureEnabled: !hasOnBack,
      headerLeft: ownBack || webBack
        ? () => (
            // The bar is drawn outside a page's own palette (S-216), so Back carries it, as the right-hand group does; and
            // outside its motion scope (C3.1), so on a crisis page both are as still as the page.
            <MotionScopeContext.Provider value={scope}>
              <PaletteContext.Provider value={t}>
                <BarBack onPress={() => leaveRef.current()} />
              </PaletteContext.Provider>
            </MotionScopeContext.Provider>
          )
        : undefined,
      headerRight: hasRight ? () => <BarRight slot={slot} /> : undefined,
      // U2.6: no empty bar (bare, above).
      ...(bare ? { headerShown: false } : null),
      // C2.5: the ground goes with the items: none behind the system's own, the solid one behind the React controls.
      ...(Platform.OS === "ios" ? { ...barGround(t, clear), scrollEdgeEffects: edge } : null),
      ...(clear ? { headerLeft: undefined, headerRight: undefined } : null),
    };
    navigation.setOptions(options);
  }, [navigation, hasOnBack, back, ownBack, tabRoot, slot, bare, hasRight, clear, edge, t, scope]);
  // The web tab title and the iOS long-press Back menu name the screen.
  useLayoutEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);
  // Y-11 (U1.8): one right-hand group for every screen; a tab root adds Feedback and Preferences, a stack screen its
  // page actions. The Crisis button is drawn once, here, in one style on tab roots and stack screens alike.
  // S-216: the stack draws the bar outside any palette a page provides, so the group carries the page's own.
  const right = (
    <PaletteContext.Provider value={t}>
    <MotionScopeContext.Provider value={scope}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      {back && actions}
      {/* S-010 (packet 010): on tester builds, feedback one tap from every tab root, beside Preferences (the
        right-hand group keeps it on the right). It opens the Preferences feedback row already unfolded, with
        this tab as the screen. */}
      {!back &&
        feedbackInHeader({
          platform: Platform.OS,
          profile: Constants.expoConfig?.extra?.buildProfile,
        }) && (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Feedback"
            hitSlop={4}
            onPress={() =>
              router.push({
                pathname: "/(tabs)/today/about",
                params: { from: pathname, feedback: "1" },
              })
            }
            style={{
              minWidth: 44,
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="feedback" size={24} />
          </PressableScale>
        )}
      {/* S-049 (owner, run 136): one way into Preferences from every tab root, top right. U2.6: not on Today, whose
          foot button is its one way in (content/routes.ts). */}
      {!back && headerPrefsOnRoot(pathname) && (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Preferences"
          hitSlop={4}
          onPress={() =>
            router.push({
              pathname: "/(tabs)/today/about",
              params: { from: pathname },
            })
          }
          style={{
            minWidth: 44,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="settings" size={24} />
        </PressableScale>
      )}
      {/* S-041 (D-74): Plan, Log, the gear-header screens and every stack screen carry the Crisis button, so a
          protocol stays two taps away now that the OR tab has one Crisis chip; straight to the list of crisis
          scenarios. None on Today, OR, the Library root or the crisis list (content/routes.ts), and none on a
          protocol (crisis={false}). Subtle rose, the same on every screen, so it is never the loudest thing there;
          `bar` keeps it at the bar's 44 pt height (SF8). C3.1: static on every page, so it never needs the motion engine. */}
      <StaticScope>
      <AnyFinger.Provider value>
      {crisis && headerCrisisOnRoot(pathname) && (
        <Button
          title="Crisis"
          subtle
          danger
          onPress={() => router.push("/(tabs)/or/crisis")}
          bar
          once
        />
      )}
      </AnyFinger.Provider>
      </StaticScope>
    </View>
    </MotionScopeContext.Provider>
    </PaletteContext.Provider>
  );
  // Every render hands the bar the current controls (a favourite's state, the theme); the bar alone re-renders.
  // S-117 (D-74): only while this screen is in front. A screen under a pushed page re-renders with that page's path,
  // which would put a Crisis (and a gear) into Today's or OR's hidden bar; on return the path changes again, so the
  // screen re-renders in front and its bar is brought up to date. Read synchronously, as openedOn is (U2.6b).
  useLayoutEffect(() => {
    if (navigation.isFocused()) slot.set(right);
  });
  return (
    <>
    {/* A toolbar turns the bar on, so none where the page has no bar (S-006). */}
    {clear && !bare ? (
      <>
        <SystemItems placement="left" items={leftItems} />
        <SystemItems placement="right" items={rightItems} />
      </>
    ) : null}
    <SafeAreaView
      // The stack's bar draws under the status bar, so the page keeps only the side insets.
      edges={["left", "right"]}
      style={{ flex: 1, backgroundColor: t.bg, paddingTop: bare ? insets.top : 0 }}
    >
      <KeyboardAvoidingView
        // U4.6 fix 8 (web fallback): the web has no avoiding view, so a keyboard's height is the same padding.
        style={{ flex: 1, paddingBottom: Platform.OS === "web" ? keyboard : 0 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        // C2.5: under a clear bar the page starts at the top of the screen, so nothing is above it.
        keyboardVerticalOffset={headerHeight - over}
      >
        <FooterContext.Provider value={setFooter}>
          <PlaceContext.Provider value={place}>
          <RevealContext.Provider value={reveal}>
          <NumberFields scroll={scrollRef} top={headerHeight}>
          <ScrollView
            ref={scrollRef}
            keyboardDismissMode={Platform.OS === "web" ? "none" : "on-drag"}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.screen}
            {...titleScroll}
            onScroll={onScroll}
            {...typed.props}
            // After typed.props, whose own handler still runs.
            onScrollBeginDrag={typed.props ? () => (typed.props?.onScrollBeginDrag(), dragged()) : undefined}
            // C2.5: iOS puts the page below a clear bar and clear of the home indicator. In the native tabs it is asked for
            // under a solid bar too: react-native-screens does so only as a page is mounted, and a prop that then goes away is
            // React Native's "never", which left the foot of an open page behind the tab bar.
            contentInsetAdjustmentBehavior={clear || overBar > 0 ? "automatic" : undefined}
            over={over}
            onLayout={revealSoon}
            // S-625: without it iOS stops a scroll where the content ends, behind the tab bar and the In room bar.
            scrollToOverflowEnabled
            maintainVisibleContentPosition={steady ? { minIndexForVisible: 0 } : undefined}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  tintColor={t.muted}
                  onRefresh={() => {
                    setRefreshing(true);
                    void onRefresh()
                      .catch(() => undefined)
                      .finally(() => setRefreshing(false));
                  }}
                />
              ) : undefined
            }
          >
            <Text
              onLayout={titleLayout}
              accessibilityRole="header"
              {...titleProps}
              style={{
                ...titleStyle,
                color: t.text,
                letterSpacing: TITLE_TRACKING,
              }}
              {...titleFit}
            >
              {title}
            </Text>
            {subtitle && <Txt muted maxScale={subtitleMaxScale}>{subtitle}</Txt>}
            {arrived ? <Appear gap={s.screen.gap}>{children}</Appear> : children}
            <View style={{ height: 24 }} />
          </ScrollView>
          </NumberFields>
          </RevealContext.Provider>
          </PlaceContext.Provider>
        </FooterContext.Provider>
        {footer ? (
          <View
            onLayout={revealSoon}
            style={{
              borderTopWidth: 1,
              borderColor: t.line,
              backgroundColor: t.surface,
              paddingHorizontal: 20,
              paddingVertical: 8,
              // U1.8: inside the JavaScript tabs the tab bar clears the home indicator; elsewhere the footer does, less
              // what the keyboard covers of it: the button otherwise stood 131 points above it on an iPhone SE. With a
              // hardware keyboard only the Done bar comes up, and part of the tab bar is still there.
              paddingBottom: inJsTabs ? 8 : Math.max(8, insets.bottom + overBar - keyboard),
              gap: 8,
            }}
          >
            {/* C2.2: the docked button is one line at every text size. */}
            <DockedTextScale.Provider value={DOCKED_TEXT_MAX_SCALE}>{footer}</DockedTextScale.Provider>
          </View>
        ) : null}
      </KeyboardAvoidingView>
      {bare || clear || isCrisisScreen(route.name) ? null : <BarEdge scrolled={scrolled} />}
    </SafeAreaView>
    </>
  );
});
