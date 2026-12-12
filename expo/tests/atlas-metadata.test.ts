import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { blockImageFiles } from "../content/blockImages";
import { checkAtlasMetadata } from "../scripts/atlasMetadata";

const jpg = readFileSync(
  join(
    __dirname,
    "..",
    blockImageFiles.find((i) => i.file.endsWith(".jpg"))!.file,
  ),
);
function insert(data: Buffer, pos: number, extra: Buffer) {
  return Buffer.concat([data.subarray(0, pos), extra, data.subarray(pos)]);
}

test("H-35b: reject JPEG metadata before, between and after progressive scans without logging the payload", () => {
  checkAtlasMetadata("a.jpg", jpg);
  const sos = Buffer.from([0xff, 0xda]);
  const second = jpg.indexOf(sos, jpg.indexOf(sos) + 2);
  assert.ok(second > 20);
  const msg = Buffer.from("synthetic-test-value");
  for (const at of [20, second, jpg.length - 2]) {
    for (const marker of [0xe1, 0xe2, 0xed, 0xfe]) {
      const segment = Buffer.concat([
        Buffer.from([0xff, marker, 0, msg.length + 2]),
        msg,
      ]);
      assert.throws(
        () => checkAtlasMetadata("a.jpg", insert(jpg, at, segment)),
        {
          message: "Atlas export rejected: metadata or unsupported JPEG marker",
        },
      );
    }
  }
});

test("H-35b: reject extra frames, trailers, thumbnails, truncation and mismatched formats", () => {
  const thumb = Buffer.from(jpg);
  thumb[18] = thumb[19] = 1;
  for (const bytes of [
    thumb,
    Buffer.concat([jpg, jpg]),
    jpg.subarray(0, -2),
    insert(jpg, 20, Buffer.from([0xff, 0xc4, 0, 1])),
    insert(jpg, 20, Buffer.from([0xff, 0xc0, 0, 2])),
    jpg.subarray(0, 11),
    Buffer.from([0xff, 0xd8, 0xff]),
  ])
    assert.throws(
      () => checkAtlasMetadata("a.jpg", bytes),
      /Atlas export rejected/,
    );
  assert.throws(() => checkAtlasMetadata("a.png", jpg), /expected PNG/);
  assert.throws(() => checkAtlasMetadata("a.gif", jpg), /distribution copy/);
});

test("H-35b: reject PNG text, EXIF, timestamps, unknown ancillary chunks and trailers", () => {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  checkAtlasMetadata("a.png", png);
  for (const name of ["tEXt", "zTXt", "iTXt", "eXIf", "tIME", "iCCP", "aaAA"]) {
    const chunk = Buffer.alloc(13);
    chunk.writeUInt32BE(1, 0);
    chunk.write(name, 4);
    for (const offset of [33, png.length - 12])
      assert.throws(
        () => checkAtlasMetadata("a.png", insert(png, offset, chunk)),
        /metadata or unsupported PNG chunk/,
      );
  }
  for (const bytes of [png.subarray(0, -1), Buffer.concat([png, png])])
    assert.throws(
      () => checkAtlasMetadata("a.png", bytes),
      /Atlas export rejected/,
    );
});
