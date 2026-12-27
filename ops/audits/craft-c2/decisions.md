# Lead's decisions for C2 units (written before the builders start; they win over the scout briefs)

## C2.1 Icons
- Tile (Library root, OR) keeps its square in this unit; rows lose theirs. Rose crisis rows keep it (C9). Owner item, default as built.
- caution = the circle glyph (S-130). Never `done` for an unfinished section. Hierarchical rendering off in increased contrast, OR-dim, StaticScope.
- `effect` prop through expo-symbols only; never expo-image in Symbol.ios.tsx; no screen uses it before C3.
- One 20-pt chevron slot everywhere (papercut 18). S-860 item 5 closes with the squares.
- Not here: tab-bar fill pairs, OR tab heart (C2.5); EmptyState's square (C2.4).

## C2.4 State kit
- One `tube` constant in constants/theme.ts, outside metrics.motion; GasMark reads it now, Rail in C2.7.
- No "Send a report" on the crash screen (D-07). The crash screen imports nothing that can fail; Crisis first.
- An Undo toast never outlives its pending delete. Errors never time out and have a close control.
- Wrap up keeps its exception. The 400 ms minimum applies to the 8 replaced screens only; Today's first mount after launch draws its skeleton at once (C2.6 needs it).
- S-112 closes only with the text-over-text check and a picture of the Grid at the largest text.

## C2.2 Controls
- Work in the kit, not at call sites. Capsule falls back to radius 12 when its label wraps. Docked primary capped at 1.35 through a context from Screen's footer.
- `thumb` token: dark and OR-dim lighter than the track, >= 1.3. `controlLine` on fields; teal caret.
- Secondary: a button-only tint token that is visible on the light page; unselected Choice stays outlined. Search well keeps a controlLine edge (WCAG 1.4.11 wins over the borderless well).
- Two-segment Choice and SwitchRow are opt-in; adopted later (C9.1, C9.2, C10.1). Crisis restyle inside Button only.

## C2.3 Notice and Panel
- S-144 first. Two tone changes only (LogNotices, ProgressView on Log); every unclear one stays amber. Crisis pages pixel-identical, bar included.
- Error notices take a rose glyph. Toned Card bar dropped on slate cards only. S-859 item 2 (system Increase Contrast) moves to C2.5.
- setup-lap-chole is at 6 of 6 controls: pay back any height won.

## C2.5 Native bars
- (a) OR-dim always keeps the React bar. (b) Crisis pages and v1 references keep the solid bar. (c) OR tab icon as an SF Symbol; look list. (d) dark chrome to the neutral ramp by the table procedure.
- "Gas 18" cannot run (no runtime): that part of the close test stays open in S-840. Registry entry on only if the native check passes on 26.2 and 27.2.

## C2.6 Splash
- The scout's white-frame rule accepted, with the light control. No fade under Reduce Motion or on a crisis cold start. Icon square stays (owner item, default leave).

## C2.7 Signatures
- Plan 3.1 wins over the audit. No float at 0 of 0. Panel mark colour is mint on the light hero. One panel per screen: on an empty Plan only.
- FlowBar counts from the same source as the heading. Item rail stays (C5.1). S-857 items 1 to 7 to C12.2.

## Added at the start of round 2 (26 Dec 2026; the scout line numbers predate round 1)
- **Both units:** a child whose flex changes with the text size takes `rowFill` (`constants/theme.ts`), never `flex: 1`
  or a flex basis (`tests/papercuts-c2r.test.ts` guards it); every new capped text names itself in the Large Content Viewer.
- **C2.1 also takes:** papercuts 5, 9 and 10 of `ops/audits/papercuts-c2r.md`; S-855 item 7 (tile labels on Library as
  large as the screen title at the largest text); the rest of S-863 item 3 (Today's search chevron, `PanelRows` on
  preflight, `MinimumCard`, `DrugDetail`). At the largest text a stacked Library row draws its glyph bare, scaled with
  its label, on the same edge as the label. `DrugDetail` stays a clinical page: the glyph changes, no word does.
