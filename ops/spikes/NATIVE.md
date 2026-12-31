# What the simulator trials of the native parts showed

For the units not built yet: C10.6, C11.0 to C11.3, C12.1, C12.3, and the iOS 18 steps (row S-840). Run on 24 and 25 December 2026 on
simulators, most of it in Debug builds: iPhone SE and iPhone 17 Pro (iOS 26.2), iPhone 18 Pro Max (iOS 27.2). A second agent read the
evidence of each trial and its corrections are in the text; the iOS 27.2 part of the quick actions had no second reader. Synthetic data
only. Trials whose unit is built (bars, sheets, engine, glass, menus, digits) are in git: `git show df2e1db4:ops/spikes/c0b/<S1..S13>.md`.
Code to start from: `ops/spikes/code/`. **No simulator closes a phone step.**

| Trial | Unit | Verdict |
|---|---|---|
| S7 widgets, Live Activity | C11.0 to C11.2 | go with conditions; no titles in 2.0 |
| S8 share a note into Gas | C12.3 | go with conditions; stays switched off until its gates pass |
| S9 quick actions, reading the OR board | C11, C12.1 | go with conditions |
| S10 recap picture | C10.6 | go |
| S11 App Intents | C11.3 | go with conditions |
| S13 long lists | C6.1, C8.1, C13.4 | no-go for a virtual list as planned (row S-831) |

## Widgets and the Live Activity (S7)

**Install**
- `npx expo install expo-widgets -- --save-exact` (58.0.35 was tried; it brings `@expo/ui`). Without `--save-exact` npm saves `^`.
  Check with `CI=1 npx expo install --check`; without `CI=1` it offers to change `package.json`.
- Leave `bundleIdentifier` and `groupIdentifier` unset; give the Live Activity no entry in `widgets[]`; do not add `ios.appleTeamId`.
- A layout named in `initialLayout` must exist before the build: the Xcode phase imports it. Everything a layout uses is declared inside its
  function; the Babel plugin keeps only the function's body.
- The plugin writes the target `ExpoWidgetsTarget`, both entitlements, `NSSupportsLiveActivities` and a second Podfile target. Do not
  write them by hand.
- The build passed without the patch for expo/expo issue 54914 (pull request 54915). `prebuild`'s own `pod install` failed on a CocoaPods
  locale error and passed when run again with `LANG` set.
- Extension 15,340 KB in Debug; the two bundle scripts take about 5 s. `codesign` prints no entitlements for a simulator build: read
  the section `__TEXT,__entitlements`.
- With an extension present the web export must name no `ExpoWidgets` or `ExpoUI` module; the text `ExpoWidgetsTarget` in the config is no fault.

**Guard.** On a build without the module the app says "available: false" and Today opens. The guard's failing side was not shown (Metro had
cached the file), and its source check does not see a `require()` of `@expo/ui`.

**What it does**
- Widgets are in the gallery before Gas has run. One without `initialLayout` is an empty grey tile until its first snapshot.
- Timeline entries changed on time at 5 and 10 minutes.
- **Everything put in a timeline lies in clear text in the App Group.** A title was found in 3 of 3 entries and one entry stayed after the
  widgets were removed. The privacy mark hid the title only when hiding was forced. So the snapshot holds counts only, and Erase clears the group.
- Live Activity on iOS 26.2: the first `start()` holds the JavaScript thread for 193 ms (17 Pro) and 207 ms (SE), later ones 6 to 32 ms. Call
  it after the "In room" motion, inside try/catch. Pass a stale date with every update. "Stale" showed 14 to 30 s after the 2 minutes set.
  One update and one wait were seen per phone.
- With Live Activities switched off, `start()` fails with "Live Activities are not supported on this device" and nothing crashes.
- The three links (banner, its button, island) have no picture as proof: run them again.
- iOS asks "Allow Live Activities" under the first banner.

**Look, to mend:** the compact island stretches across the top with a timer text; "In room" is cut in the expanded form; the banner's timer is
left-aligned; `colorScheme` says "light" on a dark banner; the round Lock Screen form is cut; the gallery shows the first entry.
`simctl io screenshot` does not show the island or the lock-screen banner.

**Open:** iOS 18, the minimal island form, StandBy, a Release build, hiding on a phone locked with a passcode, VoiceOver, 8 hours, Watch, reading
before the first unlock.

