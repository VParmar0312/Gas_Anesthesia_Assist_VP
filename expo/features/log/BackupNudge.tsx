/** U6.6 (S-097): one quiet line on the Log tab when a month of cases is in no backup (content/backupNudge.ts). */
import React, { useState } from "react";
import { View } from "react-native";
import { AsyncButton, Notice, Txt } from "../../components/ui";
import { backupNudge, PHONE_BACKUP } from "../../content/backupNudge";
import { BACKUP_NOTE, backUpGas } from "../../services/backup";
import { acgmeCaseStore, preferencesStore, useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { Revealed } from "../Refused";

export function BackupNudge() {
  const log = useStore(acgmeCaseStore);
  const pages = useStore(workspaceStore);
  const prefs = useStore(preferencesStore);
  const today = useLocalDay();
  /** What could not be read and is not in the backup made here; null before one is. */
  const [left, setLeft] = useState<string | null>(null);
  if (left !== null) {
    const done = `Backup exported. ${BACKUP_NOTE}`;
    return (
      <Revealed say={[done, left].filter(Boolean).join(" ")}>
        <Txt muted>{done}</Txt>
        {left ? <Notice caution>{left}</Notice> : null}
      </Revealed>
    );
  }
  // A case log that cannot be read shows no cases, so there is no line; without the preferences the last date is unknown.
  if (![log, pages, prefs].every((s) => s.loaded) || prefs.error) return null;
  const line = backupNudge(log.data, pages.data, prefs.data, today);
  if (!line) return null;
  return (
    <View style={{ gap: 8 }}>
      {/* C2.R (S-863 item 14): a heading as the lists beside it have, and one paragraph in one ink: the two sentences read as
          stray text. One paragraph and the empty list's 4 pt gap pay for the heading on an iPhone SE. */}
      <View style={{ gap: 4 }}>
        <Txt bold>Backup</Txt>
        <Txt muted>{`${line} ${PHONE_BACKUP}`}</Txt>
      </View>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {/* A reason a button gives stands above it, no wider than the screen. */}
        <View style={{ gap: 8, maxWidth: "100%" }}>
          <AsyncButton
            subtle
            title="Back up Gas"
            busyTitle="Making the file…"
            action={async () => setLeft(await backUpGas())}
          />
        </View>
        <View style={{ gap: 8, maxWidth: "100%" }}>
          <AsyncButton
            // C2.2: the tint made the dismissal look equal to the action beside it.
            plain
            title="Not now"
            label="Not now, back up later"
            action={() => preferencesStore.update((p) => ({ ...p, backupNudgeHiddenAt: new Date().toISOString() }))}
          />
        </View>
      </View>
    </View>
  );
}
