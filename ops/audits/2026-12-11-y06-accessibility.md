# Accessibility audit (Y-06), 11 December 2026

Brings together the accessibility measurements made in the cloud and names what only a device can show. Web export of
Expo SDK 58 (commit 1cae7fb and later), 21 routes (the B-21 set, Gas 2.0 and the five v1 screens), 393 × 852.

| Check | Method | Result |
|---|---|---|
| Contrast, light and dark | `node scripts/contrast-audit.js expo/dist standard <21 routes>`: every visible element with its own text against its nearest opaque background | 2,618 text elements, 0 under 4.5:1 (WCAG 2.2 AA, 1.4.3). Lowest: light 5.42:1 ("Type a value", accent on the MH protocol's pink surface); dark 6.67:1 (muted text on the Log tab) |
| Contrast, increased contrast | same, with `PREFS='{"contrast":"increased"}'` (Preferences & data → Contrast: increased) | 2,618, 0 under 4.5:1. Lowest: light 5.42:1 (unchanged: the preference changes muted text and lines, not the accent), dark 7.09:1. Row Y-06a: reach 7:1 (AAA, 1.4.6) in increased contrast |
| Automated rules | `node scripts/a11y-audit.js expo/dist` (axe-core 4.14.1), B-25 | 20 routes, 0 nodes, 0 targets under 44 px, 0 page errors |
| Roles and states for VoiceOver | B-10, `tests/voiceover-states.test.ts` | Role-less controls 0 (was 120); 107 controls expose selected, checked or expanded |
| Reduce Motion | B-13, `tests/reduced-motion.test.ts` | Every stack and animation follows the setting |
| Text size | Y-02b | No text under 11 px; 12 px and up except the calculator tabs (11 px) |
| Empty, error and offline states read as text | B-20, `scripts/states-audit.js` | Storage problems and offline loads are announced as text, not only colour |

**Only a device can check:** VoiceOver reading order and announcements (TestFlight row 211), the largest Dynamic Type
sizes (AX1–AX5, row Y-02a), Voice Control names (WCAG 2.5.3, checked in code by B-10's rule that the visible text is
the name), and Switch Control.
