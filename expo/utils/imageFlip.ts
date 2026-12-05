/**
 * H-29: left/right flip for block images, so a block on the patient's other side can be read in the same orientation.
 * A horizontal mirror (scaleX −1); any text burned into an image reads backwards, so the page says so when mirrored.
 */
export const SIDE_OPTIONS = ["As imaged", "Mirrored"] as const;
export type Side = (typeof SIDE_OPTIONS)[number];

export function flipTransform(side: Side): { scaleX: number }[] {
  return side === "Mirrored" ? [{ scaleX: -1 }] : [];
}

export function flipLabel(label: string, side: Side) {
  return side === "Mirrored" ? `${label} Shown mirrored left to right.` : label;
}

export const MIRROR_NOTE =
  "Mirrored left to right: printed labels read backwards, and left and right in the captions refer to the original image.";
