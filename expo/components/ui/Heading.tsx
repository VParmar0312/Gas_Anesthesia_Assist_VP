import React, { PropsWithChildren } from "react";
import { Text } from "react-native";
import { useTheme } from "./theme";
import { capAt, useRoleProps, useRoleStyle, type largeContent } from "./Txt";
/** U1.6 (S-013): the sectionTitle role (20/26, 600); at AX1 and up the cardTitle size, with no cap (GAS2-U16-1 (a)). `maxScale`: a cap that keeps the title's longest word whole (wordFitCap, S-521). `role`: C2.7, a panel's heading is a card title (17/25, 600) beside its large number. `viewer`: the Large Content Viewer's props (largeContent), for a heading that holds a capped text. */
export function Heading({ children, maxScale, viewer, role = "sectionTitle" }: PropsWithChildren<{ maxScale?: number; role?: "sectionTitle" | "cardTitle" }> & { viewer?: ReturnType<typeof largeContent> }) {
  const t = useTheme();
  const style = useRoleStyle(role);
  const capProps = useRoleProps(role);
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
      {...viewer}
    >
      {children}
    </Text>
  );
}
