import React from "react";
import { useRouter } from "expo-router";
import Discovery from "../../features/Discovery";
import { Button } from "../../components/ui";
import { useStore, workspaceStore } from "../../services/data";

import { Private } from "../../features/AppLock";

export default function Prepare() {
  const router = useRouter();
  const { data: cases } = useStore(workspaceStore);
  return (
    <Discovery
      initialKind="procedure"
      title="Plan"
      lead={
        <>
          <Button
            title="Start a case"
            onPress={() => router.push("/case/new")}
          />
          <Private>
            {cases.map((c) => (
              <Button
                key={c.id}
                subtle
                title={`${c.draft.date} · ${c.draft.procedure ?? "Case"} · ${c.checklist.filter((i) => i.done).length}/${c.checklist.length}`}
                onPress={() => router.push(`/case/${c.id}`)}
              />
            ))}
          </Private>
          <Button
            title="Tonight's board"
            subtle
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
