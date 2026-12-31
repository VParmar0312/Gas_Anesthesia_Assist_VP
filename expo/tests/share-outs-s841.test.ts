/**
 * S-841 (D-07): text that leaves Gas by a share, a copy, a print or a file has had its identifiers replaced. v1.0.0's log
 * was kept as typed, so its files are checked as they are made. Every name and number here is invented.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { casesCsv, isCases, mergeCases, migrateCases, olderToShare } from "../content/cases";
import { addRotations, isRotations, rotationsToShare } from "../content/rotations";
import { mergeById, readBackupFile } from "../content/workspaceBackup";
import { Disk } from "./helpers/iosStorage";
import { appStores, button, press, screen, textIn } from "./helpers/screen";

const root = join(__dirname, "..");
const TYPED = /Quillfeather|Marigold|7654321|3\/4\/1950/;
/** As v1.0.0 kept them. */
const V1 = JSON.stringify([
  { id: "a", date: "2026-03-17T12:00:00.000Z", patientAge: 61, asaClass: 3, procedureType: "Lap chole, MRN 7654321", anesthesiaType: "General", acgmeCategory: "General Surgery", procedures: ["Endotracheal Intubation", "Central Line (IJ)"], notes: "Mr. John Quillfeather, DOB 3/4/1950, easy mask", isEmergency: false },
  { id: "b", date: "2026-03-18T12:00:00.000Z", patientAge: 40, asaClass: 2, procedureType: "Knee arthroscopy", anesthesiaType: "Spinal", procedures: ["Spinal Placement"], notes: "RSI with sux 100 mg, LMA 4 ready", isEmergency: true },
]);

test("S-841: identifiers in an older case are replaced in the copy, and nothing else is", () => {
  const cases = migrateCases(V1);
  assert.match(JSON.stringify(cases), TYPED, "the phone keeps them as typed");
  const before = JSON.stringify(cases);
  const { cases: out, left } = olderToShare(cases);
  assert.equal(JSON.stringify(cases), before);
  assert.doesNotMatch(JSON.stringify(out), TYPED);
  assert.doesNotMatch(casesCsv(out), TYPED);
  assert.match(out[0].note, /easy mask/);
  assert.match(out[0].procedure, /Lap chole/);
  assert.deepEqual(out[0].v1, cases[0].v1);
  assert.deepEqual(out[1], cases[1], "a case without one goes as it is");
  assert.match(left, /^Possible patient identifiers in your older log \(.+\) are replaced in the file, not on this phone\.$/);
  assert.doesNotMatch(left, TYPED);
  assert.equal(olderToShare(cases.slice(1)).left, "");
  assert.deepEqual(olderToShare(out).cases, out, "checking the copy again changes nothing");
});

test("S-841: a copy is still a file Gas reads, and the same case as the one it was made from", () => {
  const cases = migrateCases(V1);
  // "[AGE>89]" is longer than "95M": the longest texts stay within what the file may hold.
  const long = { ...cases[0], procedure: `${"x ".repeat(58)}95M`, note: `${"y ".repeat(498)}95M` };
  assert.match(olderToShare([long]).left, /older log/);
  assert.ok(isCases([long]) && isCases(olderToShare([long]).cases));
  const { cases: out } = olderToShare(cases);
  assert.deepEqual(mergeCases(cases, out).map((c) => c.id), ["a", "b"], "added again on the same phone: no conflict");
  assert.deepEqual(mergeCases(cases, out)[1], cases[1]);
  assert.deepEqual(mergeCases([], out), out, "on a new phone");
  assert.equal(mergeById(cases, out, (c) => c.id).added, 0);
  assert.throws(() => mergeCases(cases, [{ ...out[0], asa: 1 }]), /^Error: Conflicting case\. Nothing imported/);
  assert.throws(() => mergeCases(cases, [{ ...out[0], note: "Another note" }]), /Conflicting case/);
});

test("S-841: a merge leaves the phone's text as it is, whichever of the two is the checked copy, with v1 or without", () => {
  const [full] = migrateCases(V1);
  // As the 2.0 case form saved one, or a build before S-258 brought one in.
  const { v1, ...typed } = full;
  const [copy] = olderToShare([typed]).cases;
  assert.notEqual(copy.note, typed.note);
  assert.ok(!("v1" in typed) && !("v1" in copy));
  assert.deepEqual(mergeCases([typed], [copy]), [typed], "the file's checked copy does not replace the phone's text");
  assert.deepEqual(mergeCases([copy], [typed]), [copy], "a file of an earlier build puts no identifier back");
  // The file has the v1 the phone lacks: that is taken, and nothing else.
  assert.deepEqual(mergeCases([typed], olderToShare([full]).cases), [{ ...typed, v1 }]);
  assert.deepEqual(mergeCases([copy], [full]), [{ ...copy, v1 }]);
  // The phone has it and the file does not.
  assert.deepEqual(mergeCases([full], [copy]), [full]);
  assert.throws(() => mergeCases([typed], [{ ...copy, note: "Another note" }]), /Conflicting case/);
});

