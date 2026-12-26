/**
 * S-047 (packet 029 §2) on one of the resident's lists: what Gas changed in the setup it was copied from (taken one
 * line at a time, never applied silently), and versions of the list for an attending or a site.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { useCaseRouter } from "./case/usePageCase";
import { AsyncButton, Button, Field, Heading, Notice, Txt } from "../components/ui";
import { Private } from "./AppLock";
import { checklistFor } from "../content/caseChecklists";
import {
  family,
  keepAllMine,
  keepMine,
  newVersion,
  rootOf,
  setTags,
  setupChanges,
  tagLine,
  takeChange,
  type SetupChange,
} from "../content/checklistVersions";
import { caseStaff } from "../content/caseWorkspace";
import type { MyChecklist } from "../content/myChecklists";
import {
  attendingPrefsStore,
  myChecklistStore,
  useStore,
  workspaceStore,
} from "../services/data";
import { describeTaken, type Taken } from "../content/planCheck";

/** U2.3c (D-60): a save that removed identifiers is a caution (amber, with its icon); the plain confirmation is slate. */
const REMOVED_BEFORE_SAVING = "Removed before saving: ";
const row = { flexDirection: "row", flexWrap: "wrap", gap: 8 } as const;
/** S-596: round a button in a row, so that the reason it gives when a save is refused is no wider than the screen. */
const whole = { gap: 8, maxWidth: "100%" } as const;
const col = { flexGrow: 1, flexBasis: 140, gap: 2 } as const;
const short = (t: string) => (t.length > 60 ? `${t.slice(0, 59)}…` : t);

const saveList = (id: string, f: (l: MyChecklist) => MyChecklist) =>
  myChecklistStore.update((v) => v.map((l) => (l.id === id ? f(l) : l)));

/** "Gas updated this setup: see what changed", then Gas's line and the resident's list side by side, one change each. */
export function GasUpdates({ list }: { list: MyChecklist }) {
  const [open, setOpen] = useState(false);
  const current = list.from ? checklistFor(list.from) : undefined;
  const changes = setupChanges(list, current);
  if (!current || !changes.length) return null;
  // A refused save is reported by the page's StoreHealth (S-596).
  const act = (ch: SetupChange, f: typeof takeChange | typeof keepMine) =>
    void saveList(list.id, (l) => f(l, ch, current, new Date())).catch(() => undefined);
  return (
    <>
      <Button
        subtle
        title={
          open
            ? "Hide what Gas changed"
            : "Gas updated this setup: see what changed"
        }
        expanded={open}
        onPress={() => setOpen(!open)}
      />
      {open ? (
        <>
          <Txt muted role="secondary">
            {`${changes.length} change${changes.length === 1 ? "" : "s"}. Your list changes only when you take a line.`}
          </Txt>
          {changes.map((ch) => (
            <View key={`${ch.kind}|${ch.phase}|${ch.text}`} style={{ gap: 4 }}>
              <View style={row}>
                <View style={col}>
                  <Txt muted role="secondary">
                    {`${ch.kind === "added" ? "Gas added" : "Gas removed"} · ${ch.phase}`}
                  </Txt>
                  <Txt>{ch.text}</Txt>
                </View>
                <View style={col}>
                  <Txt muted role="secondary">
                    Your list
                  </Txt>
                  <Txt>{ch.inList ? "Has this line" : "Does not have it"}</Txt>
                </View>
              </View>
              <View style={row}>
                {ch.kind === "added" && !ch.inList ? (
                  <Button
                    subtle
                    title="Take this line"
                    label={`Take this line: ${short(ch.text)}`}
                    onPress={() => act(ch, takeChange)}
                  />
                ) : null}
                {ch.kind === "removed" && ch.inList ? (
                  <Button
                    subtle
                    title="Remove it from mine"
                    label={`Remove it from mine: ${short(ch.text)}`}
                    onPress={() => act(ch, takeChange)}
                  />
                ) : null}
                <Button
                  subtle
                  title="Keep mine"
                  label={`Keep mine: ${short(ch.text)}`}
                  onPress={() => act(ch, keepMine)}
                />
              </View>
            </View>
          ))}
          <AsyncButton
            subtle
            title="Keep my list as it is"
            action={() =>
              saveList(list.id, (l) => keepAllMine(l, current, new Date()))
            }
          />
        </>
      ) : null}
    </>
  );
}

