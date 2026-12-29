/**
 * U2.5 (S-079): the safety net. A screen that throws while it draws shows this fallback instead of a blank screen, with
 * the Crisis chip first (crisis is never more than one tap away, D-74), storage recovery and "Try again". The root
 * layout wraps its stack in one, and each tab's stack has its own, so a crash in one tab leaves the tab bar working.
 *
 * Why the ways out work: a net that caught an error has unmounted the navigator below it, and React Navigation clears
 * an unmounted navigator's state. Crisis and storage recovery are then opened into a fresh stack that does not hold
 * the failing screen, so it is not drawn again under them; when the path changes the net clears and the stack mounts
 * with only the new screen. scripts/safety-net-check.js forces a render error on Today's home, the OR tab's home, a
 * root-stack screen (opened by link and from a tab) and the tabs' layout, and checks that each way out lands on a screen
 * that draws. When the tabs' layout itself fails (root net, tab path), the crisis list cannot draw, so Crisis opens the
 * v1.0.0 crisis protocols on the root stack and storage recovery is drawn here. S-874: on an ordinary start that failure
 * comes with the new path "/today" and then drops the path to "/", which leads straight back into the tabs; the net clears
 * on neither, or it would throw again for ever with nothing on screen. The check script opens "/" with the layout failing
 * to prove it. When the crisis list itself fails, the
 * chip would open the same failing list (the path would not change, so the net would not clear), so Crisis opens the
 * v1.0.0 protocols there too; the check script crashes /or/crisis to prove it. S-116: when the storage recovery
 * screen itself fails, "Open storage recovery" would open the same failing screen, so recovery is drawn here as well
 * (the check script crashes /today/about); and the text names another tab only when a tab bar is on screen.
 *
 * The fallback draws no Screen (Screen sets the native header through navigation.setOptions). The logic lives in
 * features/safetyNetModel.ts so node tests can run it.
 */
import React, { useEffect, type ErrorInfo, type PropsWithChildren } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { usePathname, useRouter, useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Heading, Txt, useTheme } from "../components/ui";
import { GasMark } from "../components/ui/GasMark";
import { StaticScope } from "../components/ui/StaticScope";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { space, textRoles } from "../constants/theme";
import { CrisisChip } from "./CrisisChip";
import { Private } from "./AppLock";
import Recovery from "./Recovery";
import { hideHeldSplash } from "../services/splash";
import {
  CLEAR,
  FALLBACK_TITLE,
  OPEN_RECOVERY,
  RECOVERY,
  ROOT_CRISIS,
  ROOT_CRISIS_LABEL,
  ROOT_CRISIS_TITLE,
  TRY_AGAIN,
  caughtState,
  fallbackText,
  recoveryInPlace,
  rootCrisisNeeded,
  shouldReset,
  showDetail,
  startAgain,
  tabBarGone,
  tabLayerFailed,
  type NetState,
} from "./safetyNetModel";

type BoundaryProps = PropsWithChildren<{
  resetKey: string;
  tabLayer: boolean;
  rootCrisis: boolean;
}>;

class Boundary extends React.Component<BoundaryProps, NetState> {
  state: NetState = CLEAR;
  /**
   * S-874: the error on screen, once its commit is over, and whether the tab layer threw it: at "/" the path no longer
   * says so. React calls componentDidUpdate before componentDidCatch, so while this is null the error, if there is one,
   * was thrown by the very path that just opened.
   */
  private caught: { tabs: boolean } | null = null;

  static getDerivedStateFromError(error: unknown): NetState {
    return caughtState(error);
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    if (__DEV__) console.error("SafetyNet caught a render error", error, info.componentStack);
    this.caught = { tabs: this.props.tabLayer };
  }

  /**
   * A new route clears the fallback: opening Crisis or storage recovery from it, or any tab, draws the new screen. Two
   * do not (S-874): the route whose own screen just threw, and the fall back to "/" after the tab layer failed.
   */
  componentDidUpdate(previous: BoundaryProps) {
    if (!this.caught || startAgain(this.caught.tabs, this.props.resetKey)) return;
    if (previous.resetKey !== this.props.resetKey) this.caught = null;
    if (shouldReset(previous.resetKey, this.props.resetKey, this.state)) this.setState(CLEAR);
  }

