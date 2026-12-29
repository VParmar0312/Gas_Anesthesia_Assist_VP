/**
 * The receipt after a Quick Log save (U3.5 split it out of features/QuickLog.tsx): a toast (components/ui/Toast.tsx)
 * with Undo on every receipt and at most one other action (receipt.ts), then what the save moved in the resident's own
 * counts (F02, D-13). The toast is a plain view, never a native modal, so the app lock's cover is not needed (B-14b).
 */
import React from "react";
import { View } from "react-native";
import { Txt } from "../../components/ui";
import { Toast } from "../../components/ui/Toast";
import { caseStore, filingStore, targetStore, useStore } from "../../services/data";
import { countsRead, reachedBy } from "../../services/milestones";
import { countsTowardProgress } from "../../content/cases";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { countMoves, joinsLater, movesLine } from "./logView";
import { useProgressLog, useStart } from "./useProgressLog";
import { summary } from "./caseLine";
import { AskAfterLog } from "../attending/AskAfterLog";
import { receiptAction, receiptLabel, receiptUndo } from "./receiptModel";

export function Receipt({
  saved,
  savedAll,
  cases,
  acgme,
  canFile,
  onFile,
  onUndo,
  onClose,
  inPage,
  part,
}: {
  saved: AcgmeCase;
  savedAll: AcgmeCase[];
  cases: AcgmeCase[];
  acgme: boolean;
  /** This one case can go to the filing screen now (canFileNow). */
  canFile: boolean;
  onFile: () => void;
  onUndo: () => void;
  onClose?: () => void;
  /** The message is drawn over the lists, not pinned. */
  inPage?: boolean;
  /** S-437: the message alone, pinned above Log a case, or what goes with it, drawn over the lists; without it, both. */
  part?: "message" | "rest";
}) {
  const older = useStore(caseStore);
  const targets = useStore(targetStore).data;
  const filing = useStore(filingStore);
  const counting = useProgressLog();
  const start = useStart();
  const savedLabel = receiptLabel(savedAll);
  const action = receiptAction(savedAll, canFile, acgme);
  // Undo runs through the owner's write (quickLogState.ts, exclusive): a second tap while any write runs is refused.
  // A case already submitted, filed or changed since filing has no Undo here, nor any case while the filing store is
  // loading or unreadable (D-13, ADR-001).
  const undo = receiptUndo(savedAll, cases, filing);
  // F02 (S-007): the counts this save moved. They are Gas's own log until ACGME reads them back (D-13).
  // B-18a (stranger review, run 144): a student's card names no ACGME minimum, as the prop's comment says.
  const moves = acgme ? countMoves(older.data, counting, savedAll, targets, start) : [];
  // D-88: a case still owing a site or an attending does not count yet; say so rather than show nothing.
  const waiting = savedAll.filter((c) => !countsTowardProgress(c));
  const later = joinsLater(savedAll, start);
  const reached = reachedBy(saved.caseId);
  const message = (
    <Toast
      receipt
      message={`Saved ${savedLabel} · ${summary(saved)}${reached ? `. ${reached}` : ""}`}
      onUndo={undo ? onUndo : undefined}
      action={action === "file" ? { title: "File now on ACGME", onPress: onFile } : undefined}
      onClose={onClose}
      inPage={inPage}
    />
  );
  if (part === "message") return message;
  return (
    <View style={{ gap: 8 }}>
      {part ? null : message}
      {moves.length > 0 ? (
        countsRead() ? <Txt>{movesLine(moves, start)}</Txt> : null
      ) : acgme && waiting.length > 0 ? (
        <Txt muted>
          {waiting.length === 1
            ? "Counts toward Progress once it is finished."
            : `${waiting.length} count toward Progress once they are finished.`}
        </Txt>
      ) : acgme && later ? (
        <Txt muted>{`${later}.`}</Txt>
      ) : null}
      {savedAll.length === 1 ? <AskAfterLog caseId={saved.caseId} /> : null}
    </View>
  );
}
