/**
 * H-02, D-10: every shipped image has an allowed licence record (content/imageCredits.ts, ops/design/IMAGE-POLICY.md).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ALLOWED_LICENCES,
  APP_ICON_FILES,
  attribution,
  BARRED_SOURCES,
  imageCredits,
  ImageCredit,
  NC_ALLOWED_SOURCES,
} from "../content/imageCredits";

const root = path.join(__dirname, "..");
const IMAGE = /\.(png|jpe?g|gif|webp|svg)$/i;
const walk = (dir: string): string[] =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
        const p = path.join(dir, d.name);
        return d.isDirectory() ? walk(p) : IMAGE.test(d.name) ? [p] : [];
      })
    : [];

function matchesHost(source: string, domain: string) {
  try {
    const url = new URL(source);
    return url.protocol === "https:" && (url.hostname === domain || url.hostname.endsWith("."+domain));
  } catch {
    return false;
  }
}

const problems = (credits: ImageCredit[], files: string[]) => {
  const out: string[] = [];
  const recorded = new Set(credits.map((c) => c.file));
  for (const f of files)
    if (!APP_ICON_FILES.includes(f) && !recorded.has(f))
      out.push(`${f}: no licence record`);
  for (const c of credits) {
    if (!(ALLOWED_LICENCES as readonly string[]).includes(c.licence))
      out.push(`${c.file}: licence ${c.licence}`);
    // D-40: NonCommercial only from the one source the owner named.
    else if (
      c.licence.includes("NC") &&
      !NC_ALLOWED_SOURCES.some((h) =>
        matchesHost(c.sourceUrl, h),
      )
    )
      out.push(`${c.file}: licence ${c.licence}`);
    if (!files.includes(c.file)) out.push(`${c.file}: file missing`);
    if (
      !c.title.trim() ||
      !c.author.trim() ||
      !c.usedIn.trim() ||
      !c.changes.trim()
    )
      out.push(`${c.file}: incomplete record`);
    const thirdParty = c.licence !== "Original (Gas)";
    if (thirdParty && !/^https:\/\//.test(c.sourceUrl))
      out.push(`${c.file}: source URL`);
    if (BARRED_SOURCES.some((h) => c.sourceUrl.toLowerCase().includes(h)))
      out.push(`${c.file}: barred source`);
  }
  return out;
};

test("every image under assets/ has an allowed, complete licence record", () => {
  const files = walk(path.join(root, "assets")).map((p) =>
    path.relative(root, p).split(path.sep).join("/"),
  );
  assert.deepEqual(problems(imageCredits, files), []);
});

test("the check catches a missing record, a barred source, a non-allowed licence and an NC licence from any other source", () => {
  const ok: ImageCredit = {
    file: "assets/images/regional/x.png",
    title: "Example",
    author: "A. Author",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:X.png",
    licence: "CC BY-SA 4.0",
    changes: "labels added",
    usedIn: "/library/interscalene",
  };
  assert.deepEqual(problems([ok], [ok.file]), []);
  assert.match(
    problems([], ["assets/images/regional/y.png"])[0],
    /no licence record/,
  );
  assert.match(
    problems(
      [{ ...ok, sourceUrl: "https://www.nysora.com/x.png" }],
      [ok.file],
    )[0],
    /barred source/,
  );
  assert.match(
    problems(
      [{ ...ok, licence: "CC BY-NC 4.0" as ImageCredit["licence"] }],
      [ok.file],
    )[0],
    /licence CC BY-NC 4.0/,
  );
  assert.match(
    problems([{ ...ok, sourceUrl: "" }], [ok.file])[0],
    /source URL/,
  );
  assert.match(
    problems(
      [{ ...ok, licence: "Not a licence" as ImageCredit["licence"] }],
      [ok.file],
    )[0],
    /licence Not a licence/,
  );
  // D-40: The POCUS Atlas is the one allowed NonCommercial source.
  assert.deepEqual(
    problems(
      [
        {
          ...ok,
          licence: "CC BY-NC 4.0",
          sourceUrl: "https://www.thepocusatlas.com/brachial-plexus",
        },
      ],
      [ok.file],
    ),
    [],
  );
});

test("attribution follows title, author, source, licence and changes", () => {
  assert.equal(
    attribution({
      file: "f.png",
      title: "Brachial plexus",
      author: "A. Author",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:BP.png",
      licence: "CC BY 4.0",
      changes: "cropped",
      usedIn: "x",
    }),
    "Brachial plexus by A. Author (https://commons.wikimedia.org/wiki/File:BP.png), CC BY 4.0. Changes: cropped.",
  );
});

test("D-40: reject lookalike hostnames and malformed sources for NC images", () => {
  const c = imageCredits[0];
  for(const sourceUrl of ["https://notthepocusatlas.com/x","https://thepocusatlas.com.invalid/x","https://","http://thepocusatlas.com/x"]){
    assert.match(problems([{...c,licence:"CC BY-NC 4.0",sourceUrl}], [c.file])[0], /licence CC BY-NC/);
  }
});
