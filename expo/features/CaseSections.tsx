/**
 * S-004 (packet 004): the case's to-do, drawn in the fixed sections of content/caseSections.ts instead of each
 * checklist's own phase names. A section is collapsed to its progress and next item; the first one with something
 * left to tick opens by itself. An item to keep in mind has no checkbox. A suggested item (D-51) shows Accept and
 * Dismiss and cannot be ticked until accepted. Placement is presentation only: the stored items are not changed.
 * S-048 (packet 029 §3): while editing, a line can also be moved or added in place, and lines from one of My
 * checklists ask once per case, in one line, "Only this case" or "Also update <list>" (content/caseListEdits.ts).
 * Ticks always belong to the case.
 * U2.4 (S-078): a section finished by a tick stays open for metrics.motion.foldDelayMs, then folds (at once with Reduce
 * Motion), and plays the sectionComplete haptic; a case Capture just built assembles its sections once.
 */
import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Platform, View, useWindowDimensions } from "react-native";
import { PressableScale } from "../components/ui/PressableScale";
import type { CaseView } from "./case/caseView";
import { Button, Choice, Field, Notice, Row, Txt, useGlove, useTheme } from "../components/ui";
import { Icon, type IconName } from "../components/ui/Icon";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { acgmeSpellingStore, myChecklistStore, preferencesStore, useStore } from "../services/data";
import {
  alsoUpdateLabel,
  applyCaseEdit,
  editOnto,
  lineBack,
  lineFollowed,
  lineNow,
  listIdOf,
  ONLY_THIS_CASE,
  setAlsoUpdate,
  updatesList,
  type CaseEdit,
} from "../content/caseListEdits";
import type { MyChecklist } from "../content/myChecklists";
import {
  Assemble,
  ChecklistSection,
  SwipeRow,
  TodoItem,
  ToolChip,
} from "../components/flow";
import { useIsFocused } from "expo-router";
import { catalog } from "../content/catalog";
import { entryRoute } from "./Discovery";
import { CrisisWay } from "./CrisisWay";
import { basisParts, itemBasis } from "../content/caseBasis";
import {
  DEPTH_LABEL,
  DEPTHS,
  deletedNote,
  depthNote,
  hasCheckbox,
  plannedAnesthesia,
  SECTION_ORDER,
  tickedNote,
  type Depth,
  type TodoSection,
} from "../content/caseSections";
import {
  acceptCaseItem,
  removeCaseItem,
  restoreCaseItem,
  toggleCaseItem,
  type CaseItem,
  type GasCase,
} from "../content/caseWorkspace";
import { describeTaken } from "../content/planCheck";
import { lineGuard, spot } from "../utils/tapGuard";
import { Highlighted } from "./CaseChecklist";
import { toolRoute, useToolOpener } from "./CaseTools";
import { useCaseRouter } from "./case/usePageCase";
import { CaseSay, useKept, useRefused, type WayBack } from "./case/usePageState";
import type { CaseTool } from "../content/caseTools";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { metrics, space } from "../constants/theme";
import { feel } from "../services/haptics";
import {
  clearJustCaptured,
  isJustCaptured,
  lineKeys,
  sectionsCompleted,
} from "./caseMotion";

const ICON: Record<TodoSection, IconName> = {
  preop: "plan",
  room: "layers",
  airway: "airway",
  drugs: "drugs",
  lines: "activity",
  blocks: "mechanism",
  conduct: "heart",
  attending: "you",
  watch: "crisis",
  postop: "postop",
  other: "notebook",
};

/** S-054: an item added from a Library, drug or tool page opens that page from the case in one tap. */
function libraryChip(
  it: CaseItem,
  open: (href: ReturnType<typeof entryRoute>) => void,
): React.ReactNode {
  const entry = it.source?.startsWith("library:")
    ? catalog.find((e) => e.id === it.tools?.[0])
    : undefined;
  return entry ? (
    <CrisisWay to={entryRoute(entry)}>
      <ToolChip
        name="Open"
        label={`Open ${entry.title}`}
        opens={entry.kind === "tool" ? "calculator" : "page"}
        onPress={() => open(entryRoute(entry))}
      />
    </CrisisWay>
  ) : undefined;
}

