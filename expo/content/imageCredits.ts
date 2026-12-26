/**
 * H-02, D-10: one record per image shipped in the app, other than Gas's own app icons. Policy: ops/design/IMAGE-POLICY.md.
 * tests/image-licences.test.ts fails if an image file has no record, a record names a licence outside ALLOWED_LICENCES,
 * a third-party record lacks author or source, or a source is on BARRED_SOURCES.
 */
import { blockImageFiles, POCUS_ATLAS } from "./blockImages";

export const ALLOWED_LICENCES = [
  "Original (Gas)",
  "CC0 1.0",
  "Public domain",
  "CC BY 4.0",
  "CC BY 3.0",
  "CC BY-SA 4.0",
  "CC BY-SA 3.0",
  // D-40: only from NC_ALLOWED_SOURCES, and only while Gas is free (D-03).
  "CC BY-NC 4.0",
] as const;
export type Licence = (typeof ALLOWED_LICENCES)[number];

export const LICENCE_URLS: Record<Licence, string> = {
  "Original (Gas)": "",
  "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "Public domain": "",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-NC 4.0": "https://creativecommons.org/licenses/by-nc/4.0/",
};

/** D-40: the only source whose NonCommercial images Gas may ship, while it stays free with no ads (D-03). */
export const NC_ALLOWED_SOURCES = ["thepocusatlas.com"];

/** Hosts whose images Gas never uses (copyrighted atlases, textbooks, guideline algorithm figures without permission). */
export const BARRED_SOURCES = [
  "nysora.com",
  "accessanesthesiology.mhmedical.com",
  "clinicalkey.com",
  "lww.com",
  "elsevier.com",
  "heart.org",
];

/** Gas's own app icons and splash images: owned by the developer, not content images. */
export const APP_ICON_FILES = [
  "assets/images/icon.png",
  "assets/images/favicon.png",
  "assets/images/adaptive-icon.png",
  "assets/images/splash-icon.png",
];

export interface ImageCredit {
  /** Path from the expo/ folder, e.g. "assets/images/regional/interscalene-us.png". */
  file: string;
  title: string;
  /** Person or organisation to credit; "Gas" for original work. */
  author: string;
  /** Page the image came from; empty for original work. */
  sourceUrl: string;
  licence: Licence;
  /** What Gas changed: cropped, labels added, colours; "none" if unchanged. */
  changes: string;
  /** Where it appears in the app (route or entry id). */
  usedIn: string;
}

// H-03a: one record per POCUS Atlas file, generated from content/blockImages.ts so the two cannot drift apart. The
// atlas names no individual author for its still images, so the credit is the atlas itself.
const CROPPED: Record<string, string> = {
  "assets/images/regional/interscalene-probe.jpg":
    "cropped to remove a staff ID badge, resized to 900 px, converted to JPEG",
};
export const imageCredits: ImageCredit[] = blockImageFiles.map((f) => ({
  file: f.file,
  title: f.title,
  author: POCUS_ATLAS,
  sourceUrl: f.sourceUrl,
  licence: "CC BY-NC 4.0",
  changes: CROPPED[f.file] ?? "resized to 900 px, converted to JPEG",
  usedIn: `/library/${f.blockId}`,
}));

/**
 * C2.4 (H-02): the drawings made in code, which are no image files: each is Gas's own, drawn for Gas from plain shapes.
 * `name` is the export, or the spot's name. tests/state-kit.test.ts fails for one with no line here.
 */
export const drawnArt = (
  [
    ["PlanArt", "components/ui/PlanArt.tsx"],
    ["GasMark", "components/ui/GasMark.tsx"],
    ["clipboard", "components/ui/spots.tsx"],
    ["logbook", "components/ui/spots.tsx"],
    ["star", "components/ui/spots.tsx"],
    ["person", "components/ui/spots.tsx"],
    ["magnifier", "components/ui/spots.tsx"],
    ["tray", "components/ui/spots.tsx"],
  ] as const
).map(([name, file]) => ({ name, file, licence: "Original (Gas)" as const satisfies Licence }));

/** TASL attribution line: title, author, source, licence, changes. */
export function attribution(c: ImageCredit) {
  if (c.licence === "Original (Gas)")
    return `${c.title}: original image by ${c.author}.`;
  const changes = c.changes === "none" ? "" : ` Changes: ${c.changes}.`;
  return `${c.title} by ${c.author} (${c.sourceUrl}), ${c.licence}.${changes}`;
}
