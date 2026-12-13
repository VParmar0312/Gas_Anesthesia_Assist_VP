# Packet 028 · App icon: a small, real-looking 3D object

| | |
|---|---|
| **Phase** | 2.x, or the 2.0 release build if the art is ready (GAS2-ICON-2) |
| **Size** | S for concept boards (K-38), S for the swap (K-40); the final art (K-39) depends on who makes it (GAS2-ICON-1) |
| **Recommended model tier** | Sonnet-class for boards and the swap; the final art is made by the owner's chosen maker |
| **Ledger rows** | K-38 to K-40 |

## Goal
Replace the current icon with one that looks like a small, well-made physical object: modelled 3D form, real
materials, soft studio light, a little humour. It must be the most recognisable icon on a resident's Home Screen at
40 px and follow Apple's current app icon rules.

## Why
Owner request, run 135: "an almost photorealistic/3-dimensional vibe that looks really visually distinctive and high
quality", with the realistic, 3D, playful look of the owner's example icons (an x.com post; it could not be opened
here, so this brief works from that description). Vision and concepts: `ops/v3/PLAN-INBOX/2026-12-13-claude-calendar-and-icon.md` T2.

## The current icon, as a stranger sees it
`expo/assets/images/icon.png` (1024×1024 RGB, no alpha): a glowing blue laryngoscope blade crossing an ECG trace on a
navy field. Three problems against the HIG page below: the ECG line is a thin stroke that disappears at small sizes;
the glow and highlights are painted in, which fights the effects the system now adds itself; and blade-plus-ECG is a
look many medical apps share. The app's own accent is teal, rgb(0, 109, 102); the icon is blue.

## Rules from Apple (read 13 Dec 2026)
Source: https://developer.apple.com/design/human-interface-guidelines/app-icons (change log entry 28 Oct 2026).
- iOS icons are 1024×1024 px square layers; the system masks the corners. Provide **unmasked** square layers.
- Layered icons are preferred (Icon Composer, included with Xcode): a background layer and one or more foreground
  layers. The system adds Liquid Glass effects: specular highlights, refraction, translucency. A flat PNG is also
  accepted; the system then tries to split it into foreground and background itself.
- "Prefer illustrations to photos": photos have detail that fails at small sizes and across appearances. So the 3D
  look comes from **modelled form and material**, not from a photograph.
- "Let the system handle blurring and other visual effects": no painted drop shadows between layers, bevels, glows or
  specular highlights unless tested in Icon Composer. Soft shading **inside** the object's form is fine; a halo around
  it is not.
- Simple: one core idea, a minimal number of shapes, a simple solid or gradient background, centred content, no thin
  lines or sharp corners, no text (the name already sits under the icon), no replica of Apple hardware.
- Appearances: default, dark, clear (light and dark) and tinted (light and dark). Keep the same features in each; the
  dark one is subdued, not inverted. The system generates any variant not supplied.
- Colour spaces: sRGB, Display P3, Gray Gamma 2.2.

## Concepts
| # | Concept | Silhouette | Default palette | Dark | Tinted |
|---|---|---|---|---|---|
| **A (recommended)** | **The breathing bag**: a plump, slightly over-inflated reservoir bag, toy-like, soft matte silicone with a satin sheen; the neck and a short corrugated stub at the top; tilted about 12° | One rounded teardrop | Bag teal rgb(0, 150, 140) shading to rgb(0, 109, 102); background gradient ink rgb(10, 22, 30) to deep teal rgb(0, 60, 58) | Bag keeps its teal, background near-black | Bag as a single tone, the corrugation as the second |
| B | **Capnogram in glass**: one breath of the capnography waveform (flat, steep rise, plateau, fall) extruded as a thick rounded ribbon of teal glass | A chunky square wave | Teal glass on warm off-white | Teal glass on ink | Ribbon single tone |
| C | **Vapour in a sphere**: a teal vapour swirl inside a small glass orb with a brushed steel cap | Circle with a cap | Teal vapour, clear glass, off-white ground | Glowing vapour on ink | Orb outline and swirl |
| D | **The tiny cylinder**: a chubby toy-scale gas cylinder, Gas teal body, chrome valve, no text | Rounded capsule with a valve | Teal body, chrome, warm grey ground | Teal on ink | Body and valve |

