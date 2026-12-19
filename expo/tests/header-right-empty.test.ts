/**
 * S-160: the kit's Screen handed the native header a headerRight on every screen, even where its right-hand group is
 * empty (a crisis protocol, the crisis list: back, crisis={false}, no actions). iOS 26 draws a glass circle around any
 * headerRight, so those two screens showed an empty circle top right. headerRight is now set only when the group has
 * a child; the decision is headerRightShown in content/routes.ts, the same four conditions the group renders.
 * D-74 and S-117 stay with tests/header-crisis-blurred.test.ts and scripts/header-crisis-check.js.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { headerCrisisOnRoot, headerPrefsOnRoot, headerRightShown } from "../content/routes";
import { fileText } from "./helpers/source";

const KIT = "components/ui/index.tsx";

type In = Parameters<typeof headerRightShown>[0];
const base = (o: Partial<In>): In => ({
  back: true,
  crisis: false,
  hasActions: false,
  feedback: false,
  path: "/or/crisis/mh",
  ...o,
});

test("S-160: a crisis protocol and the crisis list (back, crisis off, no actions, not a tester build) get no right item", () => {
  assert.equal(headerRightShown(base({ path: "/or/crisis/mh" })), false);
  assert.equal(headerRightShown(base({ path: "/or/crisis" })), false);
  // Today's root on a store build: no gear (its foot button), no Crisis (D-74), no Feedback.
  assert.equal(headerRightShown(base({ back: false, crisis: true, path: "/today" })), false);
  assert.equal(headerRightShown(base({ back: false, crisis: true, path: "/" })), false);
});

test("S-160: the right item is set when any one member of the group shows", () => {
  assert.equal(headerRightShown(base({ hasActions: true, path: "/library/propofol" })), true, "page actions");
  assert.equal(headerRightShown(base({ back: false, feedback: true, path: "/today" })), true, "Feedback on a root");
  assert.equal(headerRightShown(base({ back: false, path: "/or" })), true, "the gear on /or");
  assert.equal(headerRightShown(base({ back: false, crisis: true, path: "/plan" })), true, "Crisis on /plan");
  // Members that need their own side of `back` do not count on the other side.
  assert.equal(headerRightShown(base({ back: false, hasActions: true, path: "/today" })), false, "actions need back");
  assert.equal(headerRightShown(base({ back: true, feedback: true })), false, "Feedback needs a root");
});

/** Checks that the kit's right-hand group has exactly the four members the model below renders. */
function assertGroupMembers(): void {
  const src = fileText(KIT);
  const start = src.indexOf("  const right = (");
  assert.ok(start >= 0, "the kit builds one right-hand group");
  const end = src.indexOf("\n  );", start);
  const body = src.slice(start, end).split("\n");
  // Top-level children of the group's <View> sit at six spaces; comments are not children.
  const children = body.filter((l) => /^ {6}\{/.test(l) && !/^ {6}\{\/\*/.test(l)).map((l) => l.trim());
  assert.deepEqual(children, [
    "{back && actions}",
    "{!back &&",
    "{!back && headerPrefsOnRoot(pathname) && (",
    "{crisis && headerCrisisOnRoot(pathname) && (",
  ]);
  const feedbackAt = body.findIndex((l) => l.trim() === "{!back &&");
  assert.match(body[feedbackAt + 1], /^\s*feedbackInHeader\(\{$/, "the second member is Feedback");
}

test("S-160 model: for every combination, headerRightShown is true exactly when the group has a child", () => {
  assertGroupMembers();
  // The group as Screen renders it, member by member (the JSX assertGroupMembers reads).
  const group = (o: In) => [
    ...(o.back && o.hasActions ? ["actions"] : []),
    ...(!o.back && o.feedback ? ["Feedback"] : []),
    ...(!o.back && headerPrefsOnRoot(o.path) ? ["Preferences"] : []),
    ...(o.crisis && headerCrisisOnRoot(o.path) ? ["Crisis"] : []),
  ];
  const paths = [
    "/",
    "/today",
    "/today/about",
    "/plan",
    "/or",
    "/or/tools",
    "/or/crisis",
    "/or/crisis/mh",
    "/log",
    "/log/new-case",
    "/library",
    "/library/propofol",
    "/appstore/calculators",
  ];
  const tf = [false, true];
  let n = 0;
  for (const path of paths)
    for (const back of tf)
      for (const crisis of tf)
        for (const hasActions of tf)
          for (const feedback of tf) {
            const o = { back, crisis, hasActions, feedback, path };
            assert.equal(headerRightShown(o), group(o).length > 0, JSON.stringify(o));
            n++;
          }
  assert.equal(n, paths.length * 16);
});

test("S-160: the kit sets headerRight only when the group has a child, and re-runs setOptions when that changes", () => {
  const src = fileText(KIT);
  assert.match(src, /headerRight: hasRight \? \(\) => <BarRight slot=\{slot\} \/> : undefined,/);
  assert.doesNotMatch(src, /headerRight: \(\) => <BarRight/, "no unconditional headerRight");
  // The setOptions effect that sets headerRight lists hasRight in its dependencies.
  const at = src.indexOf("headerRight: hasRight");
  const deps = src.indexOf("\n  }, [", at);
  assert.ok(deps > at, "the headerRight effect has a dependency list");
  const list = src.slice(deps, src.indexOf("]);", deps));
  assert.match(list, /\bhasRight\b/);
  // Decided from openedOn (S-117: a blurred Today or OR never takes the pushed page's path).
  assert.match(src, /const hasRight = headerRightShown\(\{[\s\S]*?path: openedOn,\s*\}\);/);
});