/** Versions of a list for one attending or one site; a case with that attending or site offers its version first. */
export function ListVersions({ list }: { list: MyChecklist }) {
  const router = useCaseRouter();
  const { data: lists } = useStore(myChecklistStore);
  const { data: cases } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const [open, setOpen] = useState(false);
  const [attending, setAttending] = useState<string | null>(null);
  const [site, setSite] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const fam = family(lists, list);
  const root = rootOf(lists, list);
  const keep = [
    ...caseStaff(cases, prefs),
    ...lists.map((l) => l.attending ?? "").filter(Boolean),
  ];
  const a = attending ?? (list.versionOf ? (list.attending ?? "") : "");
  const s = site ?? (list.versionOf ? (list.site ?? "") : "");
  const said = (removed: Taken[], what: string) =>
    setNote(
      removed.length
        ? `${what} ${REMOVED_BEFORE_SAVING}${describeTaken(removed)}.`
        : what,
    );
  // S-514: guarded here, not around it, so typed tags stay in this component while Gas is locked.
  return (
    <Private>
      <Heading>List</Heading>
      <Button
        subtle
        title={`Versions (${fam.length - 1})`}
        expanded={open}
        onPress={() => setOpen(!open)}
      />
      {open ? (
        <>
          {note ? <Notice caution={note.includes(REMOVED_BEFORE_SAVING)}>{note}</Notice> : null}
          <Txt muted role="secondary">
            {list.versionOf && root.id === list.id
              ? // D-83: the list this version came from was deleted; say so instead of naming the version as its own root.
                `A version${tagLine(list) ? ` for ${tagLine(list)}` : ""}. The list it came from was deleted. A case with this attending or site offers it first.`
              : list.versionOf
                ? `A version of “${root.title}”${tagLine(list) ? ` for ${tagLine(list)}` : ""}. A case with this attending or site offers it first.`
                : "Make a version for one attending or one site; a case with that attending or site offers it first."}
          </Txt>
          {fam
            .filter((v) => v.id !== list.id)
            .map((v) => (
              <Button
                key={v.id}
                subtle
                title={v.versionOf ? v.title : `${v.title} (main list)`}
                onPress={() => router.push(`/my-checklists/${v.id}`)}
              />
            ))}
          <Field
            label="For attending"
            value={a}
            onChange={(v) => setAttending(v.slice(0, 60))}
          />
          <Field
            label="For site"
            value={s}
            onChange={(v) => setSite(v.slice(0, 60))}
          />
          <Txt muted role="secondary">
            Staff and places only. Patient names and numbers are removed on this
            phone.
          </Txt>
          <View style={row}>
            <View style={whole}>
              <AsyncButton
                title="Make version"
                action={async () => {
                  const r = newVersion(
                    lists,
                    list,
                    { attending: a, site: s },
                    keep,
                    `my-${Date.now()}`,
                    new Date(),
                  );
                  if (!r.list)
                    throw Error("Type an attending or a site for the version.");
                  const made = r.list;
                  await myChecklistStore.update((v) => [made, ...v]);
                  setAttending(null);
                  setSite(null);
                  said(r.removed, `Made “${made.title}”.`);
                  router.push(`/my-checklists/${made.id}`);
                }}
              />
            </View>
            {list.versionOf ? (
              <View style={whole}>
                <AsyncButton
                  subtle
                  title="Save tags"
                  action={async () => {
                    let removed: Taken[] = [];
                    await saveList(list.id, (l) => {
                      const r = setTags(
                        l,
                        { attending: a, site: s },
                        keep,
                        new Date(),
                      );
                      removed = r.removed;
                      return r.list;
                    });
                    setAttending(null);
                    setSite(null);
                    said(removed, "Tags saved.");
                  }}
                />
              </View>
            ) : null}
          </View>
        </>
      ) : null}
    </Private>
  );
}
