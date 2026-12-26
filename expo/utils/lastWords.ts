/**
 * C2.4 (S-866 item 3): the last two words of a sentence stay on one line, so it never ends with one word alone. Drawn
 * text only, and only under the accessibility text sizes, where two words can be wider than the screen; the string itself
 * is not changed, and a no-break space is read aloud as a space.
 */
export const lastWordsTogether = (text: string): string => text.replace(/ (\S+)$/, "\u00a0$1");
