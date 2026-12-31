# What leaves Gas by a share, a copy, a print or a file (S-841)

Read in the code on 31 Dec 2026 at 95956b0e plus unit K1.R. `expo/tests/share-outs-s841.test.ts` lists the same places and
fails when one is added. "At save" means the text was de-identified before it was stored (D-07).

| Where | How | What text | For which record | De-identified? |
|---|---|---|---|---|
| `features/attending/MessageAttending.tsx` | Share sheet (text), Copy | The plan message, with the resident's edits | One case | Yes, at each tap (`cleanMessage`); the attending's own name stays |
| `features/case/CasePlanNote.tsx` | Copy | The plan note, with edits | One case | Yes (`cleanPlan`, `cleanNote`) |
| `features/filing/CopyFields.tsx` | Copy | One value of the ACGME form: case label, site, attending or a pick | One case being filed | No free note. Typed site and attending are refused if they look like patient information |
| `app/(tabs)/or/crisis/[protocolId].tsx` | Copy | Protocol and step titles, clock times | One crisis event | Nothing typed in it |
| `app/(tabs)/or/block-checklist.tsx` | Share sheet (text) | Block choices and two numbers | None is stored | Nothing free in it |
| `features/Feedback.tsx` | Web link (GitHub issue form), share sheet (text) | Build, platform, screen path; an attending's page loses its ID, a case page keeps its random one | None | No case text |
| `features/ExportCases.tsx` | File: log CSV | Log rows; private label, note, tags and complications only when ticked | All logged cases | At save |
| `features/ExportCases.tsx`, `features/LogNotices.tsx` | Print, or HTML file | Summary: date, case label, age band, procedure, site, attending; no private field | All logged cases | At save |
| `services/backup.ts` (Back up Gas), `features/ExportCases.tsx`, `features/LogNotices.tsx` | File: full backup | Log, pages, checklists, notes, templates, rotations, board, spoken cases, settings, older log | Everything a restore needs | At save, but for two that are **mended here**: the older log (v1.0.0 kept it as typed) and a rotation name (every build before this one kept a typed name as typed). Both are now checked as the file is made, and the screen says what was replaced; the phone's own copy is unchanged. A typed rotation name with patient wording, a number, a date or contact details is now refused on the rotation screen, with the reason. A hospital's name in one is kept, there and in the file. The three local institution notes stay as typed: they hold phone numbers on purpose |
| `app/(tabs)/today/about.tsx` | File: plans and checklists | Pages, checklists, preferences by attending, drug sets, phrases, notes | All case pages | At save |
| `app/(tabs)/today/about.tsx` | Files: older log as JSON and as CSV | v1.0.0's label and note; exact age in months | All older cases | **Mended here:** was not; now replaced in the file, and the screen says so. The phone's own copy is unchanged, also when the file is imported on the same phone (`mergeCases` keeps the phone's text). The exact age stays |
| `app/(tabs)/today/about.tsx` | File: raw recovery | Every Gas key, word for word | Everything | No, on purpose: it is for repair. The screen now says that names stay in it |
| `components/ui/CitationPanel.tsx`, `features/filing/AcgmeTab.tsx` | Opens a link | A source's address; a link tapped on the ACGME page | None | No text of Gas's |

Not share-outs: Capture's Paste reads the clipboard. Selectable text (calculator results, a crisis numeral, ACGME values)
can be copied by iOS's own menu. There is no text message or mail sheet, and `expo-sharing` is not used to share out.

**The device log.** On iOS a file goes to the share sheet as a file's address and its text is not passed; the plan message,
the block note and the feedback note are passed as text, so those three are what Apple's sheet could write to the log.
Only the plan message is about a case. Whether a phone hides such lines is not measured: that needs the owner's phone.
