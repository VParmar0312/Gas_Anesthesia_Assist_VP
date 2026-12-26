import React from "react";
import { View } from "react-native";
import { metrics, roles } from "../../constants/theme";
import { Button } from "./Button";
import { Icon, type IconName } from "./Icon";
import { useTheme } from "./theme";
import { Txt } from "./Txt";

/**
 * U1.7 (B-15, 04 §5.11): an empty list says what will appear here, and may offer one action. Moved from clinical.tsx
 * (which re-exports it, so callers are unchanged); the 46-pt icon box is drawn here with Icon. The box takes the neutral
 * role (slate, 04 §2.1): it names what the list holds and is not itself an action. Vertical padding only, so the icon
 * and text line up with the screen's content column.
 */
export function EmptyState({
  title,
  detail,
  icon = "book",
  action,
  tuck = 0,
}: {
  title: string;
  detail: string;
  icon?: IconName;
  /** The one action an empty state may offer (04 §5.11). */
  action?: { title: string; onPress: () => void };
  /** C2.R: how much of the space under it (pt) the section below takes back, where that section keeps a wide gap of its own. */
  tuck?: number;
}) {
  const t = useTheme();
  const c = roles(t).neutral;
  return (
    <View style={{ paddingVertical: 20, marginBottom: -tuck, gap: 8, alignItems: "flex-start" }}>
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: metrics.radius.control,
          backgroundColor: c.fill,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={24} color={c.ink} />
      </View>
      <Txt bold>{title}</Txt>
      <Txt muted role="body">
        {detail}
      </Txt>
      {action ? <Button title={action.title} subtle onPress={action.onPress} /> : null}
    </View>
  );
}
