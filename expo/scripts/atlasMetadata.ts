/**
 * H-35b. Limit stills to a small distribution profile before accepting new
 * hashes. A container check cannot detect markings or identities in pixels.
 * Never echo an unknown field or an embedded value in a failure.
 */
const JFIF = Buffer.from("JFIF\0", "ascii");
const PNG = Buffer.from("89504e470d0a1a0a", "hex");

function reject(reason: string): never {
  throw Error("Atlas export rejected: " + reason);
}

// Permit only baseline/progressive JPEG syntax and a thumbnail-free JFIF
// header. Skip length-delimited tables, never search inside them for tags.
function jpeg(data: Buffer) {
  if (data[0] !== 0xff || data[1] !== 0xd8) reject("expected JPEG");
  let pos = 2;
  let inScan = false;
  let frame = false;
  let scanned = false;
  while (pos < data.length) {
    if (inScan) {
      pos = data.indexOf(0xff, pos);
      if (pos < 0) reject("unfinished scan");
    }
    const start = pos;
    if (data[pos] !== 0xff) reject("missing marker");
    while (data[pos] === 0xff) pos++;
    const code = data[pos++];
    // Entropy data escapes FF as FF00. Restart markers also stay in scan.
    if (inScan && (code === 0 || (code >= 0xd0 && code <= 0xd7))) continue;
    inScan = false;
    if (code === 0xd9) {
      if (!scanned || pos !== data.length) reject("invalid end or trailer");
      return;
    }
    if (pos + 2 > data.length) reject("truncated marker");
    const len = data.readUInt16BE(pos);
    if (len < 2 || pos + len > data.length) reject("invalid segment size");
    switch (code) {
      case 0xe0:
        if (
          start !== 2 ||
          len !== 16 ||
          !data.subarray(pos + 2, pos + 7).equals(JFIF) ||
          data.readUInt16BE(pos + 14) !== 0
        )
          reject("unexpected application data or thumbnail");
        break;
      case 0xc0:
      case 0xc2:
        if (frame) reject("multiple frames");
        frame = true;
        break;
      case 0xda:
        if (!frame) reject("scan before frame");
        scanned = inScan = true;
        break;
      case 0xc4: // Huffman tables
      case 0xdb: // quantization tables
      case 0xdd: // restart interval
        break;
      default:
        reject("metadata or unsupported JPEG marker");
    }
    pos += len;
  }
  reject("missing end marker");
}

// Byte-exact chunk types. Text, Exif, profiles, timestamps and arbitrary
// ancillary chunks are outside the profile. The decoder still checks pixels.
function png(data: Buffer) {
  if (!data.subarray(0, 8).equals(PNG)) reject("expected PNG");
  let pixels = false;
  for (let pos = 8; pos + 12 <= data.length;) {
    const len = data.readUInt32BE(pos);
    const kind = data.toString("latin1", pos + 4, pos + 8);
    const end = pos + len + 12;
    if (end > data.length) reject("truncated PNG chunk");
    if (pos === 8) {
      if (kind !== "IHDR" || len !== 13) reject("invalid PNG header");
    } else if (kind === "IEND") {
      if (!pixels || len || end !== data.length)
        reject("invalid end or trailer");
      return;
    } else if (kind === "IDAT") {
      if (len) pixels = true;
    } else if (pixels || (kind !== "PLTE" && kind !== "tRNS")) {
      reject("metadata or unsupported PNG chunk");
    }
    pos = end;
  }
  reject("missing PNG end");
}

export function checkAtlasMetadata(file: string, data: Buffer) {
  if (file.endsWith(".jpg")) return jpeg(data);
  if (file.endsWith(".png")) return png(data);
  reject("expected a .jpg or .png distribution copy");
}
