/**
 * D-10: rotation schedule. Thirteen four-week blocks, a calendar export (.ics) chosen as a file (D-10a) or pasted, or
 * one rotation at a time.
 * The current rotation orders the two-tap templates and offers the usual case (D-11, features/QuickLog.tsx).
 */
import React, { useState } from "react";
import { View } from "react-native";
import {
  Screen,
  Txt,
  Field,
  Choice,
  Notice,
  Heading,
  AsyncButton,
  Appear,
  Row,
  RowGroup,
  EmptyState,
} from "../../../components/ui";
import {
  rotationStore,
  scheduleStore,
  useStore,
} from "../../../services/data";
import { feedDeps } from "../../../services/scheduleFeed";
import { refreshDue } from "../../../services/scheduleFeedCore";
import { validCaseDate } from "../../../content/acgme/caseDate";
import {
  addRotations,
  parseIcs,
  rotationOn,
  services,
  Service,
  thirteenBlocks,
  guessService,
  Rotation,
  rotationProblem,
} from "../../../content/rotations";
import { localDate } from "../../../features/QuickLog";
import { pickTextFile } from "../../../services/pickText";
import { StoreHealth } from "../../../features/StoreHealth";
import { ConnectSchedule } from "../../../features/schedule/ConnectSchedule";
import { dayRangeIn, dayTitleIn } from "../../../utils/dayTitle";

/** S-308: why a form's button is off: a finished date that does not exist. Nothing while a date is still being typed. */
const badDate = (...dates: string[]) =>
  dates.some((d) => d.trim().length >= 10 && !validCaseDate(d)) ? (
    <Txt muted role="secondary">
      Use a real date, written as year-month-day, for example 2026-07-01.
    </Txt>
  ) : null;

const academicYearStart = (today: string) => {
  const y = Number(today.slice(0, 4));
  return today.slice(5) >= "07-01" ? `${y}-07-01` : `${y - 1}-07-01`;
};

