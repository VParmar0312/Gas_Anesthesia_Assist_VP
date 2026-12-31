import React, { useState } from "react";
import { View } from "react-native";
import {
  Button,
  Card,
  Icon,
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
  PressableScale,
  Txt,
  useTheme,
} from "../../components/ui";
import { metrics, space, textRoles } from "../../constants/theme";

const noop = () => {};
/**
 * The rows left when one is taken away. Under the reanimated engine they glide to their new places, all together; what stands
 * under them does not move, because the room of the one that went stays at the end. First on the page, so nothing that changes
 * its size stands above: a glide is measured from the page's edge.
 */
function RowsThatGlide({ gone }: { gone: boolean }) {
  const first = <Txt>Row one goes</Txt>;
  return (
    <View style={{ gap: space.sm }}>
      {gone ? null : first}
      <MotionFold glide testID="motion-fold">
        <Txt>Row two takes its place</Txt>
      </MotionFold>
      <MotionFold glide>
        <Txt>Row three follows</Txt>
      </MotionFold>
      {gone ? (
        <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ opacity: 0 }}>
          {first}
        </View>
      ) : null}
    </View>
  );
}
const target = { minHeight: metrics.target, justifyContent: "center", paddingHorizontal: 16 } as const;

/**
 * C3.1 (craft program §3.4): each named motion once, on neutral samples, for /catalogue. scripts/motion-check.js presses
 * "Play the motions" and samples every `motion-…` element at each frame, with motion on and with Reduce Motion.
 */
export function MotionCatalogue() {
  const t = useTheme();
  const [on, setOn] = useState(false);
  const [plays, setPlays] = useState(0);
  const [held, setHeld] = useState(0);
  const [swiped, setSwiped] = useState(0);
  const mark = (color: string) => <Icon name="check" size={20} color={color} />;
  return (
    <View style={{ gap: space.md }}>
      <Button
        title="Play the motions"
        subtle
        onPress={() => {
          setOn(!on);
          setPlays(plays + 1);
        }}
      />
      <RowsThatGlide key={`rows-${Math.floor(plays / 2)}`} gone={on} />
      <MotionAppear shown={on} testID="motion-appear">
        <Txt>Appear and Leave</Txt>
      </MotionAppear>
      <MotionAppear shown={on} onGlass testID="motion-appear-glass">
        <Txt>Appear on glass</Txt>
      </MotionAppear>
      {/* C3.5: a row on its way out takes no swipe (scripts/swipe-check.js). */}
      <MotionLeave testID="motion-leave">
        {on ? (
          <MotionSwipe left={{ label: "Away", onAction: () => setSwiped(swiped + 1) }}>
            <View style={target}>
              <Txt>Leave, for what its owner stops giving</Txt>
            </View>
          </MotionSwipe>
        ) : null}
      </MotionLeave>
      <PressableScale accessibilityRole="button" onPress={noop} testID="motion-press" style={target}>
        <Txt>Press</Txt>
      </PressableScale>
      <MotionHighlight on={on} ground={t.raised} radius={metrics.radius.control} testID="motion-highlight">
        <View style={target}>
          <Txt>Highlight</Txt>
        </View>
      </MotionHighlight>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <MotionTick done={on} fill={t.raised} style={{ width: 28, height: 28, borderRadius: metrics.radius.badge }} testID="motion-tick">
          {mark(t.text)}
        </MotionTick>
        <MotionInk color={on ? t.muted : t.text} style={textRoles.body} testID="motion-ink">
          Tick and its label
        </MotionInk>
      </View>
      <MotionFold open={on} gap={space.sm} body={<Txt>What the fold holds.</Txt>}>
        <Txt>Fold</Txt>
      </MotionFold>
      <Txt>What a fold pushes is in its new place at once</Txt>
      <MotionComplete done={on} count={<Txt>2 of 3</Txt>} check={mark(t.text)} style={{ alignSelf: "flex-start" }} testID="motion-complete" />
      <MotionAdvance id={String(plays)} testID="motion-advance">
        <Txt>{`Advance: question ${plays + 1}`}</Txt>
      </MotionAdvance>
      <MotionAdvance id={on ? "folded" : "open"} leaves={false}>
        <Txt>{on ? "Folded to one row: the old look goes at once" : "Open again: the new look rises"}</Txt>
      </MotionAdvance>
      <View>
        <Txt>{on ? "Swap: the second body" : "Swap: the first body"}</Txt>
        <MotionSwap id={String(on)} ground={t.bg} testID="motion-swap" />
      </View>
      <View style={{ height: 32 }}>
        <MotionSlide x={on ? 120 : 0} width={120} style={{ backgroundColor: t.raised, borderRadius: metrics.radius.badge }} testID="motion-slide" />
      </View>
      <MotionFill name="catalogue" f={on ? 0.8 : 0.3} across ink={t.text} style={{ height: 8, borderRadius: metrics.radius.badge, backgroundColor: t.raised }} testID="motion-fill" />
      <View style={{ height: 8, borderRadius: metrics.radius.badge, overflow: "hidden", backgroundColor: t.raised }}>
        <MotionLevel f={on ? 0.8 : 0.3} across testID="motion-level">
          <View style={{ flex: 1, backgroundColor: t.muted }} />
        </MotionLevel>
      </View>
      <MotionRoll count={plays} testID="motion-roll" />
      <MotionHold label={`Hold, or tap: ${held}`} ink={t.raised} onHold={() => setHeld(held + 1)} onPress={() => setHeld(held + 1)} style={target} testID="motion-hold">
        <Txt>{`Hold, or tap: ${held}`}</Txt>
      </MotionHold>
      <MotionSwipe left={{ label: "Away", onAction: () => setSwiped(swiped + 1) }} radius={metrics.radius.card}>
        <Card>
          <Txt>{`Swipe left: ${swiped}`}</Txt>
        </Card>
      </MotionSwipe>
      <MotionReceipt shown={on} check={mark(t.text)} testID="motion-receipt">
        <Txt>Receipt</Txt>
      </MotionReceipt>
      <MotionSeal event={`catalogue-${plays}`} key={`seal-${plays}`} testID="motion-seal">
        <Txt>Seal</Txt>
      </MotionSeal>
    </View>
  );
}
