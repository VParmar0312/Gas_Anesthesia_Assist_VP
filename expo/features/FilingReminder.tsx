/**
 * W-10 (D-49): the weekly reminder to file, only when cases wait. The schedule is rebuilt from the case log and the
 * filing states whenever either changes: one local notification for the coming Sunday 18:00, none when nothing is
 * ready. The notification says only how many cases wait (no case detail, D-07) and opens File all ready. Nothing
 * leaves the phone: these are local notifications, not push.
 */
import React from "react";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { Button, Card, Notice, Txt } from "../components/ui";
import {
  acgmeCaseStore,
  filingReminderStore,
  filingStore,
  useStore,
} from "../services/data";
import {
  filingReminder,
  nextReminderAt,
  reminderRoute,
  showOnToday,
  type Reminder,
} from "../content/acgme/filingReminder";

const ID = "gas-filing-reminder";
const native = Platform.OS === "ios" || Platform.OS === "android";

async function reschedule(reminder: Reminder | null, weekly: boolean) {
  if (!native) return;
  await Notifications.cancelScheduledNotificationAsync(ID).catch(
    () => undefined,
  );
  if (!weekly || !reminder) return;
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: {
      title: reminder.title,
      body: reminder.body,
      data: { url: `/file/${reminder.firstCaseId}` },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: nextReminderAt(new Date()),
    },
  });
}

/** Root layout: keep the one scheduled reminder in step with the log, and open File all ready when it is tapped. */
export function useFilingReminder() {
  const router = useRouter();
  const { data: cases, loaded } = useStore(acgmeCaseStore);
  const { data: states, loaded: statesLoaded } = useStore(filingStore);
  const { data: setting, loaded: settingLoaded } =
    useStore(filingReminderStore);
  const reminder = filingReminder(cases, states);
  const key = reminder ? `${reminder.ready}:${reminder.firstCaseId}` : "none";
  React.useEffect(() => {
    if (!loaded || !statesLoaded || !settingLoaded) return;
    void reschedule(reminder, setting.weekly).catch(() => undefined);
    // The key holds what the notification shows; rescheduling on every render would reset the trigger needlessly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, setting.weekly, loaded, statesLoaded, settingLoaded]);
  React.useEffect(() => {
    if (!native) return;
    const open = (r: Notifications.NotificationResponse | null) => {
      const to = reminderRoute(r?.notification.request.content.data);
      if (to) router.push(to as never);
    };
    void Notifications.getLastNotificationResponseAsync().then(
      open,
      () => undefined,
    );
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [router]);
}

/** Today: "N cases are ready to file" on Sundays, or once the oldest ready case is a week old. */
export function ReadyToFileCard() {
  const router = useRouter();
  const { data: cases } = useStore(acgmeCaseStore);
  const { data: states } = useStore(filingStore);
  const { data: setting } = useStore(filingReminderStore);
  const [note, setNote] = React.useState<string>();
  const reminder = filingReminder(cases, states);
  if (!reminder || !showOnToday(cases, states, new Date())) return null;
  const turnOn = async () => {
    const asked = await Notifications.requestPermissionsAsync().catch(
      () => null,
    );
    if (!asked?.granted) {
      setNote(
        "Notifications for Gas are off. You can turn them on in the phone's Settings.",
      );
      return;
    }
    await filingReminderStore.update(() => ({ weekly: true }));
    setNote("Gas will remind you on Sundays at 6 pm when cases are waiting.");
  };
  return (
    <Card tone="amber">
      <Txt bold size={18}>
        {reminder.title}
      </Txt>
      <Txt muted>
        You check each case on ACGME and tap Submit; Gas marks it filed once it
        is on your list.
      </Txt>
      <Button
        title={`File all ready (${reminder.ready})`}
        onPress={() => router.push(`/file/${reminder.firstCaseId}`)}
      />
      {native && !setting.weekly ? (
        <Button
          subtle
          title="Remind me on Sundays"
          onPress={() => void turnOn()}
        />
      ) : null}
      {note ? <Notice>{note}</Notice> : null}
    </Card>
  );
}