export default function Rotations() {
  const { data, loaded, error } = useStore(rotationStore);
  const schedule = useStore(scheduleStore);
  const deps = feedDeps();
  const today = localDate();
  const [yearStart, setYearStart] = useState(academicYearStart(today));
  const [ics, setIcs] = useState("");
  const [name, setName] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [message, setMessage] = useState("");
  const refused = rotationProblem(name);
  // S-172 fix (density): the one block whose service choice is open ("" for none).
  const [changing, setChanging] = useState("");
  const current = rotationOn(data, today);
  const sorted = [...data].sort((a, b) => a.start.localeCompare(b.start));
  const add = (rows: Rotation[]) =>
    rotationStore.update((v) => addRotations(v, rows));
  const importIcs = async (text: string) => {
    const r = parseIcs(text);
    await add(r.rotations);
    setMessage(
      `Imported ${r.rotations.length} rotation${r.rotations.length === 1 ? "" : "s"}${r.skipped ? `; skipped ${r.skipped} without dates` : ""}.`,
    );
  };
  return (
    <Screen
      title="Rotation schedule"
      subtitle="Your rotation orders templates and learns your usual case"
      back
      // K-34 (D-63): pulling down reads every connected calendar again; failures keep the last good copy.
      onRefresh={
        deps.links && schedule.data.feeds.length
          ? () => refreshDue(deps, true)
          : undefined
      }
    >
      <StoreHealth />
      {message ? <Notice>{message}</Notice> : null}
      <Txt bold>
        {current
          ? `Today: ${current.name} (${current.service}), until ${dayTitleIn(current.end, today)}`
          : "No rotation covers today"}
      </Txt>

      <Heading>Thirteen four-week blocks</Heading>
      <Field
        label="Academic year starts (YYYY-MM-DD)"
        value={yearStart}
        onChange={setYearStart}
      />
      {badDate(yearStart)}
      <AsyncButton
        title="Add 13 blocks"
        disabled={!loaded || !validCaseDate(yearStart)}
        action={async () => {
          await add(thirteenBlocks(yearStart));
          setMessage("13 blocks added; set each block's service below.");
        }}
      />

      <Heading>Connect your schedule</Heading>
      <ConnectSchedule />

      <Heading>Import a calendar</Heading>
      <Txt muted role="secondary">
        Export your schedule as an .ics file and choose it, or open it in a text
        app, copy all and paste it here. Rotation names are checked for patient
        identifiers on the way in.
      </Txt>
      {/* S-172 fix (hierarchy, rule 1): of this file's own buttons, Add 13 blocks is the one filled primary; the file,
          paste and single rotation actions are outline secondaries. ConnectSchedule below draws its own buttons (filled
          on the iPhone app, where it can read a calendar link: row S-206). */}
      <AsyncButton
        title="Choose an .ics file"
        subtle
        action={async () => {
          if (!loaded) throw Error("Rotations are still loading.");
          const f = await pickTextFile("calendar");
          if (!f) return;
          if (!f.text.includes("BEGIN:VEVENT"))
            throw Error("That file has no calendar events.");
          await importIcs(f.text);
        }}
      />
      <Field
        label="Or paste the calendar text (.ics)"
        value={ics}
        onChange={setIcs}
        multiline
      />
      <AsyncButton
        title="Import"
        subtle
        disabled={!loaded || !ics.includes("BEGIN:VEVENT")}
        action={async () => {
          await importIcs(ics);
          setIcs("");
        }}
      />

      <Heading>Add one rotation</Heading>
      <Field
        label="Name"
        value={name}
        onChange={(v) => setName(v.slice(0, 60))}
      />
      {refused ? <Notice error>{refused}</Notice> : null}
      <Field label="Starts (YYYY-MM-DD)" value={start} onChange={setStart} />
      <Field label="Ends (YYYY-MM-DD)" value={end} onChange={setEnd} />
      {badDate(start, end)}
      <AsyncButton
        title="Add rotation"
        subtle
        disabled={
          !loaded ||
          !name.trim() ||
          !!refused ||
          !(start <= end) ||
          !validCaseDate(start) ||
          !validCaseDate(end)
        }
        action={async () => {
          await add([
            {
              id: `own-${Date.now()}`,
              name: name.trim(),
              service: guessService(name),
              start,
              end,
            },
          ]);
          setName("");
          setMessage("Rotation added.");
        }}
      />

      <Heading>{loaded && !error ? `Schedule (${sorted.length})` : "Schedule"}</Heading>
      {loaded && !error && !sorted.length ? <EmptyState section>The rotations you add show here.</EmptyState> : null}
      {/* S-172 fix (density): each block is one row with its dates and service; Change service opens the service
          choice and Remove for that block only. */}
      {sorted.length > 0 && (
        <RowGroup>
          {sorted.map((r) => (
            <View key={r.id}>
              <Row
                title={r.name}
                detail={`${dayRangeIn(r.start, r.end, today)} · ${r.service}`}
                value="Change service"
                expanded={changing === r.id}
                hint={
                  changing === r.id
                    ? "Hides the service choice."
                    : "Shows the service choice and Remove for this block."
                }
                onPress={() => setChanging((c) => (c === r.id ? "" : r.id))}
              />
              {changing === r.id ? (
                <Appear>
                  <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 8 }}>
                    <Choice
                      label="Service"
                      options={services}
                      value={r.service}
                      // A refused choice is reported by StoreHealth (S-596).
                      onChange={(v) =>
                        void rotationStore
                          .update((list) =>
                            list.map((x) =>
                              x.id === r.id ? { ...x, service: v as Service } : x,
                            ),
                          )
                          .catch(() => undefined)
                      }
                    />
                    <AsyncButton
                      title={`Remove ${r.name}`}
                      subtle
                      busyTitle="Removing…"
                      action={async () => {
                        await rotationStore.update((list) =>
                          list.filter((x) => x.id !== r.id),
                        );
                        setChanging("");
                      }}
                    />
                  </View>
                </Appear>
              ) : null}
            </View>
          ))}
        </RowGroup>
      )}
    </Screen>
  );
}