Avoid in every concept: any medical gas colour code (a green or white cylinder reads as oxygen, blue as nitrous oxide
in some systems; [UNSOURCED]: check the national gas colour standard before the final palette), a recognisable manufacturer's device (vaporizer or machine trade dress), any text or letter, an ECG
line, a syringe or needle (reads as injection and fails the "playful" brief), blood.

## Prompts for an image tool (owner's choice of tool; output is reference art, then rebuilt as layers)
Write the result's licence as "Original (Gas)" only if the tool's terms give the owner the rights; record the tool and
date in `ops/design/icon/README.md`.

- **A:** "App icon, square, centred single object: a plump over-inflated anesthesia breathing bag, toy-like proportions,
  soft matte teal silicone with a satin sheen, short corrugated neck at the top, tilted slightly, studio softbox light
  from the upper left, subtle contact shadow only, smooth dark teal to ink gradient background, no text, no logos, no
  tubes or machines, high detail in form but simple silhouette, 3D render, clay-like softness, playful, premium."
- **B:** "App icon, square: a single capnography waveform breath extruded into a thick rounded ribbon of translucent
  teal glass, floating, soft caustics, warm off-white background, no text, no grid, 3D render, minimal."
- **C:** "App icon, square: a small glass sphere with a brushed steel cap, a swirl of teal vapour sealed inside, soft
  studio light, off-white background, no text, 3D render, minimal, premium."
- **D:** "App icon, square: a chubby toy-scale gas cylinder with a polished chrome valve, matte teal body, no labels, no
  text, soft studio light, warm grey background, 3D render, playful, premium."

For each: also ask for the object alone on a transparent or flat background (to cut as the foreground layer) and a
version 15% smaller (safe margin for masking).

## Steps
1. **K-38 Concept boards.** For each concept, place the art (or a session-drawn vector stand-in, GAS2-ICON-1 (c)) into
   a board: 1024, 180, 120, 87, 60 and 40 px; on a light and a dark Home Screen mock-up beside 15 neutral placeholder
   icons (grey rounded squares, no real app's icon); and in a grey tinted version. Save as `ops/design/icon/board-<A–D>.png`
   with `ops/design/icon/README.md` (maker, tool, date, licence). The owner picks; record the pick as a decision.
2. **K-39 Final layers.** Foreground: the object, sharp edges (HIG: no feathered edges), no painted glow. Background:
   solid or two-stop gradient (Icon Composer can make it). Export 1024×1024 PNG layers (or SVG for flat shapes). In
   Icon Composer: set the default, dark, clear and tinted appearances; check the glass settings; preview at every size.
   Screenshots of all six appearances go in `ops/design/icon/`.
3. **K-40 Swap.** Flat route (no app.json change): overwrite `expo/assets/images/icon.png` with the flattened 1024×1024
   default appearance (RGB, no transparency), and `adaptive-icon.png` / `splash-icon.png` only if the owner wants them
   to match. Layered route (`.icon` file from Icon Composer): Expo's support and the `app.json` key must be checked in
   the Expo SDK 58 docs **[UNSOURCED until read]**, and any `app.json` change goes to the owner first. Either route needs
   a new TestFlight build; the bundle ID never changes. Run `tests/image-licences.test.ts` (the icon files are listed
   in `APP_ICON_FILES`).

## Acceptance tests and evidence required
- Boards exist for every concept the owner asked to see; each has a recorded maker and licence (D-10).
- The 40-px rendering is recognisable: the silhouette alone (filled black) still reads as the object; screenshot in
  the board.
- The tinted and dark appearances keep the same shapes as the default (side-by-side screenshot).
- No text, no manufacturer trade dress, no medical gas colour code (checked against the list above, written in the
  README).
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after the swap; no test weakened.
- The ledger rows record the TestFlight build number and a Home Screen screenshot from the device.

## Decisions it must respect
- D-10 (original or openly licensed art, licence recorded), D-03 (no paid alternate icons), D-05 (App Store rules)
- Bundle ID unchanged; no app.json change without the owner