/** Preferences over these stores, with the files it hands to the share sheet. */
function preferences(data: ReturnType<typeof appStores>["data"]) {
  const files: Record<string, string> = {};
  const about = screen("app/(tabs)/today/about.tsx", data, {
    "services/export": { exportText: async (name: string, text: string) => ((files[name.replace(/-\d{4}-\d\d-\d\d/, "")] = text), true) },
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/useSaveBeforeLock": { useSaveBeforeLock: () => {} },
    "features/useAccount": { useAccount: () => ({}) },
    "features/QuickLog": { localDate: () => "2026-12-22" },
    "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
  });
  return { about, files };
}

test("S-841: every file made in Preferences has the older log checked, says so, and leaves the phone's own", async (t) => {
  const disk = new Disk();
  disk.manifest.anesthesia_case_logs = null;
  disk.files.set("anesthesia_case_logs", V1);
  const { data } = appStores(t, disk);
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const kept = JSON.stringify(data.caseStore.snapshot().data);
  assert.match(kept, TYPED);
  const { about, files } = preferences(data);
  for (const [title, file] of [["Export case backup (JSON)", "gas-cases.json"], ["Export case history (CSV)", "gas-cases.csv"], ["Back up Gas", "gas-backup.json"]]) {
    await press(about.draw(), title);
    assert.ok(files[file], `${title} made ${file}`);
    assert.match(files[file], /easy mask/, file);
    assert.doesNotMatch(files[file], TYPED, file);
    assert.match(about.draw().map((n) => textIn(n)).join(" ").replace(/\s+/g, " "), /older log \([^)]+\) are replaced in the file, not on this phone/, title);
  }
  assert.equal(readBackupFile(files["gas-backup.json"]).rest!.olderCases.length, 2);
  assert.equal(JSON.stringify(data.caseStore.snapshot().data), kept);
});

/** The rotation screen over these stores, and a rotation typed into its form. */
function schedulePage(data: ReturnType<typeof appStores>["data"]) {
  const page = screen("app/(tabs)/log/rotations.tsx", data, {
    "expo-router": { useLocalSearchParams: () => ({}), useRouter: () => ({}) },
    "features/QuickLog": { localDate: () => "2026-12-22" },
    "services/useServiceDay": { useLocalDay: () => "2026-12-22" },
  });
  const type = (name: string, start = "2026-07-01", end = "2026-07-28") => {
    for (const [label, value] of [["Name", name], ["Starts (YYYY-MM-DD)", start], ["Ends (YYYY-MM-DD)", end]])
      page.draw().find((n) => n.type === "Field" && n.props.label === label)!.props.onChange(value);
  };
  const notices = () => page.draw().filter((n) => n.type === "Notice").map(textIn);
  return { ...page, type, notices };
}

test("S-841: a rotation typed by hand keeps a hospital's name, and one with patient information is refused on the screen", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const page = schedulePage(data);
  const names = () => data.rotationStore.snapshot().data.map((r) => r.name);
  const kept = ["Children's Hospital", "Cardiac at Cleveland Clinic main campus", "Regional and acute pain", "Neuro block 4", "Summer 2026", "St. Mary's 2nd floor"];
  for (const name of kept) {
    page.type(name);
    assert.ok(!button(page.draw(), "Add rotation").disabled, name);
    await press(page.draw(), "Add rotation");
    assert.deepEqual(page.notices(), ["Rotation added."], name);
  }
  assert.deepEqual(names(), kept, "word for word");
  for (const name of ["Cardiac, Mr. John Quillfeather MRN 7654321", "cardiac pt quillfeather", "OB, pager 555-010-4567", "Elective July 2026", "General OR 7/1-7/28", "95-year-old hip"]) {
    page.type(name);
    assert.ok(button(page.draw(), "Add rotation").disabled, name);
    assert.match(page.notices().at(-1)!, /^That looks like patient information or a date\. Type only the rotation's name/, name);
  }
  assert.deepEqual(names(), kept);
});

/** Kept by the builds before S-841, as typed. */
const TYPED_ROTATIONS = [
  { id: "own-1", name: "Cardiac, Mr. John Quillfeather MRN 7654321", service: "Cardiac" as const, start: "2026-07-01", end: "2026-07-28" },
  { id: "own-2", name: "Children's Hospital", service: "Pediatric" as const, start: "2026-08-01", end: "2026-08-28" },
];