/** S-004 (spec 05 §5 (b)): at most two chips on an item, each opening its tool as the tool row does. */
function itemChips(
  tools: CaseTool[] | undefined,
  open: (t: CaseTool) => void,
): React.ReactNode {
  return tools?.length
    ? tools.map((t) => (
        <CrisisWay key={t.id} to={toolRoute(t)}>
          <ToolChip name={t.name} label={t.title} detail={t.detail} needs={t.needs} onPress={() => open(t)} />
        </CrisisWay>
      ))
    : undefined;
}

/** S-642: the line had other words, or was gone, by the time this edit's turn came. */
const LINE_CHANGED = "Not changed: this line had changed by then. Look at it and try again.";
/** S-596: the case has the edit, and the phone refused it for the list the line came from. */
const listNotSaved = (title: string) => `“${title}” was not saved; only this case changed.`;

export function CaseSections({
  c,
  save: write,
  view,
  place = "page",
}: {
  view: CaseView;
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
  /** U4.2 (S-086): "or" is the case inside the OR tab's in-room view, where the lines are larger for gloved hands. */
  place?: "page" | "or";
}) {
  const large = place === "or";
  // S-835: on an iPhone a drag to the right on a pushed page is the system's own way back, and it takes the touch from the
  // line: there Edit is by hold, by the section's Edit list and as VoiceOver's action.
  const swipesBack = place === "page" && Platform.OS === "ios";
  const glove = useGlove();
  const save = useKept(write);
  const router = useCaseRouter();
  const { open: openTool, sheet: toolSheet } = useToolOpener(c.id);
  const { data: prefs } = useStore(preferencesStore);
  const depth = prefs.caseDepth ?? "full";
  // S-004: the depth filters what is drawn; the case keeps every item and the heading counts all of them (D-12).
  const { groups } = view;
  // C3.3: a row keeps to its line, so what a line's own row was doing never shows on another (S-889 item 1). Named from the whole
  // list, so of two alike the second is still the second when the room has put the first away.
  const rowKeys = lineKeys(c.checklist);
  const firstOpen = groups.find((g) => g.done < g.total)?.section;
  const reduced = useReducedMotion();
  // U2.4: which sections are open. The first unfinished one opens by itself; a tap overrides that until the first
  // unfinished section changes (as the old remount on that change did). A section finished by a tick is held open
  // for foldDelayMs and then folds.
  const [opened, setOpened] = useState<Partial<Record<TodoSection, boolean>>>(
    {},
  );
  const [holding, setHolding] = useState<TodoSection[]>([]);
  const [fold, setFold] = useState<{ hold: TodoSection[]; n: number } | null>(
    null,
  );
  // S-879: the open editor is one state: the line's place, the list that place was counted in, and the words typed. While the
  // list is another one the line is looked for in it, so a place React plays again is worked out again and never kept.
  const [editor, setEditor] = useState<{ at: number; list: CaseItem[]; text: string } | null>(null);
  if (editor && editor.list !== c.checklist) {
    // It stays with its line when lines come or go above it, and closes when its line is gone.
    const at = lineFollowed(c, editor.list, editor.at);
    setEditor(at < 0 ? null : { ...editor, at, list: c.checklist });
  }
  const editing = editor?.at ?? null;
  const [seen, setSeen] = useState({ list: c.checklist, first: firstOpen });
  if (seen.list !== c.checklist || seen.first !== firstOpen) {
    // Adjusting state while rendering (React's pattern for a change in props): no frame is drawn with the old state.
    const just = sectionsCompleted(seen.list, c.checklist, depth, plannedAnesthesia(c));
    const wasOpen = (x: TodoSection) =>
      holding.includes(x) || (opened[x] ?? x === seen.first);
    setSeen({ list: c.checklist, first: firstOpen });
    setOpened((o) => {
      const next = { ...o };
      if (seen.first !== firstOpen) {
        if (seen.first) delete next[seen.first];
        if (firstOpen) delete next[firstOpen];
      }
      for (const x of just) next[x] = false;
      return next;
    });
    if (just.length) {
      const hold = reduced
        ? []
        : [...new Set([...holding, ...just.filter(wasOpen)])];
      setHolding(hold);
      setFold({ hold, n: (fold?.n ?? 0) + 1 });
    }
  }
  useEffect(() => {
    if (!fold) return;
    feel("sectionComplete");
    if (!fold.hold.length) return;
    const timer = setTimeout(
      () => setHolding((h) => h.filter((x) => !fold.hold.includes(x))),
      metrics.motion.foldDelayMs,
    );
    return () => clearTimeout(timer);
  }, [fold]);
  const isOpen = (x: TodoSection) =>
    holding.includes(x) || (opened[x] ?? x === firstOpen);
  const setOpen = (x: TodoSection, v: boolean) => {
    setOpened((o) => ({ ...o, [x]: v }));
    if (!v) setHolding((h) => h.filter((y) => y !== x));
  };
  // U2.4: a case Capture just built assembles once, on this first show; never again. Each section asks for the mark as it is
  // first drawn, and this clears it once those are up: one that comes later or comes back finds none (C3.3).
  const assembles = () => isJustCaptured(c.id);
  useEffect(() => clearJustCaptured(c.id), [c.id]);
  // S-052 (owner, run 137): Edit list shows Edit and Delete on every item of a section, ticked or not; holding a
  // tickable item opens its edit directly. Every action is reachable by a tap (B-10).
  const [editingList, setEditingList] = useState<string | null>(null);
  // S-317: every deleted line, the last one last; Undo gives them back in that order, so each index still fits.
  const [deletions, setDeletions] = useState<
    {
      item: CaseItem;
      index: number;
      section: TodoSection;
      /** S-048: the list as it was, when "Also update" took the line out of it too. */
      list?: MyChecklist;
    }[]
  >([]);
  // C3.3: a line that is back has no note, from the same draw on. Undo puts the very line back (restoreCaseItem) before its note is
  // struck off here, and for that one frame the note stood over it and the page below was too low.
  const removed = deletions.findLast((d) => !c.checklist.includes(d.item));
  // S-315: a line ticked in the room, or dismissed, leaves the list at once and the next one moves under the finger, so
  // a second tap within BOUNCE_MS on another line does nothing.
  const [mayTap] = useState(() => lineGuard());
  const tapLine = (it: CaseItem, leaves: boolean, change: (x: GasCase) => GasCase) => {
    if (mayTap(it.text, leaves)) void save(change);
  };
  // S-417: a line ticked in the room leaves the list, so the footer names it and gives it back. Not in the line's old
  // place: the next line is there, and ticking down a list with one finger goes on working.
  const say = useContext(CaseSay);
  const { fontScale } = useWindowDimensions();
  const focused = useIsFocused();
  const before = useRef(c.checklist);
  useLayoutEffect(() => {
    const was = before.current;
    before.current = c.checklist;
    if (was === c.checklist || !focused) return;
    const now = (i: CaseItem) => c.checklist.find((x) => x.text === i.text);
    const ticked = view.stage === "room" ? was.find((i) => !i.done && now(i)?.done) : undefined;
    // S-412: what takes the place of a ticked, dismissed or accepted line is not tapped by a bounce, whatever it is.
    if (ticked || was.some((i) => i.suggested && !now(i)?.suggested)) spot.changed();
    if (!ticked) return;
    const undo: WayBack = {
      title: "Undo",
      onPress: () =>
        void save((x) => {
          const k = x.checklist.findIndex((i) => i.done && i.text === ticked.text);
          return k < 0 ? x : toggleCaseItem(x, k, new Date());
        }, undo),
    };
    say(fontScale >= ACCESSIBILITY_SCALE ? "Ticked." : tickedNote(ticked.text), undo, true);
  });
  const [said, setSaid] = useState("");
  const [adding, setAdding] = useState("");
  const { data: lists } = useStore(myChecklistStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const staff = [c.draft.attending].filter((x) => x.trim());
  const startEdit = (k: number) => {
    spot.changed(); // S-893: the line and its box stay under the finger
    setEditor({ at: k, list: c.checklist, text: c.checklist[k]?.text ?? "" });
    setSaid("");
  };
  const saveLists = (f: (v: MyChecklist[]) => MyChecklist[]) =>
    myChecklistStore.update(f).then(
      () => true,
      () => false,
    );
  /** The case and the lists the last edit was made on: as they were stored when its turn came. */
  const onto = useRef({ c, lists });
  /**
   * S-048: one edit on the case, and on the list the line came from when this case is set to "Also update" it.
   */
  const runNow = async (edit: CaseEdit, nothing: string): Promise<"saved" | "same" | "refused"> => {
    const now = new Date();
    const r = applyCaseEdit(c, lists, edit, staff, now);
    if (!r.changed) {
      setSaid(nothing);
      return "same";
    }
    // The words stay on the page when no field is left that holds them.
    const typed = "text" in edit ? ` “${edit.text.trim()}”` : "";
    let was = c;
    let took = false;
    const kept = await save((is) => {
      was = is;
      onto.current = { c: is, lists };
      const on = editOnto(is, c, edit, staff, now);
      took = on.changed;
      return on.case;
    });
    if (!kept) {
      if (typed) setSaid(`Not saved:${typed}.`);
      return "refused";
    }
    if (!took && edit.kind !== "add") {
      setSaid(typed ? `${LINE_CHANGED} You typed${typed}.` : LINE_CHANGED);
      return "same";
    }
    // On the lists as they are now: another line's edit may have reached them since this page was drawn.
    let also = r;
    const again = (v: MyChecklist[]) => {
      onto.current = { c: was, lists: v };
      return (also = editOnto(was, c, edit, staff, now, v)).lists;
    };
    const stored = myChecklistStore.snapshot().data;
    // A list that has no such line is not written: its previous copy keeps the last real change.
    const updated =
      (r.lists === lists && !r.listMissed) ||
      again(stored) === stored ||
      (await saveLists(again));
    const list = also.listUpdated ?? r.listUpdated;
    const parts = [
      r.removed.length
        ? `Saved. Removed before saving: ${describeTaken(r.removed)}.`
        : "",
      list && !updated
        ? listNotSaved(list)
        : also.listUpdated
          ? `Also updated “${also.listUpdated}”.`
          : "",
      updated && also.listMissed
        ? `“${also.listMissed}” no longer has that line as it was; only this case changed.`
        : "",
    ];
    setSaid(parts.filter(Boolean).join(" "));
    return "saved";
  };
  // One after the other, so that what is said is of the last edit, its list too.
  const turn = useRef<Promise<unknown>>(Promise.resolve());
  const run = (edit: CaseEdit, nothing: string) => {
    const mine = turn.current.then(() => runNow(edit, nothing));
    turn.current = mine.catch(() => undefined);
    return mine;
  };
  // S-596: an edit the phone refused opens the editor again, with what was typed.
  const saveEdit = async (k: number) => {
    const text = editor?.text ?? "";
    setEditor(null);
    const done = await run(
      { kind: "edit", index: k, text },
      "Nothing changed: the text was empty, the same, or already on the list.",
    );
    // On its line, wherever that stands by now: this page's list goes with the place.
    if (done === "refused") setEditor((open) => open ?? { at: k, list: c.checklist, text });
  };
  const remove = async (k: number) => {
    const item = c.checklist[k];
    const section = groups.find((g) => g.items.some((i) => i.k === k))?.section;
    if (!item || !section) return;
    setEditor(null);
    // S-412: the next line, its checkbox and its Delete move under the finger.
    spot.changed();
    if ((await run({ kind: "remove", index: k }, "")) === "saved") {
      // The line, its place and its list as they were when its turn came, which can be after this page was drawn.
      const on = onto.current;
      const index = lineNow(on.c, item);
      const was = on.c.checklist[index];
      const id = listIdOf(was);
      const list = id && updatesList(on.c, id) ? on.lists.find((l) => l.id === id) : undefined;
      setDeletions((d) => [...d, { item: was, index, section, list }]);
    }
  };
  /** S-048: a new line in place, after the last line drawn in the section. */
  const addLine = async (after: number) => {
    const done = await run(
      { kind: "add", after, text: adding },
      "Nothing added: the line was empty or already on the list.",
    );
    // Words typed since stay.
    if (done === "saved") setAdding((typed) => (typed === adding ? "" : typed));
  };
  const move = (k: number, w: number | undefined) => {
    if (w === undefined) return;
    setEditor(null);
    spot.changed();
    run({ kind: "move", index: k, with: w }, "");
  };
  // S-048: the lists whose lines are on the case, asked about once per case while editing.
  const listsIn = (items: { k: number }[]) =>
    lists.filter((l) => items.some((i) => listIdOf(c.checklist[i.k]) === l.id));
  // S-317: "Deleted" and Undo sit where the line was: before the line after it in its open section; under the section
  // when it has folded; and in the section's old place when that was its last line.
  const home = removed
    ? groups.filter((g) => SECTION_ORDER.indexOf(g.section) <= SECTION_ORDER.indexOf(removed.section)).pop()
    : undefined;
  const inHome = !!home && home.section === removed?.section && isOpen(home.section);
  const nextLine = inHome ? home.items.find((i) => i.k >= removed.index)?.k : undefined;
  const undoLine = removed ? (
    <View key={`deleted-${deletions.indexOf(removed)}`} style={{ gap: 8 }}>
      <Notice appear>{deletedNote(removed.item.text)}</Notice>
      <Button
        subtle
        title="Undo delete"
        onPress={async () => {
          // S-595: refused, the Undo stays.
          if (!(await save((x) => restoreCaseItem(x, removed.item, removed.index, new Date())))) return;
          setDeletions((d) => d.filter((x) => x !== removed));
          // S-048: the list it was also taken out of gets its line back.
          const prev = removed.list;
          const { text, phase } = removed.item;
          if (prev && !(await saveLists((v) => v.map((l) => (l.id === prev.id ? lineBack(l, prev, text, phase, new Date()) : l)))))
            setSaid(listNotSaved(prev.title));
        }}
      />
    </View>
  ) : null;
  return (
    <>
      {toolSheet}
      {said ? (
        <Txt muted role="secondary">
          {said}
        </Txt>
      ) : null}
      {home ? null : undoLine}
      {groups.map((g, index) => (
        <Assemble key={g.section} when={assembles} index={index}>
          <ChecklistSection
            title={g.title}
            icon={ICON[g.section]}
            done={g.done}
            total={g.total}
            know={g.items.filter((i) => !hasCheckbox(i)).length}
            ifNeeded={g.ifNeeded}
            next={g.next}
            // U2.4: finishing a section opens the next one at once; the finished one folds after foldDelayMs.
            open={isOpen(g.section)}
            onOpenChange={(v) => setOpen(g.section, v)}
            large={large}
            filed={view.filed}
            finishing={holding.includes(g.section)}
          >
            {/* U3.3 third fix pass (density): a text button, so no bordered box sits inside the section's card. */}
            {/* C2.P (papercuts-c2r 6): at the edge the words under it start at: the button's own padding and line stand outside
                it. The space round it is its 48 pt target's, which keeps 44 clear of the first item (all 64 in glove mode). */}
            <View style={{ alignSelf: "flex-start", marginLeft: -(space.lg + 1), marginTop: -space.xs, marginBottom: glove ? -space.xs : -space.sm }}>
              <Button
                plain
                title={editingList === g.section ? "Done editing" : "Edit"}
                label={
                  editingList === g.section
                    ? `Done editing: ${g.title}`
                    : `Edit list: ${g.title}`
                }
                onPress={() => {
                  setEditor(null);
                  setAdding("");
                  setEditingList(editingList === g.section ? null : g.section);
                }}
              />
            </View>
            {editingList === g.section
              ? listsIn(g.items).map((l) => (
                  <Choice
                    key={l.id}
                    label={`Edits to lines from “${l.title}”`}
                    options={[ONLY_THIS_CASE, alsoUpdateLabel(l.title)]}
                    value={
                      updatesList(c, l.id)
                        ? alsoUpdateLabel(l.title)
                        : ONLY_THIS_CASE
                    }
                    onChange={(v) =>
                      void save((x) =>
                        setAlsoUpdate(x, l.id, v !== ONLY_THIS_CASE, new Date()),
                      )
                    }
                  />
                ))
              : null}
            {g.items.flatMap((it, n) => {
              // E-14: why the items below are here, printed once per run of items that share it.
              const basis = itemBasis(c, it, pairs);
              const prev = g.items[n - 1];

              // The note is beside the line after it, not in its row: that line may leave, and the note stays as it is.
              return [
                nextLine === it.k ? undoLine : null,
                <React.Fragment key={rowKeys[it.k]}>
                  {!prev || itemBasis(c, prev, pairs) !== basis ? (
                    <BasisLine basis={basis} />
                  ) : null}
                  <SwipeRow
                    enabled={it.provenance !== "suggested" && editing !== it.k}
                    right={swipesBack ? undefined : { label: "Edit", onAction: () => startEdit(it.k) }}
                    left={{ label: "Delete", onAction: () => remove(it.k) }}
                  >
                    <TodoItem
                      text={it.text}
                      rich={<Highlighted text={it.text} tone="slate" size={large ? 17 : 16} dim={it.done} />}
                      large={large}
                      from={it.provenance}
                      kind={hasCheckbox(it) ? "do" : "know"}
                      checked={it.done}
                      onToggle={() =>
                        tapLine(it, view.stage === "room", (x) => toggleCaseItem(x, it.k, new Date()))
                      }
                      onAccept={() =>
                        tapLine(it, false, (x) => acceptCaseItem(x, it.k, new Date()))
                      }
                      onDismiss={() =>
                        tapLine(it, true, (x) => removeCaseItem(x, it.k, new Date()))
                      }
                      onLongPress={
                        it.provenance === "suggested"
                          ? undefined
                          : () => startEdit(it.k)
                      }
                      tools={
                        libraryChip(it, (href) => router.push(href)) ??
                        itemChips(view.itemTools.get(it.k), openTool)
                      }
                    />
                  </SwipeRow>
                  {editing === it.k ? (
                    <View style={{ gap: 8 }}>
                      <Field
                        label="Item text"
                        value={editor?.text ?? ""}
                        onChange={(text) => setEditor((open) => open && { ...open, text })}
                        autoFocus
                        onSubmit={() => saveEdit(it.k)}
                      />
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        <Button title="Save" onPress={() => saveEdit(it.k)} />
                        <Button
                          plain
                          title="Cancel"
                          onPress={() => setEditor(null)}
                        />
                      </View>
                    </View>
                  ) : editingList === g.section &&
                    it.provenance !== "suggested" ? (
                    <View
                      style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                    >
                      <Button
                        subtle
                        title="Edit"
                        label={`Edit “${it.text.slice(0, 40)}”`}
                        onPress={() => startEdit(it.k)}
                      />
                      <Button
                        subtle
                        danger
                        title="Delete"
                        label={`Delete “${it.text.slice(0, 40)}”`}
                        onPress={() => remove(it.k)}
                      />
                      <Button
                        subtle
                        title="Move up"
                        label={`Move up: ${it.text.slice(0, 40)}`}
                        disabled={n === 0}
                        onPress={() => move(it.k, g.items[n - 1]?.k)}
                      />
                      <Button
                        subtle
                        title="Move down"
                        label={`Move down: ${it.text.slice(0, 40)}`}
                        disabled={n === g.items.length - 1}
                        onPress={() => move(it.k, g.items[n + 1]?.k)}
                      />
                    </View>
                  ) : null}
                </React.Fragment>,
              ];
            })}
            {inHome && home.section === g.section && nextLine === undefined ? undoLine : null}
            {editingList === g.section && g.items.length ? (
              <View style={{ gap: 8 }}>
                <Field
                  label={`Add to ${g.title}`}
                  value={adding}
                  onChange={setAdding}
                  onSubmit={() => addLine(g.items[g.items.length - 1].k)}
                />
                <Button
                  subtle
                  title="Add line"
                  label={`Add line: ${g.title}`}
                  onPress={() => addLine(g.items[g.items.length - 1].k)}
                />
              </View>
            ) : null}
          </ChecklistSection>
          {!inHome && home?.section === g.section ? undoLine : null}
        </Assemble>
      ))}
    </>
  );
}

/**
 * U3.3 third fix pass (density): "Checklist depth" is a row of the case page's setup list (CaseSetupList) instead of an
 * outlined button with a loose note under it: the depth on the right, what it leaves out under the title, and the
 * choice under the row while it is open. Drawn only when the case has items, as before. The list owns `open`.
 */
export function DepthRow({
  c,
  rest,
  open,
  onToggle,
}: {
  c: GasCase;
  /** The items the depth leaves out (caseView's `rest`). */
  rest: readonly unknown[];
  open: boolean;
  onToggle: () => void;
}) {
  const { data: prefs } = useStore(preferencesStore);
  const depth = prefs.caseDepth ?? "full";
  if (!c.checklist.length) return null;
  return (
    <Row
      title="Checklist depth"
      detail={depthNote(depth, rest.length)}
      value={DEPTH_LABEL[depth]}
      expanded={open}
      onPress={onToggle}
    />
  );
}

/** The depth choice, under its row while that is open. */
export function DepthChoice({ c }: { c: GasCase }) {
  const { data: prefs } = useStore(preferencesStore);
  const depth = prefs.caseDepth ?? "full";
  const refused = useRefused();
  if (!c.checklist.length) return null;
  return (
    <Choice
      label="Checklist depth"
      options={DEPTHS}
      value={depth}
      display={(d) => DEPTH_LABEL[d as Depth]}
      onChange={(d) =>
        void preferencesStore.update((v) => ({
          ...v,
          caseDepth: d as Depth,
          // S-010: a depth picked here is the resident's own; a later training answer leaves it alone.
          caseDepthFrom: undefined,
        })).catch(refused)
      }
    />
  );
}

/** S-051: the source line under a run of items; citations open from ⓘ (basisParts, content/caseBasis.ts). */
function BasisLine({ basis }: { basis: string }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // Large text (rule 10): ⓘ moves under the text, as Row's value does, so long words keep the card's width.
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  const [open, setOpen] = useState(false);
  const { short, more } = basisParts(basis);
  if (!more)
    return (
      <Txt muted role="secondary">
        {basis}
      </Txt>
    );
  return (
    <View style={{ gap: 2 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`${short}. Sources`}
        accessibilityHint={open ? "Hides the sources" : "Shows the sources"}
        onPress={() => setOpen(!open)}
        style={{
          flexDirection: stacked ? "column" : "row",
          alignItems: stacked ? "flex-start" : "center",
          gap: 8,
          minHeight: 44,
        }}
      >
        {/* S-249: iOS never shrinks a row's child by default, so a wrapped line pushed ⓘ out of the card. */}
        <View style={{ flexShrink: 1, minWidth: 0, maxWidth: "100%" }}>
          <Txt muted role="secondary">
            {short}
          </Txt>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Icon name="info" size={16} color={t.muted} scale={stacked ? fontScale : 1} />
        </View>
      </PressableScale>
      {open ? (
        <Txt muted role="secondary">
          {more}
        </Txt>
      ) : null}
    </View>
  );
}
