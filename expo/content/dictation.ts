/**
 * D-82 (owner decision): dictated pre-charting moves to Gas 3.0 (row 3.0-1). In 2.0 a plan comes in by pasting text
 * only: no screen offers "Dictate", and the "dictation" AI feature is not live (content/aiConsent.ts). The dictation
 * code stays in the repository, unreachable, so 3.0-1 turns it back on by flipping this one value.
 *
 * This is about Gas's own dictation entry points. The keyboard's microphone inside a text field belongs to the
 * operating system and is not changed by this flag.
 */
export const DICTATION_ENABLED = false;
