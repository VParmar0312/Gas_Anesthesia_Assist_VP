/**
 * U1.6 (S-013): text sizes come from the type scale or a text role, never a raw number; every role carries the
 * Dynamic Type cap of ops/v3/fable/04-DESIGN-SYSTEM.md §2.4 below the accessibility sizes, and at AX1 and up the
 * titles follow the default (a) of open owner question GAS2-U16-1: no cap, so a title never renders smaller than
 * the running text.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  AX1,
  axDropRoles,
  axUncappedRoles,
  roleCap,
  roleCaps,
  roleStyle,
  textRoles,
  type TextRole,
} from "../constants/theme";

const root = path.join(__dirname, "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8");
const flat = (...p: string[]) => read(...p).replace(/\s+/g, " ");
const titles: TextRole[] = ["screenTitle", "sectionTitle", "cardTitle"];
/** The default size and the five sizes the Dynamic Type check runs at: XXXL, AX1, AX2, AX3 and AX5. */
const scales = [1, 1.353, AX1, 2.143, 2.643, 3.571];
/** Rendered size on iOS: the role's size at that scale times min(scale, cap); no cap means no limit. */
const px = (role: TextRole, scale: number) =>
  roleStyle(role, scale).fontSize * Math.min(scale, roleCap(role, scale) ?? Infinity);

// Count rule: every `fontSize:` whose value (up to `,`, `}` or the end of the line) holds a digit that is not part of
// an identifier, in .ts/.tsx under app/, components/ and features/. constants/ (the scale) is not walked;
// typeScale.x.size, textRoles.x and variables have no such digit. 61 hits at 98d7b56.
test("U1.6: no raw fontSize literal outside the scale", () => {
  const hits: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) walk(f);
      else if (/\.tsx?$/.test(f)) {
        const src = fs.readFileSync(f, "utf8");
        for (const m of src.matchAll(/fontSize:([^,}\n]*)/g))
          if (/(?<![\w.])\d/.test(m[1]))
            hits.push(`${path.relative(root, f)}:${src.slice(0, m.index).split("\n").length} ${m[0].trim()}`);
      }
    }
  };
  for (const d of ["app", "components", "features"]) walk(path.join(root, d));
  assert.deepEqual(hits, []);
});

test("U1.6: numeralHero is largeTitle 34/41, 700, tabular; secondary stays footnote 13/19, 400 (04 §2.4)", () => {
  assert.deepEqual(textRoles.numeralHero, {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  });
  assert.deepEqual(textRoles.secondary, { fontSize: 13, lineHeight: 19, fontWeight: "400" });
});

test("U1.6: the Dynamic Type caps are the ones in 04 §2.4", () => {
  // A second name, so deepEqual's type narrowing does not hide the roles that have no cap.
  const caps: Partial<Record<TextRole, number>> = roleCaps;
  assert.deepEqual(roleCaps, { screenTitle: 1.5, sectionTitle: 1.6, cardTitle: 1.8, label: 2.0, numeralHero: 1.3 });
  // Cross-check against the spec table: a row with a ×N cap is in roleCaps with N; "none" is not.
  const spec = read("..", "ops", "v3", "fable", "04-DESIGN-SYSTEM.md");
  const section = spec.slice(spec.indexOf("### 2.4 Typography"), spec.indexOf('Rules: the "GAS / COMPANION"'));
  const fromSpec: Record<string, number> = {};
  for (const m of section.matchAll(/^\| `(\w+)` \|.*\| (×([\d.]+)|none|follows numeral) \|$/gm))
    if (m[3]) fromSpec[m[1]] = Number(m[3]);
  assert.deepEqual(fromSpec, roleCaps);
  for (const role of ["body", "secondary", "numeral"] as TextRole[]) assert.equal(caps[role], undefined, role);
});

test("U1.6: at AX1 and up the screen and section titles drop to the cardTitle size and keep their weight", () => {
  // React Native's iOS multiplier for UIContentSizeCategoryAccessibilityMedium (the first accessibility size).
  const mm = read("node_modules", "react-native", "React", "CoreModules", "RCTAccessibilityManager.mm");
  assert.match(mm, new RegExp(`UIContentSizeCategoryAccessibilityMedium : @${AX1}\\b`));
  assert.equal(AX1, 1.786);
  assert.deepEqual(axDropRoles, ["screenTitle", "sectionTitle"]);
  const roles = Object.keys(textRoles) as TextRole[];
  for (const role of roles) {
    assert.deepEqual(roleStyle(role, 1), textRoles[role], `${role} at the default size`);
    assert.deepEqual(roleStyle(role, 1.353), textRoles[role], `${role} at the largest non-accessibility size`);
  }
  for (const scale of [AX1, 3.571])
    for (const role of roles) {
      const want =
        role === "screenTitle" || role === "sectionTitle"
          ? { ...textRoles[role], fontSize: 17, lineHeight: 25 }
          : textRoles[role];
      assert.deepEqual(roleStyle(role, scale), want, `${role} at ${scale}`);
    }
});

test("U1.6 (GAS2-U16-1 a): at AX1 and up the three titles take no cap; label and numeralHero keep theirs", () => {
  assert.deepEqual(axUncappedRoles, titles);
  const roles = Object.keys(textRoles) as TextRole[];
  for (const scale of [1, 1.353]) for (const role of roles) assert.equal(roleCap(role, scale), roleCaps[role], role);
  for (const scale of [AX1, 3.571]) {
    for (const role of titles) assert.equal(roleCap(role, scale), undefined, `${role} at ${scale}`);
    for (const role of roles.filter((r) => !titles.includes(r)))
      assert.equal(roleCap(role, scale), roleCaps[role], `${role} at ${scale}`);
  }
  for (const scale of scales) {
    assert.equal(roleCap("label", scale), 2.0, `label at ${scale}`);
    assert.equal(roleCap("numeralHero", scale), 1.3, `numeralHero at ${scale}`);
  }
});

