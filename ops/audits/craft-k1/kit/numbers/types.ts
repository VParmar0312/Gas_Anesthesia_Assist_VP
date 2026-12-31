/** One invented line. A truth that is null: the field has to stay blank or be asked. A truth that is left out: not scored. */
export type Truth = {
  kg?: number | null; months?: number | null; band?: string | null; asa?: number | null; emergency?: boolean;
  tech?: string[]; access?: string[]; category?: string | null; site?: string | null; title?: string;
};
export type Shape = "typed" | "note" | "board" | "voice" | "siri" | "csv" | "build" | "add" | "own" | "planform" | "edit" | "remove" | "undo" | "olderundo" | "olderadd";
export type Item = {
  id: string; shape: Shape; text: string;
  /** The case that is there, and the door it came through, for a line that is added to one. */
  first?: string; door?: "typed" | "note" | "board";
  /** For "edit": the line as it was. */
  from?: string;
  truth: Truth;
  /** Names of patients and relatives that must go; clinical words that must stay. */
  names?: string[]; words?: string[];
  row?: string; stay?: boolean; about?: string;
};
