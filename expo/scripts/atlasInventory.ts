/** H-35a. Audit only. No filesystem reads or hashes enter the mobile bundle. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { blockImages } from "../content/blockImages";
import { imageCredits } from "../content/imageCredits";

export const inventoryPath = join(__dirname, "../../ops/audits/atlas.tsv");
export type Dimensions = Map<string, string>;

export function inventory(dimensions: Dimensions) {
  const lines = [
    "file\tpixels\tbytes\tsha256\trole\tpaired file\troute\ttitle\tauthor\tlicence\tsource\tchanges",
  ];
  const seen = new Set<string>();
  for (const block of blockImages) {
    const add = (file: string, role: string, paired = "") => {
      if (!/^assets\/images\/regional\/[a-z0-9_-]+\.(jpg|png)$/.test(file))
        throw Error("Unexpected regional asset path: " + file);
      if (seen.has(file)) throw Error("Duplicate atlas file: " + file);
      seen.add(file);
      const credits = imageCredits.filter((c) => c.file === file);
      const credit = credits[0];
      if (credits.length !== 1 || credit.usedIn !== "/library/" + block.blockId)
        throw Error("Check credit: " + file);
      const size = dimensions.get(file);
      if (!size || !/^[1-9]\d*x[1-9]\d*$/.test(size))
        throw Error("Measure pixels: " + file);
      if (paired && size !== dimensions.get(paired))
        throw Error("Mismatched scan dimensions: " + file);
      const data = readFileSync(join(__dirname, "..", file));
      const row = [
        file,
        size,
        data.length,
        createHash("sha256").update(data).digest("hex"),
        role,
        paired,
        credit.usedIn,
        credit.title,
        credit.author,
        credit.licence,
        credit.sourceUrl,
        credit.changes,
      ];
      if (row.some((value) => /[\t\r\n]/.test(String(value))))
        throw Error("Invalid TSV field: " + file);
      lines.push(row.join("\t"));
    };
    for (const photo of block.area) add(photo.file, "area");
    for (const photo of block.probe) add(photo.file, "probe");
    for (const scan of block.scans) {
      if (scan.plain) add(scan.plain, "plain", scan.labeled);
      add(scan.labeled, "labeled", scan.plain);
    }
  }
  return lines.join("\n") + "\n";
}
