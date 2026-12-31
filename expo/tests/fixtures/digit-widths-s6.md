# Measured widths of digits and marks

From spike S6, 24 Dec 2026: iPhone SE and 17 Pro (iOS 26.2), 18 Pro Max (iOS 27.2). `tests/screen-measures.test.ts` holds `DIGIT_EM` and `MARK_EM`
(`utils/highlight.ts`) to these numbers. Sizes 17 / 22 / 34 / 61 pt. The whole record: `git show df2e1db4:ops/spikes/c0b/S6.md`.

| Measure | Bold Text off | Bold Text on |
|---|---|---|
| Rounded digit em, 600 at 17 / 22 / 34 / 61 pt | 0.653 / 0.647 / 0.643 / 0.635 | 0.691 / 0.685 / 0.681 / 0.673 |
| Rounded digit em, 700 | 0.669 / 0.663 / 0.658 / 0.650 | 0.711 / 0.705 / 0.701 / 0.693 |
| Rounded digit em, 400 | 0.626 / 0.620 / 0.616 / 0.608 | 0.653 / 0.647 / 0.643 / 0.635 |
| System digit em, 600 | 0.631 / 0.631 / 0.643 / 0.635 | 0.668 / 0.669 / 0.681 / 0.674 |
| System digit em, 700 | 0.646 / 0.647 / 0.658 / 0.651 | 0.688 / 0.689 / 0.701 / 0.693 |
| System digit em, 400 | 0.604 / 0.605 / 0.616 / 0.608 | 0.631 / 0.631 / 0.643 / 0.635 |

Marks, 700 at 17 pt, em (code's value): rounded `.` `,` `:` 0.300 (0.3), `/` 0.404 (0.3), en dash 0.522 (0.62),
hyphen 0.464 (0.62), `%` 0.906 (0.9), no-break space 0.220 (0.3). System: `.` `,` `:` 0.322, `/` 0.309, en dash
0.602, hyphen 0.459, `%` 1.010, no-break space 0.232. With Bold Text the system `%` reaches 1.121 em and the en dash
0.646 em. The no-break space measured above zero, so the protocol's fallback was not needed.
