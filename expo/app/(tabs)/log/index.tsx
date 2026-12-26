import React, { useCallback, useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { StoreHealth } from "../../../features/StoreHealth";
import { Screen, Card, Button, Row, RowGroup, Segmented, NumeralFace } from "../../../components/ui";
import { BAR_TEXT_MAX_SCALE } from "../../../components/ui/styles";
import { caseStore, preferencesStore, useStore } from "../../../services/data";
import QuickLog, {
  LogFooter,
  QuickLogProvider,
  QuickLogShortcuts,
} from "../../../features/log/QuickLog";
import type { TargetDraft } from "../../../features/log/MinimumCard";
import { ProgressView } from "../../../features/log/ProgressView";
import { OlderHistory } from "../../../features/log/OlderHistory";
import { WrapUp } from "../../../features/log/WrapUp";
import { OlderLog } from "../../../features/log/OlderLog";
import { BackupNudge } from "../../../features/log/BackupNudge";
import CaseList from "../../../features/CaseList";
import ExportCases from "../../../features/ExportCases";
import CaseImport from "../../../features/CaseImport";
import LogNotices from "../../../features/LogNotices";
import SiriInbox from "../../../features/SiriInbox";
import { logView } from "../../../content/onboarding";
export default function Cases() {
  const router = useRouter();
  const { loaded, error } = useStore(caseStore);
  const { data: prefs } = useStore(preferencesStore);
  // Kept here, so that a target half typed on Progress is still there after a look at Cases.
  const [target, setTarget] = useState<TargetDraft>(null);
  // S-007 (04 §6.4): the tab opens on Cases; Progress holds the minimums, deficits first. Board, rotations, the detailed
  // form, import and export sit behind ⋯ so the fold keeps the logging actions.
  const [chosen, setSegment] = useState<"cases" | "progress">("cases");
  const [more, setMore] = useState(false);
  // B-18a: a student sees a personal log only (IA §6).
  const view = logView(prefs.role);
  // S-557: also when the role changes while Progress is open.
  const segment = view.acgme ? chosen : "cases";
  // S-095: the Quick Log on Cases takes the starter from the address, as it does from Today.
  const onStarter = useCallback((template: string) => {
    setSegment("cases");
    router.setParams({ template });
  }, [router]);
  return (
    // S-437: a refused change adds a notice at the top; the row whose Delete was tapped stays where it is.
    <NumeralFace>
    <Screen title={view.title} subtitle={view.subtitle} steady>
      <StoreHealth />
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        {/* U1.6b (rule 6): Cases and Progress are one segmented control (one track, a selected thumb), not two
            buttons that look like every other control. */}
        <View style={{ flex: 1 }}>
          {view.acgme && (
            <Segmented
              label="Show"
              options={["cases", "progress"] as const}
              value={segment}
              onChange={setSegment}
              display={(k) => (k === "cases" ? "Cases" : "Progress")}
            />
          )}
        </View>
        <Button
          title="⋯"
          label="More: board, rotations, detailed form, import, export and older cases"
          subtle
          // C2.R (S-863 item 15): the dots are a mark, not words: they stay the size of the bar's own text.
          textMaxScale={BAR_TEXT_MAX_SCALE}
          largeTitle="More"
          expanded={more}
          onPress={() => setMore((m) => !m)}
        />
      </View>
      {more && (
        <>
          {/* C2.2 (round 3 read): four places to go are rows of one group; as tinted buttons they were four teal bars. */}
          <RowGroup>
            <Row title="Tonight's board" onPress={() => router.push("/board")} />
            <Row title="Rotation schedule" onPress={() => router.push("/(tabs)/log/rotations")} />
            <Row
              title="Log a case (detailed form)"
              disabled={!loaded || !!error}
              onPress={() => router.push("/(tabs)/log/new-case")}
            />
            <Row title="Export, import & backups" onPress={() => router.push("/about")} />
          </RowGroup>
          <Card>
            <OlderLog place="menu" />
            <ExportCases />
            <CaseImport />
          </Card>
        </>
      )}
      {segment === "cases" && (
        // U3.5 (S-007): Log a case is the tab's one filled button; the lists follow (To finish, Ready to file, then
        // every logged case), the one-time older-log offer, then the shortcuts; the older log sits at the end.
        <QuickLogProvider acgme={view.acgme}>
          {/* s5-a (U5.2, B-11): pinned above the tab bar, in reach of the thumb, as the case page's Case done is. */}
          <LogFooter>
            <Button
              title="Log a case"
              hint="Opens a sheet to type or paste the case."
              onPress={() =>
                router.push({ pathname: "/capture", params: { mode: "log" } })
              }
            />
          </LogFooter>
          <LogNotices />
          <SiriInbox />
          {view.acgme && <WrapUp />}
          <QuickLog acgme={view.acgme} />
          <CaseList acgme={view.acgme} />
          {/* U3.5 design fix (rule 9): the one-time offer of the older cases sits right under the lists they would
              fill, above the shortcuts, so it is on the first screen while those lists are empty. */}
          <OlderLog place="banner" />
          <BackupNudge />
          <QuickLogShortcuts />
        </QuickLogProvider>
      )}
      {view.acgme && segment === "progress" && (
        <ProgressView
          target={target}
          onTarget={setTarget}
          onStarter={onStarter}
        />
      )}
      {segment === "cases" && <OlderHistory />}
    </Screen>
    </NumeralFace>
  );
}
