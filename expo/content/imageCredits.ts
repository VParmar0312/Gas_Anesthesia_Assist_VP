/**
 * H-02, D-10: one record per image shipped in the app, other than Gas's own app icons. Policy: ops/design/IMAGE-POLICY.md.
 * tests/image-licences.test.ts fails if an image file has no record, a record names a licence outside ALLOWED_LICENCES,
 * a third-party record lacks author or source, or a source is on BARRED_SOURCES.
 */
export const ALLOWED_LICENCES = [
  "Original (Gas)",
  "CC0 1.0",
  "Public domain",
  "CC BY 4.0",
  "CC BY 3.0",
  "CC BY-SA 4.0",
  "CC BY-SA 3.0",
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
};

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

export const imageCredits: ImageCredit[] = [];

/** TASL attribution line: title, author, source, licence, changes. */
export function attribution(c: ImageCredit) {
  if (c.licence === "Original (Gas)")
    return `${c.title}: original image by ${c.author}.`;
  const changes = c.changes === "none" ? "" : ` Changes: ${c.changes}.`;
  return `${c.title} by ${c.author} (${c.sourceUrl}), ${c.licence}.${changes}`;
}
