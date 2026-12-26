/**
 * C1.4 (T-C1.4, part of S-002): screens stop choosing sizes. A raw `size=` passed to the kit's Txt, or to WholeTxt
 * (which hands it on), is 0 in app/, features/ and components/, the v1.0.0 screens included, outside the list below,
 * where every entry says why it stays. The count rule is a tag scan (a tag may span lines and may hold `=>` in a prop),
 * so it reads what the scout's rule read (rg -U '<Txt\b[^>]*?\bsize=\{') and the tags that rule missed.
 * Source reads only; no data.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { textRoles } from "../constants/theme";
import { fileText, ROOT } from "./helpers/source";

function under(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? under(`${dir}/${e.name}`) : /\.tsx$/.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
}
/** Every route, the v1.0.0 screens too (they draw no Txt size, and stay so), every component and every feature. */
const FILES = () => ["app", "components", "features"].flatMap(under);

/**
 * Each opening tag of the named components in a source, on one line: read to the `>` that closes it, with braces and
 * strings skipped (a backslash escapes the next character) and comments left out (`//` to the line's end, `/* *\/`),
 * so an apostrophe in a comment hides nothing.
 */
function openTags(src: string, names = ["Txt", "WholeTxt"]): string[] {
  const out: string[] = [];
  const start = new RegExp(`<(?:${names.join("|")})(?![\\w.])`, "g");
  for (const m of src.matchAll(start)) {
    let depth = 0;
    let quote = "";
    let end = -1;
    let tag = m[0];
    for (let i = m.index! + m[0].length; i < src.length; i++) {
      const c = src[i];
      if (quote) {
        tag += c;
        if (c === "\\") tag += src[++i] ?? "";
        else if (c === quote) quote = "";
        continue;
      }
      if (c === "/" && src[i + 1] === "/") {
        const stop = src.indexOf("\n", i);
        i = stop < 0 ? src.length : stop - 1;
        continue;
      }
      if (c === "/" && src[i + 1] === "*") {
        const stop = src.indexOf("*/", i + 2);
        i = stop < 0 ? src.length : stop + 1;
        tag += " ";
        continue;
      }
      tag += c;
      if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) {
        end = i;
        break;
      }
    }
    if (end > 0) out.push(tag.replace(/\s+/g, " "));
  }
  return out;
}
/** A tag (as openTags gives it: no comments) that passes `size` as a prop of its own (not a word inside another prop's value). */
function passesSize(tag: string): boolean {
  let depth = 0;
  let quote = "";
  for (let i = 0; i < tag.length; i++) {
    const c = tag[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (depth === 0 && /\s/.test(c) && /^size(=|\s|\/|>)/.test(tag.slice(i + 1))) return true;
  }
  return false;
}
/** Every raw size, as "file: tag". */
const rawSizes = (files: string[], read: (f: string) => string = fileText): string[] =>
  files.flatMap((f) => openTags(read(f)).filter(passesSize).map((tag) => `${f}: ${tag}`));

/** The sizes that stay, by file and exact tag, each with its reason. A site that leaves the list fails the test too. */
const ALLOWED: Record<string, string> = {
  "app/(tabs)/or/crisis/[protocolId].tsx: <Txt size={13} muted>": "no C1 unit edits a crisis page; C9",
  "app/(tabs)/or/crisis/[protocolId].tsx: <Txt size={12} muted>": "no C1 unit edits a crisis page; C9",
  // C2.4 (T-C2.4, S-112), table procedure: was without `maxScale`; the same computed size, now capped in one column.
  "components/ui/clinical.tsx: <Txt bold size={tileTitleSize(title)} maxScale={fit}>":
    "a computed size: a Tile's title is 17 pt, or 16 pt when its longest word would not fit the tile (tileTitleSize); no role is two sizes",
  "features/AcidBase.tsx: <Txt size={22} bold>":
    "a calculator's result line, words as often as numbers (\"Acidemia\", \"PaCO₂ 40 mmHg · HCO₃⁻ 24 mmol/L\"): numeralLarge would set tabular figures and change the digits a result is drawn with; a tool's result is decided in the tools unit",
  "features/BlockImages.tsx: <Txt size={11} muted>":
    "an image credit under a block picture (two sites, one tag): at the secondary role's 13 pt the credit wraps to a second line under three of the four pictures on a block page at 375 pt (measured in this unit); no role is 11 pt",
  "features/Discovery.tsx: <Txt size={17}>":
    "17 pt regular has no role (cardTitle and numeral are 600): the row that opens a favourite list in Library; the row unit decides it (C2)",
};

test("C1.4: a raw size passed to Txt or WholeTxt in app/, features/ and components/: 0 outside the named list", () => {
  const files = FILES();
  assert.ok(files.length > 200, `files read: ${files.length}`);
  assert.ok(files.some((f) => f.startsWith("app/appstore/")) && files.some((f) => f.startsWith("app/(tabs)/")), "the v1.0.0 screens and the tab routes are read");
  const found = rawSizes(files);
  assert.deepEqual([...new Set(found)].sort(), Object.keys(ALLOWED).sort());
  // How many times each stays: seven tags in all (the image credit is written twice).
  assert.deepEqual(
    Object.keys(ALLOWED).map((site) => found.filter((hit) => hit === site).length),
    [1, 1, 1, 1, 2, 1],
  );
  assert.equal(found.length, 7);
  for (const [site, reason] of Object.entries(ALLOWED)) assert.ok(reason.length >= 30, site);
  // Route files (the close test's own words): the two crisis lines and nothing else.
  assert.deepEqual(found.filter((hit) => hit.startsWith("app/")).sort(), [
    "app/(tabs)/or/crisis/[protocolId].tsx: <Txt size={12} muted>",
    "app/(tabs)/or/crisis/[protocolId].tsx: <Txt size={13} muted>",
  ]);
  // The v1.0.0 screens draw no Txt at all.
  assert.deepEqual(files.filter((f) => f.startsWith("app/appstore/")).flatMap((f) => openTags(fileText(f))), []);
  // The scan reads the tags: more than 600 Txt and WholeTxt tags, and every swept role is one the theme has.
  const tags = files.flatMap((f) => openTags(fileText(f)));
  assert.ok(tags.length > 600, `tags read: ${tags.length}`);
  const roles = tags.flatMap((tag) => [...tag.matchAll(/\srole="(\w+)"/g)].map((m) => m[1]));
  assert.ok(roles.length > 250, `roles read: ${roles.length}`);
  assert.deepEqual([...new Set(roles)].filter((r) => !(r in textRoles)), []);
  // WholeTxt takes a role and no size, and draws it through Txt's role.
  const whole = fileText("features/log/WholeTxt.tsx").replace(/\s+/g, " ");
  assert.ok(whole.includes("<Txt role={role} maxScale={wordFitCap([children], room, textRoles[role].fontSize)} {...more}>"));
  assert.doesNotMatch(whole, /\bsize\??[=:]|TypeSize/, "no size prop");
});

test("C1.4: the scan fails on a made-up file with a raw size, however the tag is written", () => {
  const made: Record<string, string> = {
    "plain.tsx": "<Txt size={13} muted>\n  Words\n</Txt>",
    "after.tsx": "<Txt muted size={15}>Words</Txt>",
    "lines.tsx": "<Txt\n  bold\n  numberOfLines={lines && cut(lines)}\n  size={17}\n>\n  {title}\n</Txt>",
    "arrow.tsx": "<Txt onLayout={(e) => read(e)} size={13}>Words</Txt>",
    "computed.tsx": "<Txt size={big ? 17 : 16}>Words</Txt>",
    "variable.tsx": "<Txt size={size} {...more}>Words</Txt>",
    "string.tsx": '<Txt size="13">Words</Txt>',
    "whole.tsx": "<WholeTxt less={CARD} size={13} muted>\n  {line}\n</WholeTxt>",
    "two.tsx": "<View>\n  <Txt role=\"secondary\">Fine</Txt>\n  <Txt size={12}>Not</Txt>\n</View>",
    // A comment inside the tag, with an apostrophe or a quote in it, hides nothing; nor does an escaped backslash in a string.
    "linecomment.tsx": "<Txt\n  // don't cut\n  size={13}\n>\n  Words\n</Txt>",
    "blockcomment.tsx": "<Txt {/* it's */} size={13}>Words</Txt>",
    "barecomment.tsx": '<Txt /* a "quote */ muted size={13}>Words</Txt>',
    "backslash.tsx": '<Txt key={"a\\\\"} size={13}>Words</Txt>',
    // Not a raw size: a role, a size inside another prop's value, another component's size, a comment's word.
    "role.tsx": '<Txt role="secondary" muted numberOfLines={2}>Words</Txt>',
    "inside.tsx": '<Txt role="cardTitle" maxScale={fit(title, { size: 17 })}>{title}</Txt>',
    "icon.tsx": "<ChevronRight size={18} color={t.muted} />\n<Highlighted text={x} size={17} numeral />\n<TxtField size={3} />",
    "default.tsx": "<Txt>Words about size={13}</Txt>",
    "commented.tsx": '<Txt\n  // size={13} was here\n  role="secondary"\n>\n  Words\n</Txt>\n<Txt {/* size={13} */} role="body">Words</Txt>',
  };
  const found = rawSizes(Object.keys(made), (f) => made[f]);
  assert.deepEqual(found.map((hit) => hit.split(":")[0]), ["plain.tsx", "after.tsx", "lines.tsx", "arrow.tsx", "computed.tsx", "variable.tsx", "string.tsx", "whole.tsx", "two.tsx", "linecomment.tsx", "blockcomment.tsx", "barecomment.tsx", "backslash.tsx"]);
  assert.ok(found.includes("linecomment.tsx: <Txt size={13} >"), "a line comment is left out of the tag, its apostrophe too");
  assert.ok(found.includes("blockcomment.tsx: <Txt { } size={13}>"), "a block comment is left out of the tag");
  assert.ok(found.includes("lines.tsx: <Txt bold numberOfLines={lines && cut(lines)} size={17} >"), "a tag over several lines is read whole");
  assert.ok(found.includes("two.tsx: <Txt size={12}>"), "only the tag with the size");
  // The guard's own comparison fails on it: a made-up file is not on the list.
  assert.notDeepEqual([...new Set([...rawSizes(FILES()), ...found])].sort(), Object.keys(ALLOWED).sort());
  // And the sizes this unit took out are counted as they were written (the scout's rule found 270 at 604b52bf).
  assert.equal(rawSizes(["was.tsx"], () => '<Txt size={15} muted>\n  A\n</Txt>\n<Txt bold size={13}>\n  Pace\n</Txt>\n<Txt role="body" muted>\n  A\n</Txt>').length, 2);
});

/**
 * S-860 (11): the ways a size reaches Txt that the tag scan above cannot read. Each is a site, as "file: what":
 *   - Txt or WholeTxt under another name (`import { Txt as T }`, `const T = Txt`, `export { Txt as Words }`), as a member
 *     (`<Kit.Txt>`, `Kit["Txt"]`) or as a value (`createElement(Txt, { size: 13 })`, `memo(Txt)`): any use of the name
 *     that is not a tag, an import or export under its own name, or its own definition;
 *   - a spread on the tag (`<Txt {...more}>`): what it holds is written elsewhere, a wrapper that hands its props on
 *     included. (A wrapper that hands on `size` by name writes `<Txt size={size}>`, which the tag scan counts.)
 */
function unreadSizes(files: string[], read: (f: string) => string = fileText): string[] {
  const names = ["Txt", "WholeTxt"];
  const flatText = (n: ts.Node) => n.getText().replace(/\s+/g, " ").slice(0, 120);
  return files.flatMap((f) => {
    const src = read(f);
    if (!/Txt\b/.test(src)) return [];
    const out: string[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isStringLiteralLike(n) && names.includes(n.text) && ts.isElementAccessExpression(n.parent)) out.push(`${f}: ${flatText(n.parent)}`);
      if (ts.isIdentifier(n) && names.includes(n.text)) {
        const p = n.parent;
        const tag = (ts.isJsxOpeningLikeElement(p) || ts.isJsxClosingElement(p)) && p.tagName === n;
        const sameName = (ts.isImportSpecifier(p) || ts.isExportSpecifier(p)) && !p.propertyName;
        const defined = ts.isFunctionDeclaration(p) && p.name === n;
        if (!tag && !sameName && !defined) out.push(`${f}: ${flatText(ts.isJsxOpeningLikeElement(p.parent) || ts.isJsxClosingElement(p.parent) ? p : p.parent)}`);
        if (tag && ts.isJsxOpeningLikeElement(p))
          for (const a of p.attributes.properties) if (ts.isJsxSpreadAttribute(a)) out.push(`${f}: <${n.text} ${flatText(a)}>`);
      }
      ts.forEachChild(n, visit);
    };
    visit(ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
    return out;
  });
}

test("S-860: no size reaches Txt by another name, a call or a spread, outside the named list", () => {
  /** The spreads that stay, with the reason. */
  const SPREADS: Record<string, string> = {
    "features/log/WholeTxt.tsx: <Txt {...more}>": "WholeTxt hands its own props on; its type has no size (checked below and in the C1.4 test)",
  };
  assert.deepEqual(unreadSizes(FILES()).sort(), Object.keys(SPREADS).sort());
  assert.ok(Object.values(SPREADS).every((why) => why.length > 20));
  // The spread is the rest of a props type that names no size, so tsc refuses one from a caller.
  const whole = fileText("features/log/WholeTxt.tsx").replace(/\s+/g, " ");
  assert.match(whole, /\.\.\.more \}: \{[^}]*\}/, "the props type is written in place");
  assert.doesNotMatch(whole, /ComponentProps|\bsize\b\??:/);
});

