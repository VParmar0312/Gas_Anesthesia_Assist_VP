import * as Clipboard from "expo-clipboard";
import React, { useState } from "react";
import { Platform, Share } from "react-native";
import { AsyncButton, Button, Field, Notice, Section, Txt } from "../../components/ui";
import { space } from "../../constants/theme";
import { DIGEST, itemsOf } from "../../content/attendingCard";
import { attendingMessage, cleanMessage, greeting, messageTo, unsaid } from "../../content/attendingMessage";
import { knownFacts, type GasCase } from "../../content/caseWorkspace";
import { acgmeSpellingStore, attendingPrefsStore, useStore } from "../../services/data";
import { CaseEditorSheet } from "../CaseEditorSheet";

/** A browser without a share sheet has Copy only. */
const canShare = () => Platform.OS !== "web" || typeof (globalThis.navigator as { share?: unknown } | undefined)?.share === "function";

/**
 * K-21: the plan as a text to the attending, edited here, then copied or shared by the resident. Gas asks for no phone
 * number, keeps no copy and sends nothing. The sheet is the kit's own, so the lock covers it (B-14b).
 */
export function MessageAttending({ c, staff }: { c: GasCase; staff: string[] }) {
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [note, setNote] = useState<{ said: string; lost?: boolean; failed?: boolean }>();
  const attending = messageTo(c);
  const theirs = itemsOf(prefs, attending, pairs);
  const { text: built, taken: left } = attendingMessage(c, theirs, staff);
  if (!built || c.loggedAt) return null;
  const others = unsaid(theirs, text);

  /** An edit is checked again. What it lost is shown first, and the next tap uses what is on the screen. */
  const use = async (how: (message: string) => Promise<unknown>, said?: string) => {
    const { text: clean, taken } = cleanMessage(text, knownFacts(c.draft, c.asks).ageBand, [...staff, attending, greeting(attending)].filter(Boolean));
    setText(clean);
    if (taken) return setNote({ said: `Taken out: ${taken}. Read it again, then tap once more.`, lost: true });
    try {
      await how(clean);
      setNote(said ? { said } : undefined);
    } catch (e) {
      // A browser's share sheet closed without a choice.
      if ((e as Error)?.name !== "AbortError") setNote({ said: "That did not work. Try again.", failed: true });
    }
  };
  return (
    <>
      <Button
        subtle
        title={`Message to ${attending || "your attending"}`}
        hint="Opens your plan as a text to copy or share"
        onPress={() => {
          setText(built);
          setNote(left ? { said: `Taken out: ${left}. Read it before you send it.`, lost: true } : undefined);
          setOpen(true);
        }}
      />
      {open ? (
        <CaseEditorSheet
          title="Your plan as a text"
          dirty={text !== built}
          closeLabel="Close"
          onCancel={() => setOpen(false)}
          actions={
            <>
              {note?.failed ? <Notice error>{note.said}</Notice> : null}
              {note && !note.failed ? <Notice caution={note.lost}>{note.said}</Notice> : null}
              {canShare() ? (
                <AsyncButton
                  title="Share"
                  disabled={!text.trim()}
                  busyTitle="Opening…"
                  action={() => use((message) => Share.share({ message }))}
                />
              ) : null}
              <AsyncButton
                title="Copy"
                subtle={canShare()}
                disabled={!text.trim()}
                busyTitle="Copying…"
                action={() => use(Clipboard.setStringAsync, "Copied.")}
              />
            </>
          }
        >
          <Field
            label="Message"
            value={text}
            onChange={(v) => {
              setText(v);
              setNote(undefined);
            }}
            multiline
          />
          <Txt muted role="secondary">Leave the patient’s name and numbers out of a text message.</Txt>
          {others.length ? (
            <Section label={`What ${attending} prefers`} within={space.md}>
              <Txt muted role="secondary">Only you see this. It is not in the message.</Txt>
              {others.slice(0, DIGEST).map((t) => (
                <Txt key={t}>{t}</Txt>
              ))}
              {others.length > DIGEST ? <Txt muted role="secondary">{`and ${others.length - DIGEST} more on their page`}</Txt> : null}
            </Section>
          ) : null}
        </CaseEditorSheet>
      ) : null}
    </>
  );
}
