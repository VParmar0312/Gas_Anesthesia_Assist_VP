# Gas icon: model choice and prompts (concept A, the breathing bag)

**For:** the owner, generating candidates (D-64). **Rows:** K-38, then K-39 (layers), K-40 (swap in the 2.0 build, D-65), K-43
(icons a resident can choose).

## Which model

| | Gemini (Nano Banana Pro, in the Gemini app or AI Studio) | GPT (image generation in ChatGPT) |
|---|---|---|
| Use it for | **The main candidates.** Material and light (soft silicone, satin sheen, studio softbox), and editing by conversation ("same bag, tilt it less, make the teal deeper") without starting over | **The foreground cut-out.** Asking for the object alone on a transparent background, and a second opinion on the look |
| Watch for | An invisible SynthID watermark on every image (fine for an icon; don't remove it) | Drifts more between edits; regenerate rather than edit many times |

**Recommendation:** start in **Gemini with Nano Banana Pro**. Make 8–12 candidates from prompt 1, refine the best two
with prompts 2–3, then make the foreground-only version (prompt 4) in either tool. Model names change quickly:
if neither name is offered, use the strongest image model the app lists. Both providers' terms on who owns the output
are **[UNSOURCED here]**: read them before choosing a final, because D-10 needs the licence recorded.

## Prompt 1: the candidates (1:1, highest resolution offered)

> A single object, centred, filling about 70% of a square frame: a plump, slightly over-inflated anesthesia breathing
> bag (reservoir bag) with toy-like proportions, like a small soft balloon. It is made of smooth matte teal silicone
> with a gentle satin sheen, colour close to #00968C, shading to #006D66 in the shadows. At the top is a short, rounded
> neck with a few soft corrugated ridges, ending in a simple rounded collar. No tubes, no machine, no valves, no labels.
> The bag is tilted about 12 degrees to the right. Lit by one large studio softbox from the upper left, with a soft fill
> from the right; a faint contact shadow under the bag only. Background: a smooth gradient from deep ink (#0A161E) at
> the bottom to dark teal (#003C3A) at the top, no texture, no vignette. Style: a premium 3D product render with
> clay-like softness, playful and tactile, simple silhouette, crisp edges. No text, no letters, no logo, no glow, no
> halo, no reflections of a room.

## Prompt 2: refine (send to the same chat with the best image)

> Keep this exact bag, material, colour and background. Change only: make the silhouette slightly rounder and the neck
> shorter, so it still reads clearly when the image is shown at 40 pixels. Keep the edges crisp.

Other one-change edits worth trying: "make the teal a little brighter and more saturated"; "reduce the tilt to 6
degrees"; "make the sheen softer, less like plastic"; "make it look a little more inflated and playful".

## Prompt 3: dark and tinted check

> Same bag and lighting on a near-black background (#06090C), slightly more subdued, no other change.

> Same bag rendered in a single neutral grey tone on a light grey background, shapes and shading unchanged.

The shapes must stay identical across the three (Apple: keep features consistent across appearances).

## Prompt 4: foreground layer (for Icon Composer)

> The same bag alone on a fully transparent background (or plain pure white if transparency isn't available), no
> shadow, no background, centred, the bag filling 80% of a square 1024×1024 image, edges crisp and not feathered.

## How to pick (do this before sending the files)

1. Put each candidate at 1024, 120, 60 and 40 px beside other icons on your Home Screen (AirDrop to the phone and
   look at the small sizes zoomed out in Photos, or use the boards a session makes in K-38).
2. Fill the bag shape black: does the silhouette alone still say "bag"? If not, drop it.
3. Reject any candidate with text, a glow or halo, tubes, a machine, or a cylinder colour code.
4. Send the pick (full size, plus the prompt 3 and 4 versions) as a GitHub "App feedback" issue or in chat, with the
   tool and date, so a session can build the layers (K-39) and swap the icon for the 2.0 build (K-40).

## More styles to explore (added run 136, owner request)

Each keeps the same rules: one object, centred, simple silhouette that reads at 40 px, no text, no tubes or machine,
no glow or halo, no medical-gas colour code. Swap the object line to try concepts B–D (packet 028) in any style. These
also feed the alternate icons a resident can choose in the app (row K-43).

**S1 · Soft vinyl toy.** "A plump anesthesia breathing bag as a glossy soft-vinyl designer toy, like a collectible
figure: rounded, slightly squashed, thick smooth surfaces, a tiny highlight on the top curve. Teal (#00968C) body,
warm cream collar. Pastel peach background, flat, no texture. Soft studio light, faint contact shadow. Centred, square,
no text."

**S2 · Liquid glass.** "A breathing bag made of thick clear glass with a teal liquid swirling inside it, soft caustic
light on the ground, rounded edges, refraction visible through the glass. Off-white background. Minimal, premium,
centred, square, no text." (Pairs well with Apple's Liquid Glass layers; keep it simple.)

**S3 · Claymation.** "A hand-made plasticine breathing bag, teal clay with visible soft fingerprints and slightly
uneven ridges on the neck, playful and imperfect, on a mustard-yellow background. Warm light from the upper left,
stop-motion look, centred, square, no text."

**S4 · Inflatable pool toy.** "A breathing bag as a shiny inflatable pool toy: glossy teal PVC with visible seams and
a small valve stub, slightly wrinkled where it is under-inflated, bright summer light, pale aqua background. Fun,
centred, square, no text."

**S5 · Knitted.** "A breathing bag knitted from chunky teal wool, the corrugated neck in ribbed stitch, cosy and
tactile, on a soft grey felt background, gentle window light. Centred, square, no text."

**S6 · Chrome and enamel.** "A small breathing bag made of polished chrome with a deep teal enamel band around its
middle, like a luxury desk object, reflecting a soft gradient studio (no visible room), on a near-black background.
Sleek, premium, centred, square, no text."

**S7 · Gummy candy.** "A translucent teal gummy candy in the shape of a breathing bag, sugar-dusted, light glowing
through it, on a pale pink background, macro food-photography look with shallow depth of field. Playful, centred,
square, no text."

**S8 · Night mode (any style above).** "Same object and material, on a deep navy-to-black background (#06090C to
#0A161E), lit by one cool rim light from behind and a soft key light, slightly more subdued colours." Use it to make
the dark variant of whichever style you like.

**S9 · Minimal vector (for tinted and small sizes).** "A flat, bold vector icon of a breathing bag: one rounded
teardrop shape with three short horizontal ridges at the neck, solid teal on white, no gradients, no outline, centred,
square." A session can trace this into the clear and tinted layers.

## Rules (Apple's app-icon page, read 13 December 2026)

https://developer.apple.com/design/human-interface-guidelines/app-icons

- Square layers of 1024 × 1024 px, not masked: the system rounds the corners. Layers from Icon Composer are preferred to one flat picture.
- An illustration, not a photo; one simple idea; no text, no thin lines. The system adds the glow and shadow, so paint none.
- Default, dark, clear and tinted versions keep the same shapes. Color spaces: sRGB, Display P3, Gray Gamma 2.2.
- Gas's own: no gas-cylinder color code, no brand's machine or trade dress, no ECG line, no syringe.

## Other concepts (use them in any style above)

- **B, capnogram in glass:** "App icon, square: a single capnography waveform breath extruded into a thick rounded ribbon of translucent teal
  glass, floating, soft caustics, warm off-white background, no text, no grid, 3D render, minimal."
- **C, vapor sphere:** "App icon, square: a small glass sphere with a brushed steel cap, a swirl of teal vapour sealed inside, soft studio
  light, off-white background, no text, 3D render, minimal, premium."
- **D, tiny cylinder:** "App icon, square: a chubby toy-scale gas cylinder with a polished chrome valve, matte teal body, no labels, no text,
  soft studio light, warm grey background, 3D render, playful, premium." Before use, check that its color means no gas in the US color standard.

## The steps (rows K-38 to K-40)

1. **Before a picture is called "Original (Gas)":** the picture tool's terms must give the owner the rights. Record maker, tool, date and license.
2. **K-38, boards:** each candidate at 1024, 180, 120, 87, 60 and 40 px on a light and a dark Home Screen mock-up beside grey placeholders, plus
   tinted. Save as `ops/design/icon/board-<A–D>.png` with a `README.md` beside them that holds the record of step 1. The owner picks.
3. **K-39, layers:** a foreground with sharp edges and a background, 1024 px PNG each, checked in Icon Composer in every appearance.
4. **K-40, swap:** the flat route overwrites `expo/assets/images/icon.png` (RGB, no transparency); the Android and splash pictures only if the owner
   wants. The layered route (`.icon`) needs an `app.json` line and a read of Expo SDK 58's docs first [unsourced]. Run
   `tests/image-licences.test.ts` (`APP_ICON_FILES`).
