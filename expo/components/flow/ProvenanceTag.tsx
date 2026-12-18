import React from "react";
import { Text, View } from "react-native";
import { useTheme } from "../ui";
import { BookMarked, FileSearch, Sparkles, TextQuote, User, type LucideIcon } from "../ui/icons";
import { roles, typeScale } from "../../constants/theme";
import { provenance, provenanceText, type Provenance } from "./model";

const icons: Record<Provenance, LucideIcon> = {
  note: TextQuote,
  library: BookMarked,
  evidence: FileSearch,
  suggested: Sparkles,
  you: User,
  attending: User,
};

/** Where an item or a value came from (04 §2.1): icon and word together; the colour only repeats them. */
export function ProvenanceTag({ from, detail }: { from: Provenance; detail?: string }) {
  const c = roles(useTheme())[provenance[from].role];
  const Icon = icons[from];
  return (
    <View
      accessibilityLabel={provenance[from].spoken}
      style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", minHeight: 28 }}
    >
      <Icon size={13} color={c.ink} strokeWidth={2} />
      {/* U1.6 (S-013): caption 12/17 at 600, with no Dynamic Type cap: a source line grows with the text size. */}
      <Text style={{ color: c.ink, fontSize: typeScale.caption.size, lineHeight: typeScale.caption.line, fontWeight: "600" }}>
        {provenanceText(from, detail)}
      </Text>
    </View>
  );
}
