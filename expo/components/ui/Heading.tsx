import React, { PropsWithChildren } from "react";
import { Text } from "react-native";
import { useTheme } from "./theme";
import { capAt, useRoleProps, useRoleStyle } from "./Txt";
/** U1.6 (S-013): the sectionTitle role (20/26, 600); at AX1 and up the cardTitle size, with no cap (GAS2-U16-1 (a)). `maxScale`: a cap that keeps the title's longest word whole (wordFitCap, S-521). */
export function Heading({ children, maxScale }: PropsWithChildren<{ maxScale?: number }>) {
  const t = useTheme();
  const style = useRoleStyle("sectionTitle");
  const capProps = useRoleProps("sectionTitle");
  return (
    <Text
      accessibilityRole="header"
      {...capProps}
      style={{
        ...style,
        color: t.text,
        marginTop: 12,
      }}
      {...capAt(maxScale)}
    >
      {children}
    </Text>
  );
}
