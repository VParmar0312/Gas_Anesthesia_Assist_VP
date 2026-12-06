import React from "react";
import { useRouter } from "expo-router";
import Discovery from "../../features/Discovery";
import { Button } from "../../components/ui";

export default function Prepare() {
  const router = useRouter();
  return (
    <Discovery
      initialKind="procedure"
      title="Plan"
      lead={
        <>
          <Button
            title="Tonight's board"
            onPress={() => router.push("/board")}
          />
          <Button
            title="Paste a plan"
            subtle
            onPress={() => router.push("/paste-plan")}
          />
          <Button
            title="Dictate a pre-chart"
            subtle
            onPress={() => router.push("/pre-chart")}
          />
        </>
      }
    />
  );
}