- **C2.4 also takes:** S-863 item 4 (Plan's pale icon square); the one-word last line of Plan's empty sentence (S-866 item
  3); an `empty` scene for the development build (S-866 item 17, `content/devScenes.ts`), development only like the
  others. It imports no Lucide (`ui/icons`): C2.1's new test forbids that outside `Icon.tsx`. It leaves `Icon.tsx`,
  `Symbol*`, `icons.ts` and the `symbols` map to C2.1.
- **The lead writes in ops/:** the PlanArt, GasMark and spot rows of `IMAGE-POLICY.md`, and `MOTION-HAPTICS.md` section 4.

## Added before round 3 (26 Dec 2026; the scouts read e72a30b8, before rounds 1 and 2: find every line by its quoted text)
- **All three units:** `rowFill`, never `flex: 1`, on a child whose flex changes with the text size; capped text names itself
  in the Large Content Viewer; icons only through `Icon` (`tests/icon-family.test.ts`: sizes 16, 20, 24, 28; one chevron). The
  name `owed` and clinical.tsx's `symbols` are gone (C2.1).
- **Order:** C2.2 (kit) and C2.P (screen papercuts) at the same time; C2.3 after both are merged.

### C2.2 (kit only)
- Also takes: S-855 items 1 and 3, S-860 item 4 and the button half of item 2, S-862 items 1 and 7 (controls), S-866 items 7
  and 18 (the native sheet's footer cap gains the Large Content Viewer and the guard sees it), papercuts 1 and 4.
- The brief's risk 1: option (b), one new token `secondaryFill`, for buttons only. Risk 8: no tick on a chosen chip.
- The filled Crisis on the native sheet keeps its size and look. No Crisis control changes place, size or words.
- The search glyph now grows with the text, so the placeholder has about 20 pt less: cap the placeholder to its room.
- Leaves to C2.P: `CaseSections.tsx`, `CaptureSheet.tsx`, `CaseEditorSheet.tsx` (except the footer cap's context), `or/index.tsx`,
  `CaseCard.tsx`, `FactLine.tsx`, `weekly-review.tsx`, and the row layout of `TodoItem.tsx` (C2.2 changes only its line colour).

### C2.P (screen papercuts, no kit change)
- Papercuts 3, 6, 7, 11, 12, 13, 14, 15, 17, 18, 19 and 20 of `ops/audits/papercuts-c2r.md`; S-855 items 4 and 6; S-866 items 1, 5
  and 12; S-853's two teals on `weekly-review.tsx`. One that cannot be done without a kit file goes back with the reason.
- No clinical word changes. On the drug page only the line breaks change (papercut 12). Crisis keeps its place on OR.
  One addition, made after the round 3 read: where "/ word" does not fit one line at the largest text (Epinephrine's
  "resuscitation", Glycopyrrolate's "anticholinergic") the slash is left out at the line's end, as the dot between two facts
  is; with it the word would break in two. No word goes, and VoiceOver reads the line as written.
- 3, after the native check: on a window under 700 pt high (an SE) the Next line keeps two lines above the default size and in
  glove mode; a third put the foot of Today's Crisis chip under the tab bar.
- 14: do not scroll on the first focus when the field is already in view above the keyboard; the field-in-view and
  keyboard-reveal tests keep their arithmetic.

### C2.3 (after both)
- Also takes: papercut 16 (S-866 item 6: a Panel whose body is `PanelRows` has no extra space above its first row), S-859 item 1,
  S-860 item 14, S-862 item 7 (separators), S-144.
- An error notice draws its own mark, not the caution circle: a new name `error` (`exclamationmark.octagon`, Lucide's octagon
  alert) in rose, so an error and a caution differ by shape too (OR-dim gives both one fill).
- Toned Cards: the bar leaves slate only (the brief's step 6). Crisis routes keep today's notice, bar included, through the
  context of step 3.
- S-134 stays open for C4.2.

## Added in round 4 (26 Dec 2026)

### C2.5, in two halves
- **c2-5a** (49d747dc) is what needs no phone: the pure item list, the fall-backs, S-122, the dark bar colours. **c2-5b** is what a
  simulator judges: the clear ground, the scroll edges, Back, the tab bar, the appearance sync, and the join. `NATIVE_BAR_ITEMS`
  is committed on only if the native check passes on iOS 26.2 and 27.2.
- Fall-backs of `barItems`: glove, OR-dim, increased contrast, Reduce Transparency. No overflow menu in a bar (the case menu is C5).
- Measured on a throwaway probe (Gas SE and iPhone 17 Pro on 26.2, iPhone 18 Pro Max on 27.2):
  - Scroll edges are `hard`, top and bottom. `soft` leaves dose text readable behind the title. Crisis in dark while scrolled:
    soft 8.0 to 9.2:1, hard 9.1 to 9.3:1 (SE).
    **Changed in the build (c56233fc), because iOS 26 keeps the old glass behind a hard edge after light and dark change:** the
    top edge is soft until the first drag in each appearance, then hard, and the system's own under a solid bar; the bottom edge
    is soft for 400 ms, then hard, under every bar. The rule and its reasons: `expo/components/ui/useBarEdge.ts`.
  - With a clear bar the page rests at minus the bar's height (SE 74, Pro and Pro Max 116), so every offset that assumes 0 changes.
  - Items chosen from `openedOn` alone gave Today a second Crisis while a page was pushed over it. Today's React bar does not
    (3 of 3). A page that is not in front must never change its items.
  - Crisis tapped during a pop: at normal speed 6 of 7 fired and 1 was lost, cause not found; in slow motion 3 of 3 fired.
    Today's React bar lost 5 of 7, and 3 of 3 more with every touch logged: the touch never reaches Gas's code (S-873). So the
    native bar is the better one here; count both again on the final build.
  - Ten cold starts with SF Symbol tab icons: labels whole in all ten. The old rate was 1 cut in 19, so this proves little.
  - The home indicator is missing from simulator pictures of Apple's Settings too (S-851): not Gas.
- Tab icons: Today `sun.max`, OR `waveform.path.ecg.rectangle`, Log `doc.text`, filled when chosen. On the owner's look list.
- A tab root never shows the system Back (S-838). The registry's module lookup stays; the runtime string is what keeps
  this JavaScript off older binaries.

### C2.6
- The kit Skeleton draws at once, so Today needs no change. White-frame reader: every encoded frame, over 20% near-white
  pixels counts. On the development app: light 178 of 178, dark 0 of 164. The close test needs a Release app.

### C2.7 (three mock-ups and a judge, `scratch/ultracode/c2/variants` on the Mac)
- Built on the hierarchy version. Departures from the letter of plan 3.1, accepted: the FlowBar's empty track is its own colour
  (`raised` is 1.09:1 on the light page); heading and whole counts are quiet; a section's tube is a fixed 48 pt beside its header, as
  a tube as tall as the open list put the bead off the SE's screen.
- An empty Plan has one panel that holds the drawing and Start a case. "Edit list" is drawn as "Edit"; its spoken name stays.

## Changed at the end (27 Dec 2026)

- **The system's bar items are off** (`NATIVE_BAR_ITEMS` false, 81dec41f). This replaces the C2.5 points above on the clear
  ground, the scroll edges and the native bar being "the better one here". Every iPhone has the solid bar with Gas's own controls.
  Reason: on iOS 26.2 a bar's glass can keep its look from before a change of light and dark. Four ways in were found, one after
  another, with Crisis between 1.4 and 2.3:1; and a soft top edge lets part of a dose be read beside the title. Row S-878.
- **No page edge is sent under a solid bar.** The hard bottom edge left the tab bar in its old look on the SE and 17 Pro (chosen
  label 1.1 to 1.2:1), which `main` does not do. The cost: a page's text shows faintly behind the tab bar at rest, as on `main`.
- To switch the items on again: neither fault can happen on any iOS they are drawn on, measured with real drags, on Plan with the
  dark Start a case card under the bar, at the end of a page, on a short page, and in Increase Contrast.