test("S-860: the wider scan finds each way in a made-up file, and nothing in a plain one", () => {
  const made: Record<string, string> = {
    "alias.tsx": 'import { Txt as T } from "../components/ui";\nconst a = <T size={13}>Words</T>;',
    "renamed.tsx": 'import { Txt } from "../components/ui";\nconst Small = Txt;\nconst a = <Small size={13}>Words</Small>;',
    "exported.tsx": 'export { Txt as Words } from "../components/ui";',
    "member.tsx": 'import * as Kit from "../components/ui";\nconst a = <Kit.Txt size={13}>Words</Kit.Txt>;',
    "bracket.tsx": 'import * as Kit from "../components/ui";\nconst Small = Kit["Txt"];',
    "call.tsx": 'import { Txt } from "../components/ui";\nconst a = createElement(Txt, { size: 13 }, "Words");',
    "wrapped.tsx": 'import { Txt } from "../components/ui";\nexport const Quiet = memo(Txt);',
    "spread.tsx": 'import { Txt } from "../components/ui";\nconst a = <Txt {...{ size: 13 }}>Words</Txt>;',
    "forward.tsx": 'import { Txt } from "../components/ui";\nexport function Small(props: Props) {\n  return <Txt muted {...props} />;\n}',
    "whole.tsx": 'import { WholeTxt } from "./WholeTxt";\nconst a = <WholeTxt {...line} />;',
    // None of these: a tag, an import and an export under its own name, a word that only holds the name, a comment.
    "plain.tsx": 'import { Txt, View } from "../components/ui";\nexport { Txt } from "../components/ui";\nconst a = <Txt role="secondary">Txt and Words</Txt>;\n// createElement(Txt)\nconst TxtField = 1;',
  };
  const found = unreadSizes(Object.keys(made), (f) => made[f]);
  assert.deepEqual([...new Set(found.map((hit) => hit.split(":")[0]))], Object.keys(made).filter((f) => f !== "plain.tsx"));
  // The tag scan reads none of them: each hid its size from it.
  assert.deepEqual(rawSizes(Object.keys(made), (f) => made[f]), []);
});
