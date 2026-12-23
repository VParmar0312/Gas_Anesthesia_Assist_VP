/**
 * S-347: on a crisis page, while its ticks are shown and not on the phone (services/gasStorage.ts, `atOnce`). Pinned
 * under the steps, so none moves under the finger, with the footer caveat's text cap (2), so the steps keep the screen.
 */
import { Platform, Text, View, type StyleProp, type TextProps, type ViewStyle } from "react-native";
import { useTheme } from "../components/ui";
import { textRoles } from "../constants/theme";
import { useCrisisNotSaved } from "../services/data";

const CAP = 2;
// dataSet is a react-native-web prop that the React Native types do not list.
const cap = { maxFontSizeMultiplier: CAP, ...(Platform.OS === "web" ? { dataSet: { fscap: String(CAP) } } : null) } as TextProps;

export function StepsNotSaved({ style }: { style?: StyleProp<ViewStyle> }) {
  const notSaved = useCrisisNotSaved();
  const theme = useTheme();
  if (!notSaved) return null;
  return (
    <View style={style}>
      <Text {...cap} accessibilityRole="alert" style={{ ...textRoles.secondary, color: theme.text }}>
        Not saved. If Gas closes, these steps are gone.
      </Text>
    </View>
  );
}
