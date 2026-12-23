/**
 * D-22, D-31: the pure parts of the filing screen (learnedSite.ts, filingFlow.ts). The browser walk of the same steps
 * on the mock ACGME pages is tests/e2e/filing-flow.e2e.ts. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  candidatePath,
  isLearnedSite,
  learnEntry,
  learnList,
  siteWith,
  trialSite,
} from "../content/acgme/learnedSite";
import { liveSite } from "../content/acgme/fillScript";
import {
  learnPage,
  onPageLoaded,
  onTabMessage,
  readAgain,
  startFlow,
  FlowContext,
} from "../content/acgme/filingFlow";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import {
  cleanPrivateFields,
  draftFromTemplate,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const NOW = new Date("2027-03-04T21:00:00Z");

function syntheticCase() {
  const t = starterTemplates.find((x) => x.id === "labor-epidural")!;
  return cleanPrivateFields(
    draftFromTemplate(
      t,
      { today: "2027-03-04", yearInProgram: 2, site: "Main OR", attending: "Attending A" },
      () => 0.3,
    ),
    ["Attending A"],
  ).case;
}

function ctx(learned = {}): FlowContext {
  const c = syntheticCase();
  return { map: fieldMap, c, intended: intendedValues(c), learned, now: NOW };
}

test("candidatePath: only an https ACGME page that is not a sign-in or account page can be learned", () => {
  assert.equal(candidatePath("https://apps.acgme.org/ads/CaseLogs/CaseEntry"), "/ads/CaseLogs/CaseEntry");
  assert.equal(candidatePath("https://APPS.ACGME.ORG/ads/CaseLogs/List?x=1"), "/ads/CaseLogs/List");
  for (const bad of [
    "http://apps.acgme.org/ads/CaseLogs/CaseEntry",
    "https://user:pw@apps.acgme.org/ads/CaseLogs/CaseEntry",
    "https://apps.acgme.org.evil.example/ads/CaseLogs/CaseEntry",
    "https://example.com/ads/CaseLogs/CaseEntry",
    "https://apps.acgme.org/ads/Account/SignIn",
    "https://apps.acgme.org/connect/authorize",
    "https://apps.acgme.org/ads/Profile",
    "https://apps.acgme.org/",
    "not a url",
  ])
    assert.equal(candidatePath(bad), null, bad);
});

test("isLearnedSite accepts only string fields", () => {
  assert.ok(isLearnedSite({}));
  assert.ok(isLearnedSite({ entryPath: "/a", listPath: "/b", hash: "h", learnedAt: NOW.toISOString() }));
  for (const bad of [null, [], "x", { entryPath: 3 }, { hash: {} }]) assert.ok(!isLearnedSite(bad));
});

test("siteWith and trialSite never widen the hosts and allow exactly the learned or named path", () => {
  assert.deepEqual(siteWith({}), { ...liveSite, entryPaths: [], listPaths: [] });
  const s = siteWith({ entryPath: "/e", listPath: "/l" });
  assert.deepEqual([s.hosts, s.entryPaths, s.listPaths], [liveSite.hosts, ["/e"], ["/l"]]);
  assert.deepEqual(trialSite("/e", "entry").listPaths, []);
  assert.deepEqual(trialSite("/l", "list").entryPaths, []);
});

test("learnEntry saves nothing when the page does not match the field map", () => {
  const r = learnEntry({}, "/e", fieldMap, "procedure", {}, NOW);
  assert.equal(r.ok, false);
  assert.ok(!r.ok && r.problems.length > 0);
});

test("learnList saves the list path only when a table was found", () => {
  assert.equal(learnList({ entryPath: "/e" }, "/l", false, NOW), null);
  assert.deepEqual(learnList({ entryPath: "/e" }, "/l", true, NOW), {
    entryPath: "/e",
    listPath: "/l",
    learnedAt: NOW.toISOString(),
  });
});

test("with nothing learned, a page load injects nothing", () => {
  const r = onPageLoaded(ctx(), startFlow(), "https://apps.acgme.org/ads/CaseLogs/CaseEntry");
  assert.equal(r.flow.step, "open");
  assert.deepEqual(r.effects, []);
});

test("a learned form is checked on load; a sign-in page is not, even when learned paths exist", () => {
  const c = ctx({ entryPath: "/ads/CaseLogs/CaseEntry" });
  const r = onPageLoaded(c, startFlow(), "https://apps.acgme.org/ads/CaseLogs/CaseEntry");
  assert.equal(r.flow.step, "checking");
  assert.equal(r.effects[0].type, "inject");
  const s = onPageLoaded(c, startFlow(), "https://apps.acgme.org/ads/Account/SignIn");
  assert.deepEqual(s.effects, []);
});

test("naming a page runs only a read-only check first; readAgain re-checks", () => {
  const r = learnPage(ctx(), startFlow(), "entry", "/ads/CaseLogs/CaseEntry");
  assert.equal(r.flow.step, "checking");
  assert.deepEqual(r.flow.learning, { kind: "entry", path: "/ads/CaseLogs/CaseEntry" });
  assert.equal(r.effects.length, 1);
  assert.equal(r.effects[0].type, "inject");
  assert.equal(readAgain(ctx({ entryPath: "/x" })).flow.step, "checking");
});

test("messages that are not Gas's own change nothing and record nothing", () => {
  const f = { step: "submitted" as const };
  for (const junk of [
    "",
    "hello",
    "{}",
    JSON.stringify({ gas: "list", rows: [] }),
    JSON.stringify({ type: "listRead", found: "123" }),
    JSON.stringify({ gas: 1, type: "submitted" }),
  ]) {
    const r = onTabMessage(ctx(), f, junk);
    assert.deepEqual(r.flow, f, junk);
    assert.deepEqual(r.effects, [], junk);
  }
});

test("D-31a: reopen a submission at read-back, ignoring entry and late messages", () => {
  const c = ctx({entryPath: "/entry", listPath: "/list"});
  const s = startFlow({status:"submitted", submittedAt: NOW.toISOString(), mapVersion:1, fingerprint:"test"});
  assert.equal(s.step,"submitted");
  assert.deepEqual(onPageLoaded(c, s, "https://apps.acgme.org/entry").effects, []);
  assert.equal(onPageLoaded(c, s, "https://apps.acgme.org/list").effects.length, 1);
  const rows = [{caseNumber:"123", cells:{[fieldMap.list.caseIdColumn]:c.c.caseId}}];
  const list = JSON.stringify({type:"list", mapVersion:1, tableFound:true, rows});
  for (const data of [{type:"refused", reason:"password-field"}, {type:"submitClicked",mapVersion:1}, {type:"list",mapVersion:1,tableFound:false,rows}]) {
    const r = onTabMessage(c,s,JSON.stringify(data));
    assert.equal(r.flow.step,"submitted");
    assert.deepEqual(r.effects,[]);
  }
  assert.equal(onTabMessage(c,startFlow(),list).flow.step,"open");
  const result = onTabMessage(c,s,list);
  assert.equal(result.flow.step,"filed");
  assert.equal(result.flow.acgmeCaseNumber,"123");
  assert.deepEqual(onTabMessage(c,result.flow,list).effects,[]);
  for(const status of ["filed","changed"] as const) {
    const f = startFlow({status, filedAt: NOW.toISOString(), acgmeCaseNumber:"123",mapVersion:1,fingerprint:"test"});
    assert.equal(f.step,"filed");
    assert.equal(onPageLoaded(c,f,"https://apps.acgme.org/entry").effects.length,0);
  }
});
