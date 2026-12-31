import React, { useState } from "react";
import { View } from "react-native";
import { Button, MotionLeave, PressableScale, Row, RowGroup, StaticScope, Toast, Txt, useTheme } from "../../components/ui";
import { metrics, space } from "../../constants/theme";
import { feel } from "../../services/haptics";
import { hapticEvents, hapticKind } from "../../utils/hapticRules";

const noop = () => {};

/**
 * C3.2 (craft program §3.4): the touch language in one place, for /catalogue: each look of the one press, a message that
 * comes and goes, and every haptic by the event that plays it.
 */
export function TouchCatalogue() {
  const t = useTheme();
  const [receipt, setReceipt] = useState(false);
  const [message, setMessage] = useState(false);
  const [turn, setTurn] = useState(0);
  const box = { minHeight: metrics.target, justifyContent: "center", paddingHorizontal: space.lg, borderRadius: metrics.radius.control, backgroundColor: t.surface } as const;
  return (
    <View style={{ gap: space.md }}>
      <PressableScale accessibilityRole="button" scale onPress={noop} style={box}>
        <Txt>A card: dims and shrinks 3%</Txt>
      </PressableScale>
      <PressableScale accessibilityRole="button" onPress={noop} style={box}>
        <Txt>A control: dims</Txt>
      </PressableScale>
      <RowGroup>
        <Row title="A row: its ground changes, its words do not" onPress={noop} />
        <Row title="A row that is off" onPress={noop} disabled />
      </RowGroup>
      <PressableScale accessibilityRole="button" disabled busy={false} onPress={noop} style={box}>
        <Txt>Off, but not dimmed</Txt>
      </PressableScale>
      <PressableScale accessibilityRole="button" disabled busy onPress={noop} style={box}>
        <Txt>Off while its action runs</Txt>
      </PressableScale>
      <StaticScope>
        <PressableScale accessibilityRole="button" scale onPress={noop} style={box}>
          <Txt>On a crisis page: dims at once</Txt>
        </PressableScale>
      </StaticScope>
      <Button title={receipt ? "Close the receipt" : "Show a receipt"} subtle onPress={() => setReceipt(!receipt)} />
      <MotionLeave>{receipt ? <Toast receipt message="Saved a sample." onUndo={() => setReceipt(false)} /> : null}</MotionLeave>
      <Button title={message ? "Close the message" : "Show a message"} subtle onPress={() => setMessage(!message)} />
      <MotionLeave>{message ? <Toast message="Sample removed." onUndo={() => setMessage(false)} /> : null}</MotionLeave>
      <Button title="Change the message at once" subtle onPress={() => setTurn(turn + 1)} />
      <Toast atOnce turn={turn} message={turn % 2 ? "The second message, in one frame." : "The first message."} onClose={noop} />
      <RowGroup>
        {hapticEvents.map((e) => (
          <Row key={e} title={e} value={hapticKind(e)} chevron={false} onPress={() => feel(e)} />
        ))}
      </RowGroup>
    </View>
  );
}
