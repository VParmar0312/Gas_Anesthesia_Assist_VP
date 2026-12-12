/** From expo: node --import tsx scripts/measureAtlas.ts [--write] */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { blockImageFiles } from "../content/blockImages";
import { inventory, inventoryPath } from "./atlasInventory";

async function main() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    const dimensions = new Map<string, string>();
    for (const { file } of blockImageFiles) {
      const bytes = readFileSync(join(__dirname, "..", file));
      const size = await page.evaluate(
        async (url) => {
          const img = new Image();
          img.src = url;
          await img.decode();
          return img.naturalWidth + "x" + img.naturalHeight;
        },
        "data:image/" +
          (file.endsWith(".png") ? "png" : "jpeg") +
          ";base64," +
          bytes.toString("base64"),
      );
      dimensions.set(file, size);
    }
    const report = inventory(dimensions);
    const write = process.argv.includes("--write");
    if (write) writeFileSync(inventoryPath, report);
    else if (readFileSync(inventoryPath, "utf8") !== report)
      throw Error(
        "Atlas inventory differs. Review changes before regenerating.",
      );
    console.log(
      `${write ? "Wrote" : "Verified"} ${dimensions.size} offline atlas assets.`,
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
