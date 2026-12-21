/**
 * K-34 (packet 027 §4): Log → Rotations → Connect your schedule. Paste the subscription link from QGenda, Amion,
 * Google or Outlook, read it (preview: how many assignments, which months, the next 7 days), then Save. Connected
 * feeds show when they were read, with Refresh and Disconnect. The link goes to the Keychain only; the web preview and
 * a build without the Keychain keep the file import instead.
 */
import React, { useState } from "react";
import { View } from "react-native";
import {
  AsyncButton,
  Card,
  Field,
  Notice,
  Txt,
} from "../../components/ui";
import { scheduleStore, useStore } from "../../services/data";
import { feedDeps } from "../../services/scheduleFeed";
import {
  connectFeed,
  disconnectFeed,
  readFeed,
  refreshFeed,
} from "../../services/scheduleFeedCore";
import { feedStatus, previewDays, previewLine } from "../../content/scheduleFeeds";
import type { FeedResult } from "../../content/schedule";
import { localDate } from "../../content/serviceDay";

export function ConnectSchedule() {
  const { data, loaded, error } = useStore(scheduleStore);
  const [link, setLink] = useState("");
  const [preview, setPreview] = useState<FeedResult | null>(null);
  const [message, setMessage] = useState("");
  const today = localDate();
  const deps = feedDeps();
  if (!deps.links)
    return (
      <Txt muted size={13}>
        Calendar links connect in the iPhone app, where the link is kept in the
        Keychain. Here, import a calendar file below.
      </Txt>
    );
  return (
    <View style={{ gap: 12 }}>
      <Txt muted size={13}>
        Paste the subscription link from QGenda, Amion, Google or Outlook. Gas
        reads it on this phone; nothing is sent anywhere else, and event details
        and anything that looks like patient information are left out.
      </Txt>
      {error && <Notice error>{error}</Notice>}
      {message ? <Notice>{message}</Notice> : null}
      <Field
        label="Calendar link (webcal:// or https://)"
        value={link}
        onChange={(v) => {
          setLink(v);
          setPreview(null);
        }}
      />
      {/* S-206: subtle, so rotations.tsx's "Add 13 blocks" stays the screen's one filled primary (rule 1). */}
      <AsyncButton
        subtle
        title="Read the calendar"
        disabled={!link.trim()}
        action={async () => {
          setMessage("");
          const r = await readFeed(link, "preview", deps);
          if (!r.ok) throw Error(r.message);
          setPreview(r.result);
        }}
      />
      {preview && (
        <Card>
          <Txt bold>{previewLine(preview)}</Txt>
          {previewDays(preview.shifts, today).map((d) => (
            <Txt key={d.date} size={15}>
              {d.text}
            </Txt>
          ))}
          <AsyncButton
            subtle
            title="Save this calendar"
            disabled={!loaded || !!error || !preview.shifts.length}
            action={async () => {
              const meta = await connectFeed(link, preview, deps);
              setLink("");
              setPreview(null);
              setMessage(`${meta.label} connected.`);
            }}
          />
        </Card>
      )}
      {loaded &&
        !error &&
        data.feeds.map((f) => (
          <Card key={f.id}>
            <Txt bold>{f.label}</Txt>
            <Txt muted size={13}>
              {feedStatus(f, today)}
            </Txt>
            <AsyncButton
              subtle
              title={`Refresh ${f.label}`}
              action={async () => {
                const r = await refreshFeed(f.id, deps);
                if (!r.ok) throw Error(r.message);
              }}
            />
            {/* Review (run 139): an AsyncButton, so a Keychain or storage failure is shown rather than lost. */}
            <AsyncButton
              subtle
              title={`Disconnect ${f.label}`}
              action={async () => {
                await disconnectFeed(f.id, deps);
                setMessage(
                  `${f.label} disconnected; its link and assignments are removed.`,
                );
              }}
            />
          </Card>
        ))}
    </View>
  );
}