  retry = () => {
    this.caught = null;
    this.setState(CLEAR);
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Fallback
        message={this.state.message}
        onRetry={this.retry}
        tabLayer={this.caught?.tabs || this.props.tabLayer}
        rootCrisis={this.caught?.tabs || this.props.rootCrisis}
      />
    );
  }
}

/** C2.4: a drawing that fails is left out; it never takes the words and the ways out with it. */
class Quiet extends React.Component<PropsWithChildren, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** C3.1: nothing here asks the motion engine, which may be what failed: the ways out are drawn static, both nets alike. */
function Fallback(props: React.ComponentProps<typeof FallbackPage>) {
  return (
    <StaticScope>
      <FallbackPage {...props} />
    </StaticScope>
  );
}

/** C2.4: Crisis first, at the top; then, in the middle, Gas's mark, what happened, Try again and storage recovery. */
function FallbackPage({
  message,
  onRetry,
  tabLayer,
  rootCrisis,
}: {
  message: string;
  onRetry: () => void;
  tabLayer: boolean;
  rootCrisis: boolean;
}) {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  // S-116: read here, not passed down, so the fallback knows which screen failed. Recovery is drawn in place when
  // its own screen is the one that cannot open; "open another tab" is said only where a tab bar is on screen.
  const pathname = usePathname();
  const segments = useSegments();
  const recoveryHere = recoveryInPlace(tabLayer, segments, pathname);
  const text = fallbackText(tabBarGone(tabLayer, segments));
  const detail = showDetail(__DEV__, message);
  // C2.6: a crash at the start can leave the path at "/", where the root layout keeps the splash up.
  useEffect(hideHeldSplash, []);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{
        flexGrow: 1,
        gap: space.md,
        paddingTop: insets.top + space.lg,
        paddingBottom: insets.bottom + space.lg,
        paddingLeft: insets.left + space.lg,
        paddingRight: insets.right + space.lg,
      }}
    >
      {rootCrisis ? (
        <Button
          subtle
          danger
          title={ROOT_CRISIS_TITLE}
          label={ROOT_CRISIS_LABEL}
          hint="Opens the crisis protocols; each opens with one tap."
          onPress={() => router.push(ROOT_CRISIS)}
        />
      ) : (
        <CrisisChip />
      )}
      <View style={{ flexGrow: 1, justifyContent: "center", gap: space.md }}>
        <View style={{ alignItems: large ? "stretch" : "center", gap: space.sm }}>
          {large ? null : (
            <Quiet>
              <GasMark />
            </Quiet>
          )}
          <Heading>{FALLBACK_TITLE}</Heading>
          <Text style={{ ...textRoles.body, color: t.muted, textAlign: large ? "left" : "center", maxWidth: large ? undefined : 320 }}>
            {text}
          </Text>
          {detail ? (
            <Txt muted role="secondary">
              {detail}
            </Txt>
          ) : null}
        </View>
        <Button title={TRY_AGAIN} onPress={onRetry} />
        {recoveryHere ? (
          <Private>
            <Recovery />
          </Private>
        ) : (
          <Button title={OPEN_RECOVERY} subtle onPress={() => router.push(RECOVERY)} />
        )}
      </View>
    </ScrollView>
  );
}

/**
 * Wraps a navigator; the current path is the reset key, so the net clears when the route changes. `root` marks the
 * root layout's net, the only one that can catch a failure of the tab layer itself.
 */
export function SafetyNet({ children, root = false }: PropsWithChildren<{ root?: boolean }>) {
  const pathname = usePathname();
  const segments = useSegments();
  return (
    <Boundary
      resetKey={pathname}
      tabLayer={tabLayerFailed(root, segments[0])}
      rootCrisis={rootCrisisNeeded(root, segments, pathname)}
    >
      {children}
    </Boundary>
  );
}
