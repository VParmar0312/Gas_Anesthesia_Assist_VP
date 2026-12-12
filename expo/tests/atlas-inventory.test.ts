import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inventory, inventoryPath } from "../scripts/atlasInventory";
import { blockImages } from "../content/blockImages";

const report = readFileSync(inventoryPath, "utf8");
const dimensions = new Map(
  report
    .trimEnd()
    .split("\n")
    .slice(1)
    .map((line) => {
      const [file, size] = line.split("\t");
      return [file, size] as const;
    }),
);

test("H-35a: shipped bytes and scan pairs still match the offline credit inventory", () => {
  assert.equal(
    inventory(dimensions),
    report,
    "Review the changed asset and credit before refreshing the inventory",
  );
  const map = readFileSync(
    join(__dirname, "../features/blockImageFiles.ts"),
    "utf8",
  );
  const ratios = new Map(
    Array.from(map.matchAll(/"([^"]+)": ([0-9.]+),/g), (m) => [
      m[1],
      Number(m[2]),
    ]),
  );
  assert.equal(ratios.size, dimensions.size);
  for (const [file, size] of dimensions) {
    const [w, h] = size.split("x").map(Number);
    assert.ok(Math.abs(ratios.get(file)! - w / h) <= 0.000051, file);
  }
});

test("H-35a: refuse misaligned dimensions before writing a new inventory", () => {
  const plain = blockImages
    .flatMap((b) => b.scans)
    .find((s) => s.plain)!.plain!;
  assert.throws(
    () => inventory(new Map(dimensions).set(plain, "3x2")),
    /Mismatched scan dimensions/,
  );
});
