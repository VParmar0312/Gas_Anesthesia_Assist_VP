/**
 * U3.5 (S-007): the Quick Log moved to features/log/ (QuickLog.tsx, QuickLogSheet.tsx, Receipt.tsx, Shortcuts.tsx,
 * caseLine.ts). This file keeps the old import path for the screens that read a case's one-line summary or the local
 * date from here (Today, Discovery, the case list, the Siri inbox, import, export, weekly review, rotations).
 */
export { default } from "./log/QuickLog";
export { countsLine, countsToward, localDate, summary } from "./log/caseLine";
