import React, { PropsWithChildren } from "react";
import { Text } from "react-native";
import { useTheme } from "./theme";
import { useRoleProps, useRoleStyle } from "./Txt";
/** U1.6 (S-013): the sectionTitle role (20/26, 600); at AX1 and up the cardTitle size, with no cap (GAS2-U16-1 (a)). */
export function Heading({ children }: PropsWithChildren) {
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
    >
      {children}
    </Text>
  );
}