## Share a note into Gas (S8)

**`expo-sharing` 58.0.25 cannot be used as shipped:** it writes the whole shared text into the App Group's preferences file, and its extension
crashes on Gas's two URL schemes (`MainTargetUrlScheme` must be one string; expo/expo issue 53496, open on 24 December). `share-in.config.ts`
answers both:
- The text goes to one file, `<App Group>/Library/Caches/expo-sharing/<UUID>/gas-share-in.txt`, written with complete protection. The preferences
  hold its address only (376 bytes). If the write fails the share is dropped; nothing falls back to preferences.
- The extension sees one scheme; the app keeps both. Do not put `"expo-sharing"` in `plugins` of `app.json`: it runs in `app.config.ts`, after the
  bundle ID is final. The function that patches the Swift template is registered before the sharing plugin, because the last one added runs first.
- `withUniqueGroupFileRefs` is needed when `expo-widgets` is there too: Xcode 27 refuses a file that is in two groups (issue 52987).
- Accept text only (`activationRule: { supportsText: true }`). The default also takes a web link. A Safari page then cannot be shared to Gas.
- The sheet shows the target's name; the patch writes "Gas" into the extension's `Info.plist`. In the trial it read "Gas (dev)".
- Importing `expo-sharing` throws in a build without the module. The app reads and deletes the file with `expo-file-system`.

**Seen:** 7 of 7 shares read back equal; the file is gone after Take; no preferences file held the text. A share while Gas was open arrived (4
pictured). **From a killed app it did not:** the development launcher opened, then "Page not found"; the cause was not found.

**Gates before it is switched on (row S-837):**
1. A Release build lands on `/expo-sharing` from a killed app on iOS 26 and 27. If not, no share-in.
2. The owner's phone shows `NSFileProtectionComplete` on the file, and a share while locked fails closed.
3. The reader takes every waiting file: two shares without a Take leave two files, and the preferences name only the newer.
4. The package's own text path and the key `gas.spike.s8.mode` are not in the build.
5. Clear at launch: an untaken file survives a kill, and the package removes old files (24 hours) only at the next share.

**Outside Gas's control (row S-841):** Apple's share sheet wrote the shared text to the simulator's system log (42 lines on 26.2, 35 on 27.2),
also when Gas shares out. iOS 27.2 kept transcripts of text shared from Reminders. The preferences file on disk lags 12 to 35 s on 27.2.

## Quick actions and reading the OR board (S9)

- **Quick actions.** Chosen while Gas is not running, the action arrives through the scene (`performActionFor`); the launch options are empty. 8 of
  8 on iOS 26.2 (302 to 737 ms after launch), 4 of 4 on 27.2 (299 to 360 ms, one 1,767 ms not explained). While Gas runs: one navigation. Never
  delivered twice. The action waited 1.4 to 2.5 s for the JavaScript in the development build.
- Static items stand in `app.json`, `ios.infoPlist.UIApplicationShortcutItems` (type, title, `UIApplicationShortcutItemIconSymbolName`). Tried: Start
  a case, Crisis, To finish, Search.
- **Board.** Vision, `.accurate`, read 4 of 4 lines of the invented board. Runs 2 and 3: 680 to 770 ms on 26.2, about 495 ms on 27.2 (limit 1,500).
  No picture was written to disk. The first reading of each process leaves Metal shader files in `com.apple.metal`: the test that watches for
  files must allow those by name.
- The board's title was read as a line too (5 lines from 4): C12.1 must leave it out.
- A check that looks for a probe text in the bundle must not have that text in a comment.

**Open:** a quick action to a private page under the app lock, the document camera, iOS 18, a phone, a Release cold start.

## The recap picture (S10)

`react-native-svg` 15.16.0 makes it; `react-native-view-shot` is not needed. Lay the `Svg` out off screen (`left: -20000`) at
`1080 / PixelRatio.get()` by `1350 / PixelRatio.get()` points with `viewBox="0 0 1080 1350"`, and call `toDataURL(callback)`.
- 1080 × 1350 px in every run on SE and 17 Pro, light and dark, also at the largest text; 38 to 71 ms; under 90 KB.
- **Never pass the width and height options:** they are multiplied by the screen scale (2160 × 2700 on SE, 3240 × 4050 on Pro) and the art sits
  small in the corner (upstream issue 3082).
