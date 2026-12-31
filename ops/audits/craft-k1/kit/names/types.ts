/** One invented line and its truth. A part with no truth is left out and not scored. */
export type Line = {
  id: string; row?: string; shape: string; field: string; text: string; staff: string[];
  /** Words of a name that must be gone from every reader. */ gone?: string[];
  /** A room that must be gone from the plan form, the case notes and the message (the sheet keeps rooms by design). */ rooms?: string[];
  /** Clinical words that must stay in every reader that keeps the text. */ keep?: string[];
  /** Words of the operation that must stay in the case's label and the board row. */ label?: string[];
  /** The saved attending, or "" when none may be given (blank or asked). */ att?: string;
  /** The age band, or "" when none may be given. */ age?: string;
  /** Reading the cleaned text again must change nothing. */ again?: true;
  /** An import cell: which column the text stands in. */ cell?: "site" | "attending" | "procedure";
  /** The import cell must come in as written (or, `said`, be asked with a reason). */ whole?: true; asked?: true;
  /** What the row's close test asks, in words. */ test?: string;
};
export type Out = {
  id: string; sheet: string; label: string; board: string; note: string; form: string; message: string; own: string; siri: string; paste: string; kept: string;
  att: string; asked: boolean; offers: string[]; attBoard: string; age: string; ageBoard: string; ageSiri: string;
  /** Names of the readers whose second pass changes the text. */ again: string[]; /** What the server copy would refuse. */ refused: number; imp?: string; impSaid?: string;
};
