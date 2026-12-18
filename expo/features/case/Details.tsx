import React, { useState, type PropsWithChildren } from "react";
import { View } from "react-native";
import { Button } from "../../components/ui";

/** Keep drafts mounted once opened, including an unsaved note across stage switches. */
export function Details({ title, children }: PropsWithChildren<{ title: string }>) {
  const [opened, setOpened] = useState<"new" | "open" | "closed">("new");
  const open = opened === "open";
  return (
    <>
      <Button
        subtle
        title={title}
        expanded={open}
        onPress={() => setOpened(open ? "closed" : "open")}
      />
      {opened !== "new" ? (
        <View style={{ display: open ? "flex" : "none", gap: 16 }}>
          {children}
        </View>
      ) : null}
    </>
  );
}
