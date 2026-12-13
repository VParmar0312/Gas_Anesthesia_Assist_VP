# Gas icon: model choice and prompts (concept A, the breathing bag)

**For:** the owner, generating candidates (D-64). **Rules behind it:** packet 028 (Apple's app-icon page, read 13 Dec
2026). **Row:** K-38, then K-39 (layers) and K-40 (swap in the 2.0 build, D-65).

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
