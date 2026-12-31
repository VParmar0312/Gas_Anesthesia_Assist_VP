"""S-482: the faults put back, one at a time, in the copy (trial.noindex/expo). Never in the worktree.
python3 mutants.py run [ids]   each fault, then today's tests file by file until one fails: who guards the rule
python3 mutants.py guard [ids] each fault, then s482-guards.test.ts: the drafts must fail
"""
import subprocess, sys, shutil, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
W = "../../../../expo"
T = f"{HERE}/trial.noindex/expo"
CC, CR, WL, LT, BT, FA, FR = [f"services/{f}.ts" for f in ("caseChange", "caseRecords", "workspaceLog", "logTrash", "boardTransfer", "filingAttempt", "filingRestore")]
M = {
 "load-old": (CC, "        await load();\n        const base = now();", "        const base = now();", "old stores: change() waits for the load"),
 "load-records": (CR, "    await this.load();\n    if (this.onOld) return this.oldCases.change(fn);", "    if (this.onOld) return this.oldCases.change(fn);", "case records: change() waits for the load"),
 "doubt-early": (CC, "    for (const p of unsure) await store(p).rewrite();\n    await saveManifest();\n    unsure.clear();", "    const all = [...unsure];\n    unsure.clear();\n    for (const p of all) await store(p).rewrite();\n    await saveManifest();", "a list stays in doubt until its repair is saved"),
 "doubt-list": (CC, "    for (const p of unsure) await store(p).rewrite();\n", "    for (const p of [...unsure]) {\n      unsure.delete(p);\n      await store(p).rewrite();\n    }\n", "the same, list by list (a refused manifest keeps the doubt)"),
 "doubt-manifest": (CC, "    await saveManifest();\n    unsure.clear();", "    unsure.clear();", "the repair ends with a manifest write"),
 "doubt-none": (CC, "      await settle();\n", "", "the next change first repairs the lists in doubt"),
 "order-receipt": (CC, 'const ORDER: Part[] = ["filing", "trash", "log", "pages"];', 'const ORDER: Part[] = ["trash", "log", "pages", "filing"];', "old stores: the receipt before the case it holds back"),
 "order-restore": (CC, 'const TRASH_LAST: Part[] = ["filing", "log", "pages", "trash"];', 'const TRASH_LAST: Part[] = ["log", "pages", "trash", "filing"];', "the same in Restore from Trash"),
 "know-changed": (CC, "        mustKnow(base, ...changedParts(base, next));", "        changedParts(base, next);", "no change to a list that could not be read"),
 "know-edit-pages": (WL, '  mustKnow(lists, "pages");\n  const c = lists.pages.find', "  const c = lists.pages.find", "editing: refused while the pages cannot be read"),
 "know-edit-log": (WL, '  if (c.loggedAt && !c.filedAt && next !== c) mustKnow(lists, "log");\n', "", "editing: a logged case is refused while the log cannot be read"),
 "know-restore": (LT, '    mustKnow(lists, "pages", "log");\n    const mine', "    const mine", "Restore from Trash: refused while the pages or the log cannot be read"),
 "know-delete": (LT, '  mustKnow(lists, "pages", "log");\n  const current', "  const current", "Delete: the same"),
 "know-board-move": (BT, '        lists.unreadable.has("log") ||\n', "", "the board, Move to Plan: refused while the log cannot be read"),
 "know-board-log": (BT, 'lists.unreadable.has("pages") || ', "", "the board, Log: refused while the pages cannot be read"),
 "know-words": (WL, '  mustKnow(lists, "filing", "pages");\n', "", "words and spellings: refused while the filing record or the pages cannot be read"),
 "know-byword": (FA, '    mustKnow(lists, "filing");\n', "", "On ACGME already: refused while the filing record cannot be read"),
 "know-listed": (FA, '    mustKnow(lists, "filing", "pages", "log");\n', "", "the same for a list's repeats"),
 "know-tap": (FA, '        mustKnow(lists, "filing", "log");\n', "", "Submit with answers from the page: refused while a list it needs cannot be read"),
 "marks-rows": (WL, "    const next = met.some(back) ? withMarks({ ...lists, pages: met, log, filing }, new Date(), back) : { ...lists, log, filing };", "    const next = { ...lists, ...(met.some(back) ? { pages: met } : {}), log, filing };", "a log backup marks the page of each row it adds"),
 "marks-pages": (WL, "    return { next: withMarks(withPages(lists, met, sent), now, fresh), result: { added, kept } };", "    return { next: withPages(lists, met, sent), result: { added, kept } };", "a plans backup marks a page whose row is here"),
 "held-previous": (FR, "    const next = { ...held, ...states };\n    for (const [id, state] of Object.entries(old)) next[id] = moreAdvanced(next[id], state);\n    return next;", "    const next = { ...held, ...old };\n    for (const [id, state] of Object.entries(states)) next[id] = moreAdvanced(next[id], state);\n    return next;", "Restore previous filing status: held wins over the older 'ready'"),
 "held-none": (FR, "    const held = s.filing.snapshot().error ? await allHeld(s, now) : {};".replace("    const", "  const"), "  const held = {};", "the same: with the record unreadable every case not sent is held"),
 "instep-filing": (CC, '  base.unreadable.has("filing") ? next : keepOneSet', "  keepOneSet", "page and row stay as they are while the filing record cannot be read"),
 "moved-row": (CC, '    if (!sameList(base.log, log)) steps.unshift(["log", log]);\n', "", "a row that changes on its way to Trash changes in the log first"),
 "queue-throw": (CC, "      queue = run.catch(() => {});\n      return run;", "      queue = run;\n      return run;", "a change that throws stops no later one"),
 "put-back": (CC, "          await putBack(p, written).catch(() => {});\n", "", "a refused change puts back the lists already written"),
}
REST = ["acgme-spelling", "sample-case", "not-my-case-s244", "import-ends-s587", "import-ends-s620", "list-as-written-s565", "one-set-runs-s534", "filing-stuck", "filing-left-s491", "progress-ends-s542", "stored-names-s636", "respelled-s522", "set-while-drawing", "board", "batch", "integration-s6", "wrap-up", "case-records-migrate", "storage"]
SETS = REST if "--rest" in sys.argv else ["case-change", "board-transfer", "filing-held-s238", "log-truth-s376", "case-now", "trash", "log-trash-links", "restored-case-s487", "restore-orders-s614", "old-backups-s585", "second-reads-s552", "case-records", "one-set-s356", "one-set-ends-s534", "filing-attempt", "filing-restart-s5c", "filing-mark-s655", "filing-by-word", "import-repeat-s516", "shift-recovery", "backup-ends-s481", "refused-saves-s595", "refused-saves-s596", "data-loss", "log-integrity-s4x2", "case-records-views", "storage-proof-s349", "case-records-screens", "case-words-s523", "spelling-s360", "backup-file-s097", "filing-ends-s494"]
def run(cwd, f, env=None):
    p = subprocess.run(["npx", "tsx", "--test", "--test-reporter=spec", f], cwd=cwd, capture_output=True, text=True, env={**os.environ, **(env or {})}, timeout=900)
    return p.returncode, [re.sub(r" \([\d.]+ms\)", "", l) for l in p.stdout.split("failing tests")[0].splitlines() if l.startswith("✖")]
def put(m):
    f, a, b, _ = M[m]
    s = open(f"{W}/{f}").read()
    assert s.count(a) == 1, (m, s.count(a))
    open(f"{T}/{f}", "w").write(s.replace(a, b))
if __name__ == "__main__":
    ids = [a for a in sys.argv[2:] if a in M] or list(M)
    for m in ids: put(m); shutil.copy(f"{W}/{M[m][0]}", f"{T}/{M[m][0]}")
    for m in ids:
        put(m)
        try:
            if sys.argv[1] == "guard":
                _, bad = run(W, f"{HERE}/s482-guards.test.ts", {"GAS": T})
                print(f"{m}: {'RED' if bad else 'STILL GREEN'} {bad}", flush=True)
                continue
            for s in SETS:
                code, bad = run(T, f"tests/{s}.test.ts")
                if code:
                    print(f"{m}: guarded by {s}: {bad[:3]}", flush=True)
                    break
            else: print(f"{m}: NOBODY", flush=True)
        finally:
            shutil.copy(f"{W}/{M[m][0]}", f"{T}/{M[m][0]}")
