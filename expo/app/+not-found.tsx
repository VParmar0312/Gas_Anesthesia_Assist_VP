import React from "react";
import { useRouter } from "expo-router";
import { EmptyState, Screen } from "../components/ui";
export default function Missing() {
  const router = useRouter();
  return (
    <Screen title="Page not found">
      <EmptyState
        detail="The reference may have moved. Search the current bundled library."
        action={{ title: "Open library", onPress: () => router.replace("/(tabs)/library"), primary: true }}
      />
    </Screen>
  );
}
