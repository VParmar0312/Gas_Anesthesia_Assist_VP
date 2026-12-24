/**
 * U7.3: a note on what an attending asks for is about the case, not about the person. This short list finds insulting or
 * accusing words about a person; the screen then says which word, and asks for a note about how to prepare. It runs on
 * the phone, and a list this short misses plenty: it is a nudge, not a judge.
 *
 * Words that also describe a patient, a drug or a number ("mean pressure", "toxic dose", "crazy airway", "incompetent
 * valve") count only when they are said of the person: "he is mean", "Dr A is toxic".
 */

/** The clause ends here, so what stood before it was the person and not the start of a clinical phrase. */
const END = "(?=\\s*(?:$|[.,;:!?)]|(?:and|but|so|because|who)\\b))";

/** Said of a person wherever they stand. */
const ALWAYS = [
  "idiot(?:ic|s)?",
  "stupid",
  "morons?",
  "dumb(?:ass)?(?!\\s+terminal)",
  "imbecile",
  "jerks? to (?:me|us|you|people|everyone|staff|residents?|nurses?|students?)",
  "(?:total|complete|real|such a|huge) jerk",
  `(?:terrible|awful|horrible|bad) (?:doctor|attending|teacher|person)${END}`,
  "ass ?holes?",
  "dickheads?",
  "bitch(?:y|es)?",
  "bastard",
  "arrogant",
  "obnoxious",
  "condescending",
  "clueless",
  "pathetic",
  "rude(?!\\s+awakening)",
  "lazy(?!\\s+(?:eye|lateral|susan|s\\b))",
  "bull(?:y|ies|ying)",
  "liar",
  "racist",
  "sexist",
  "creepy",
  "control freak",
  "a[- ]hole",
  "mean (?:to|with) (?:me|us|you|people|everyone|staff|residents?|nurses?|students?)",
  "(?:yells?|screams?|shouts?|snaps?|swears?) at (?:me|us|you|people|everyone|staff|residents?|nurses?|students?|the (?:team|room|resident|nurse))",
  "throws? (?:things|stuff|instruments|(?:a |a big )?(?:tantrum|fit)s?)",
  // Only where the clause ends: "hates residents touching the vaporizer" and "hates people in the room" are about the
  // case. Not "us": typed or dictated, it is ultrasound as well.
  `hates (?:me|you|people|everyone|residents|nurses|students|women|men|interns|crnas)${END}`,
  `(?:hard|difficult|impossible|awful|terrible|a pain) to work (?:with|for)${END}`,
  "(?:has|have) no (?:clue|idea what)",
];

/** Said of a person only after "he is", "Dr A is", "the attending can be"; after "they are" only where a note starts: later in it, they are things. */
const OF_A_PERSON = [
  "mean(?!\\s+(?:arterial|pressure|map|bp))",
  "crazy(?!\\s+about)",
  "nuts(?!\\s+about)",
  "insane",
  "toxic",
  "incompetent",
  "useless",
  "terrible",
  "awful",
  "horrible",
  "dangerous",
  "careless",
  "sloppy",
  "negligent",
  "unsafe",
  "jerk",
  "prick",
  "dick",
  "creep",
  "nightmare",
  "pain(?!\\s+(?:attending|doctor|doc|physician|specialist|fellow|patient))",
  "the worst",
];

const IS = "(?:['’]s|['’]re|\\s+(?:is|are|was|were|can be|gets|acts|seems))";
const HOW = "(?:\\s+(?:so|very|really|such|always|often|a|an|kind of|kinda|pretty|total(?:ly)?|complete(?:ly)?|just|bit|little|super|too|being))*";
const always = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${ALWAYS.join("|")})(?![\\p{L}\\p{N}])`, "iu");
const ofPerson = (names: readonly string[]) => {
  const said = names.map((n) => n.trim()).filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const who = ["he", "she", "(?<=^\\s*)they", "(?:the |my |this )?(?:attending|staff|boss)", "(?:dr\\.?|doctor|prof\\.?)\\s+[\\p{L}'’-]+", ...said].join("|");
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${who})${IS}${HOW}\\s+(${OF_A_PERSON.join("|")})(?![\\p{L}\\p{N}])`, "iu");
};

/** The first insulting or accusing words about a person, as typed; undefined when there are none. */
export function toneFlag(text: string, names: readonly string[] = []): string | undefined {
  const plain = text.replace(/\s+/g, " ");
  return (always.exec(plain)?.[0] ?? ofPerson(names).exec(plain)?.[1])?.trim();
}

/** What the screen asks; the text stays in its field, to be rewritten or left. */
export const toneQuestion = (word: string) => `“${word}” is about the person. Keep it as a note about how to prepare?`;
