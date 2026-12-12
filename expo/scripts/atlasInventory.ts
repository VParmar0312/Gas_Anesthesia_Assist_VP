/** H-35a. Audit only. No filesystem reads or hashes enter the mobile bundle. */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, lstatSync } from "node:fs";
import { join } from "node:path";
import { checkAtlasMetadata } from "./atlasMetadata";
import { blockImages } from "../content/blockImages";
import { imageCredits } from "../content/imageCredits";

export const inventoryPath = join(__dirname, "../../ops/audits/atlas.tsv");
export type Dimensions = Map<string, string>;

const folder = "assets/images/regional";

export function readAtlasFile(file: string) {
  if (!/^assets\/images\/regional\/[a-z0-9_-]+\.(jpg|png)$/.test(file))
    throw Error("Unexpected regional asset path");
  const path = join(__dirname, "..", file);
  if (!lstatSync(path).isFile()) throw Error("Expected a regular atlas file");
  const data = readFileSync(path);
  checkAtlasMetadata(file, data);
  return data;
}

export function inventory(dimensions: Dimensions) {
  const lines = [
    "file\tpixels\tbytes\tsha256\trole\tpaired file\troute\ttitle\tauthor\tlicence\tsource\tchanges",
  ];
  const seen = new Set<string>();
  for (const block of blockImages) {
    const add = (file: string, role: string, paired = "") => {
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
      const data = readAtlasFile(file);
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
  // Reject even an unreferenced file in the distribution directory.
  for (const entry of readdirSync(join(__dirname, "..", folder), {
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !seen.has(folder + "/" + entry.name))
      throw Error("Unlisted file or unexpected entry in the regional atlas");
  }
  return lines.join("\n") + "\n";
}