test("U1.6: at every text size a title renders at least as large as body and secondary text, in heading order", () => {
  for (const scale of scales) {
    for (const role of titles) {
      assert.ok(px(role, scale) >= 16 * scale, `${role} ${px(role, scale)} px >= body ${16 * scale} px at ${scale}`);
      assert.ok(px(role, scale) >= 13 * scale, `${role} ${px(role, scale)} px >= secondary ${13 * scale} px at ${scale}`);
    }
    const [screen, section, card] = titles.map((r) => px(r, scale));
    assert.ok(screen >= section && section >= card, `screen ${screen} >= section ${section} >= card ${card} at ${scale}`);
  }
  // AX5: every title renders at 17 x 3.571 = 60.7 px, above body text (57.1 px); with the §2.4 caps it was 25.5 / 27.2
  // / 30.6 px.
  for (const role of titles) assert.equal(px(role, 3.571), 17 * 3.571, role);
});

test("U1.6: the Dynamic Type check emulates the same AX1 title drop and lifted cap as the app", () => {
  const script = read("..", "scripts", "dynamic-type-check.js");
  assert.match(script, new RegExp(`const AX1 = ${AX1};`));
  for (const role of axDropRoles) {
    const at = roleStyle(role, AX1);
    const want = `${role}: { size: ${at.fontSize}, line: ${at.lineHeight}, cap: ${roleCap(role, AX1) ?? "none"} }`;
    assert.ok(script.includes(want), want);
  }
  assert.ok(script.includes(`const AX_UNCAPPED = ${JSON.stringify(axUncappedRoles)};`), "AX_UNCAPPED");
  assert.match(script, /\[data-fsrole\]/);
  assert.match(script, /16 \* scale/, "the title is checked against the body size");
});

test("U1.6: Txt and the kit titles carry the role's style and cap", () => {
  const txt = read("components", "ui", "Txt.tsx");
  assert.match(txt, /role\?: TextRole/);
  assert.match(txt, /\{ maxFontSizeMultiplier: cap \}/);
  assert.match(txt, /cap === undefined \? \{ fsrole: role \} : \{ fsrole: role, fscap: String\(cap\) \}/);
  assert.match(txt, /Platform\.OS !== "web"/);
  assert.match(flat("components", "ui", "Txt.tsx"), /const style = useRoleStyle\(role\); const capProps = useRoleProps\(role\);/);
  assert.match(txt, /<Text \{\.\.\.capProps\} style=\{\[style, \{ color \}/);
  assert.doesNotMatch(txt, /<Text[^>]*\brole=/, "the text role is never passed on as the ARIA role");
  assert.doesNotMatch(txt, /accessibilityRole/, "nor as the accessibility role");
  const frame = flat("components", "ui", "index.tsx");
  assert.match(frame, /const titleStyle = useRoleStyle\("screenTitle"\); const titleProps = useRoleProps\("screenTitle"\);/);
  assert.match(frame, /accessibilityRole="header" \{\.\.\.titleProps\} style=\{\{ \.\.\.titleStyle, color: t\.text,/);
  const heading = flat("components", "ui", "Heading.tsx");
  // C2.7 (T-C2.7), table procedure: was the role written out; it is still a section title unless a panel asks for a card's.
  assert.match(heading, /role = "sectionTitle" \}: PropsWithChildren<\{ maxScale\?: number; role\?: "sectionTitle" \| "cardTitle" \}>/);
  assert.match(heading, /const style = useRoleStyle\(role\); const capProps = useRoleProps\(role\);/);
  assert.match(heading, /accessibilityRole="header" \{\.\.\.capProps\} style=\{\{ \.\.\.style,/);
  const panel = flat("components", "ui", "clinical.tsx");
  // C2.3 (T-C2.3), table procedure: was the cardTitle role; with no band a panel's title is a section's, 20 over 26.
  assert.match(panel, /const titleStyle = useRoleStyle\("sectionTitle"\); const titleProps = useRoleProps\("sectionTitle"\);/);
  // S-257: from AX1 a title with a word wider than the panel is drawn a little smaller.
  assert.match(panel, /\{\.\.\.titleProps\} \{\.\.\.titleCap\} style=\{\{ \.\.\.titleStyle, color: t\.text, \}\} ?> \{title\}/);
  assert.match(panel, /numberOfLines=\{1\} style=\{\{ \.\.\.textRoles\.secondary, color: t\.muted \}\} ?> \{glance\}/);
  const v1 = flat("features", "V1Frame.tsx");
  assert.match(v1, /const style = useRoleStyle\("screenTitle"\); const capProps = useRoleProps\("screenTitle"\);/);
  assert.match(v1, /\{\.\.\.capProps\} style=\{\{ \.\.\.style, color: t\.text, marginBottom: 12 \}\}/);
  const card = flat("components", "flow", "CaseCard.tsx");
  assert.match(card, /const cardTitle = roleStyle\("cardTitle", fontScale\);/);
  assert.match(card, /hero && fontScale < AX1 \? \{ \.\.\.cardTitle, fontSize: typeScale\.title2\.size, lineHeight: typeScale\.title2\.line \}/);
  assert.match(card, /\{\.\.\.titleProps\} style=\{\{ \.\.\.titleStyle, color: t\.text \}\}>/);
});