- **Call it only after the `Svg` has drawn once.** A call right after mounting was not tried, and the source gives a size of zero before the first
  drawing. Treat an empty string or a wrong size as a failure and share text instead.
- `fontFamily="ui-rounded"` changes nothing in SVG text: rounded numerals need a loaded font or drawn digits.

**Open:** iOS 18, the web, a second call on one mount, the system in dark appearance, the share sheet taking the file, and the real art and
fonts, which must be checked again for clipping.

## App Intents (S11)

`expo-app-intents` 0.5.24. The Swift files are in `expo/app-intents/`, a folder watched by Expo's inline modules, and are compiled into the app itself.
- The Xcode project names the folder, not the files: searching it for a file name finds nothing. Proof is
  `Metadata.appintents/extract.actionsdata` in the built app.
- **Cold start, iOS 26.2:** 3 of 3 on the right page, 2.37 to 2.67 s from tap to page. **iOS 27.2:** 3 of 3, 6.3 to 7.9 s; a plain launch of that
  development build takes 7.2 s. An invocation waits in the app's own preferences as plain JSON (`id`, `name`, `params`, `createdAt`).
- On a build without the module: "available: false", an empty queue, Today opens.

**Conditions for C11.3**
1. Treat `pending` and `live` alike. A cold start can give either (1 of 3 on 27.2): the package listens before it reads the queue.
2. Act once when several wait; the trial opened the page once for each.
3. Drop old ones by `createdAt`: one 28 s old was still followed.
4. An invocation carries an intent's name and ids, no free text.
5. Judge "queue empty" through the module: the file on disk lags.

**Open:** iOS 18, a private page under the app lock, a Release build, and on the phone: the spoken phrase, the Action Button, Spotlight with Gas
closed, a locked phone, VoiceOver. On iOS 27.2 the view "All Shortcuts" lists none of Gas's shortcuts while Spotlight finds them; cause unknown.

## Long lists (S13)

1,000 case rows under 36 month headers, and 457 setups. The rule was at most 40 mounted rows.

| | Web, 4× slower processor | iOS simulators |
|---|---|---|
| Core `FlatList`, sticky headers | 41 to 118 rows; stops advancing while the wheel turns | 69 to 509 rows, blank frames, the pinned header lost after a data change |
| `FlashList` 2.3.3 | mounts every row once its page is hidden (1,000) and stays there | 14 to 22 rows, no blank frame; wrong or missing header after a data change; 51 to 121 rows left after a tap on the status bar |

- `FlatList` without `stickyHeaderIndices` holds 38 to 41 rows on iOS (one run each). A recycle cap of 20 took `FlashList` from 84 to 38 rows at rest.
- The 95th-percentile frame interval said nothing: 16.7 to 16.8 ms in all 40 web runs. **Count mounted rows and time to the first row**
  (`scripts/scroll-check.js`).

## The iOS 18 steps (row S-840)

None has run: the Mac had no iOS 18 simulator. When it has one:

| Trial | Steps | Expected |
|---|---|---|
| S2 bars | A Library page at rest and scrolled about 300 pt, in light and at the largest text, with a normal and a long title; tap Crisis once | No Liquid Glass: a solid bar, plain buttons, "Crisis" whole |
| S3 sheets | Both detents by dragging; the keyboard at half height; a clean pull down closes; a dirty one asks; a link out of the sheet lands; the app switcher with the lock on hides the text | Not known whether detents behave the same |
| S5 glass | One picture of the toast in light, one in dark | The solid twin: `liquid` is false |
| S7 Live Activity | Start, update, stale, end, the three links, switched off in Settings | Not known. Issue 55264 reports a crash of the extension on iOS 17 |
| S8 share-in | The whole share, with Gas open and killed | Opening the app from the extension is the risk |
| S9, S10, S11 | One quick action cold and warm; one picture; one shortcut cold and warm | Not known |
| S6 digits, S12 launch readout, S4b menu | Digit widths with Bold Text off and on; the readout twice; the menu on a private row in the app switcher | S6 and S12: the same as on 26 |
| S4 zoom, S13 lists | None while both stay a no-go | |
