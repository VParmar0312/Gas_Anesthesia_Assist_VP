import React from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
export default function PreChart() {
  const { into } = useLocalSearchParams<{ into?: string }>();
  return (
    <Redirect
      href={{
        pathname: "/capture",
        params: {
          mode: "dictation",
          ...(typeof into === "string" ? { into } : {}),
        },
      }}
    />
  );
}