test("S-841: a rotation name stored before is checked as the backup is made, says so, and is not added twice", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.rotationStore.update(() => TYPED_ROTATIONS);
  const { about, files } = preferences(data);
  const words = () => about.draw().map((n) => textIn(n)).join(" ").replace(/\s+/g, " ");
  await press(about.draw(), "Back up Gas");
  const made = files["gas-backup.json"];
  assert.doesNotMatch(made, TYPED);
  assert.match(words(), /Possible patient identifiers in your rotation names \(1 name, 1 record or ID number\) are replaced in the file, not on this phone\./);
  const file = readBackupFile(made).rest!.rotations;
  assert.deepEqual(file.map((r) => r.name), ["Cardiac, [NAME] [ID]", "Children's Hospital"]);
  assert.deepEqual(data.rotationStore.snapshot().data, TYPED_ROTATIONS, "the phone's own stay");
  const restore = async () => {
    about.draw().find((n) => n.props.label === "Backup JSON")!.props.onChange(made);
    await press(about.draw(), "Check and restore");
  };
  await restore();
  assert.deepEqual(data.rotationStore.snapshot().data, TYPED_ROTATIONS, "the same phone: nothing is added");
  await data.rotationStore.update(() => []);
  await restore();
  assert.deepEqual(data.rotationStore.snapshot().data, file, "an empty schedule");
  // A file made by a build before, over the cleaned copy.
  assert.equal(addRotations(file, TYPED_ROTATIONS).length, 2);
});

test("S-841: a rotation name's copy can be read back, and checking it again changes nothing", () => {
  const long = ["95M ".repeat(15).trim(), `${"x".repeat(50)} 7/1/2026`, "Pt Quillfeather 3/4/1950 ".repeat(3).slice(0, 60), "Elective July 2026", "Peds at Children's Hospital, MRN 7654321"];
  const once = rotationsToShare(long.map((name, i) => ({ ...TYPED_ROTATIONS[0], id: `r${i}`, name })));
  assert.ok(isRotations(once.rotations));
  assert.equal(once.rotations[4].name, "Peds at Children's Hospital, [ID]", "the hospital stays");
  assert.deepEqual(rotationsToShare(once.rotations), { rotations: once.rotations, left: "" });
});

/** Every place where text leaves Gas, with why it may. A new one is read, and its text de-identified, before it is added. */
const SHARE_OUTS: Record<string, string[]> = {
  "app/(tabs)/or/block-checklist.tsx": ["exportText"],
  "app/(tabs)/or/crisis/[protocolId].tsx": ["Clipboard.setStringAsync"],
  "app/(tabs)/today/about.tsx": ["exportText", "exportText", "exportText", "exportText"],
  "components/ui/CitationPanel.tsx": ["Linking.openURL", "Linking.openURL"],
  "features/ExportCases.tsx": ["exportText", "exportText", "exportText", "Print.printAsync"],
  "features/Feedback.tsx": ["Linking.openURL", "Share.share"],
  "features/LogNotices.tsx": ["exportText", "exportText"],
  "features/attending/MessageAttending.tsx": ["Share.share", "Clipboard.setStringAsync"],
  "features/case/CasePlanNote.tsx": ["Clipboard.setStringAsync"],
  "features/filing/AcgmeTab.tsx": ["Linking.openURL"],
  "features/filing/CopyFields.tsx": ["Clipboard.setStringAsync"],
  "services/backup.ts": ["exportText"],
  "services/export.ts": ["Share.share"],
};

test("S-841: the places where text leaves Gas are these", () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "app", "components", "constants", "content", "features", "modules", "services", "shims", "utils"], { cwd: root, encoding: "utf8" })
    .split("\n").filter((f) => /\.(?:tsx?|js|swift)$/.test(f) && !f.endsWith(".d.ts"));
  const out = /\b(Share\.share|Clipboard\.set\w+|navigator\.(?:share|clipboard)|Print\.print\w*|Linking\.openURL|(?:Sharing\.)?shareAsync|composeAsync|openBrowserAsync|UIPasteboard|UIActivityViewController)\b|(?<!function )\b(exportText)(?=\()/g;
  const found: Record<string, string[]> = {};
  for (const file of files) {
    const text = readFileSync(join(root, file), "utf8").replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, "");
    const hits = [...text.matchAll(out)].map((m) => m[1] ?? m[2]);
    if (hits.length) found[file] = hits;
  }
  assert.deepEqual(found, SHARE_OUTS);
});
