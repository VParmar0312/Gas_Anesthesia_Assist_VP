import { useFilingReviews } from "./filing/useFilingReviews";
/**
 * W-10 (D-49): the weekly reminder to file, only when cases wait. The schedule is rebuilt from the case log and the
 * filing states whenever either changes: one local notification for the coming Sunday 18:00, none when nothing is
 * ready. The notification says only how many cases wait (no case detail, D-07) and opens File all ready. Nothing
 * leaves the phone: these are local notifications, not push.
 */
import React from "react";
import { AppState, Platform, useWindowDimensions, View } from "react-native";
import { PressableScale } from "../components/ui/PressableScale";
import { refusedText } from "./case/undoDelete";
import { Revealed } from "./Refused";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { Button, Choice, Notice, sentence, Txt, useTheme } from "../components/ui";
import { Icon, scaledIconSize } from "../components/ui/Icon";
import { lineFor } from "../constants/theme";
import { logView } from "../content/onboarding";
import { FOREGROUND_NOTICE } from "../content/foregroundNotice";
import { openFromRoot } from "../content/sheetOpener";
import { useLocalDay } from "../services/useServiceDay";
import {
  acgmeCaseStore,
  preferencesStore,
  filingReminderStore,
  filingStore,
  usePreference,
  useStore,
  useStoreSelect,
  workspaceStore,
} from "../services/data";
import {
  SHIFT_DEFAULT,
  SHIFT_HOURS,
  SHIFT_ROUTE,
  shiftLabel,
  shiftReminder,
  type ShiftReminder,
} from "../content/shiftReminder";
import {
  filingReminder,
  nextReminderAt,
  reminderRoute,
  type Reminder,
} from "../content/acgme/filingReminder";

const ID = "gas-filing-reminder";
const native = Platform.OS === "ios" || Platform.OS === "android";

// B-06a (SDK 58): keep reminders silent while Gas is open, as before; see content/foregroundNotice.ts.
if (native)
  Notifications.setNotificationHandler({
    handleNotification: async () => FOREGROUND_NOTICE,
  });

// S-099: one change at a time, so an "off" right after an "on" cancels what the "on" scheduled.
let queue: Promise<void> = Promise.resolve();
const inTurn = (change: () => Promise<void>) =>
  (queue = queue.then(change).catch(() => undefined));

const reschedule = (reminder: Reminder | null, weekly: boolean) =>
  inTurn(() => setWeekly(reminder, weekly));

async function setWeekly(reminder: Reminder | null, weekly: boolean) {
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

const SHIFT_ID = "gas-shift-reminder";

const rescheduleShift = (r: ShiftReminder | null) =>
  inTurn(() => setShift(r));

/**
 * Notifications are allowed (again): iOS took no reminder while they were not, and the root hook sees no change to set
 * one. The stored hour, not a draw's: another time may have been tapped while iOS answered.
 */
async function setShiftAgain() {
  await workspaceStore.load();
  const { shiftHour } = filingReminderStore.snapshot().data;
  if (shiftHour)
    await rescheduleShift(
      shiftReminder(workspaceStore.snapshot().data, new Date(), shiftHour),
    );
}

async function setShift(r: ShiftReminder | null) {
  if (!native) return;
  await Notifications.cancelScheduledNotificationAsync(SHIFT_ID).catch(
    () => undefined,
  );
  if (!r) return;
  await Notifications.scheduleNotificationAsync({
    identifier: SHIFT_ID,
    content: { title: r.title, body: r.body, data: { url: SHIFT_ROUTE } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: r.at,
    },
  });
}

/**
 * D-15: keep the one end-of-shift reminder in step with the cases. It is rebuilt whenever the cases or the chosen hour
 * change and each time Gas opens, so a day with nothing unlogged gets no notification.
 */
function useShiftReminder() {
  const { data: cases, loaded } = useStore(workspaceStore);
  const { data: setting, loaded: settingLoaded } =
    useStore(filingReminderStore);
  const hour = setting.shiftHour;
  const r = hour && loaded ? shiftReminder(cases, new Date(), hour) : null;
  const key = r ? `${r.count}:${r.at.toISOString()}` : "none";
  React.useEffect(() => {
    if (!loaded || !settingLoaded) return;
    void rescheduleShift(r);
    // The key holds what the notification shows and when; rescheduling on every render would reset it needlessly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, loaded, settingLoaded]);
}

/** Root layout: keep the scheduled reminders in step with the log, and open the right screen when one is tapped. */
export function useFilingReminder() {
  useShiftReminder();
  const router = useRouter();
  const { data: cases, loaded } = useStore(acgmeCaseStore);
  const reviews = useFilingReviews();
  const {
    data: states,
    loaded: statesLoaded,
    error: statesError,
  } = useStore(filingStore);
  const { data: setting, loaded: settingLoaded } =
    useStore(filingReminderStore);
  // U1.4 (S-074): the role only; this runs in the root layout, which would otherwise re-render on every preference write.
  const role = usePreference("role");
  const roleLoaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  const { acgme } = logView(role);
  // S-163: the local day, refreshed at midnight and on return to the foreground, so a case dated tomorrow joins the
  // reminder (its key changes and the notification is rescheduled) once its day comes.
  const today = useLocalDay();
  const reminder =
    acgme && reviews && statesLoaded && !statesError
      ? filingReminder(cases, states, reviews, today)
      : null;
  const key = reminder ? `${reminder.ready}:${reminder.firstCaseId}` : "none";
  React.useEffect(() => {
    if (!loaded || !statesLoaded || !settingLoaded || !roleLoaded) return;
    void reschedule(reminder, setting.weekly);
    // The key holds what the notification shows; rescheduling on every render would reset the trigger needlessly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, setting.weekly, loaded, statesLoaded, settingLoaded, roleLoaded]);
  React.useEffect(() => {
    if (!native || !roleLoaded) return;
    let active = true;
    const open = (r: Notifications.NotificationResponse | null) => {
      if (!active) return;
      const to = reminderRoute(
        r?.notification.request.content.data,
        logView(preferencesStore.snapshot().data.role).acgme,
      );
      // S-158: past the native Start a case sheet when it is up (dismiss first), else a plain push.
      if (to) openFromRoot(router as { push(href: string): void }, to);
    };
    void Notifications.getLastNotificationResponseAsync().then(
      open,
      () => undefined,
    );
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => {
      active = false;
      sub.remove();
    };
  }, [router, roleLoaded]);
}

/**
 * The filing reminder Today shows, or null: residents only, once the reviews and filing states have loaded. U2.6
 * (S-006): Today shows it whenever a case is ready to file, not only on Sundays or after a week; the phone
 * notification keeps its weekly schedule (filingReminder.ts).
 */
function useTodayReminder() {
  const { data: cases } = useStore(acgmeCaseStore);
  const reviews = useFilingReviews();
  const {
    data: states,
    loaded: statesLoaded,
    error: statesError,
  } = useStore(filingStore);
  const role = usePreference("role");
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  // S-163: the same day as the root hook, so Today's strip counts a case on its day without a relaunch.
  const today = useLocalDay();
  const reminder =
    loaded &&
    logView(role).acgme &&
    reviews &&
    statesLoaded &&
    !statesError
      ? filingReminder(cases, states, reviews, today)
      : null;
  return reminder;
}

/**
 * S-006 (04 §6.1): Today's filing strip, only when cases are ready: the count and one action, no explanation (the
 * filing screen says how filing works). The whole strip is one button; its name is its visible text.
 * U2.6: a full-width row under the next case, never red (crisis or destructive, D-60) or purple (Suggested only).
 * S-141: slate with a clipboard, not amber with the caution icon: cases ready to file are no hazard. Its corners are a
 * card's (radius.card), not a chip's, so it never reads as the Crisis chip.
 * S-134: a fill and no border (04 §2.5). C1.2: the fill is the surface, as a Card's; slate stays on the clipboard.
 */
export function FilingStrip() {
  const router = useRouter();
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const reminder = useTodayReminder();
  if (!reminder) return null;
  // U2.6b: both icons grow with the text, between 1x and 2x (Icon's scale), and sit centred on the
  // title's first line (callout leading scaled the same way), so a two-line title at the largest sizes keeps them up top.
  const size = scaledIconSize(20, fontScale);
  const inset = Math.max(0, (lineFor(16) * fontScale - size) / 2);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityHint="Opens the first ready case for review before you submit."
      onPress={() => router.push(`/file/${reminder.firstCaseId}`)}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        // S-886 (2): as the capture bar and the search well, so the three rows' words start on one edge.
        gap: 12,
        minHeight: 48,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 22,
        // C1.2 (S-829 point 3): a container's ground is the surface, never a tone fill alone (a light slate fill is
        // 1.02:1 on the page). The line returns with the palette's edge (increased contrast, OR-dim).
        backgroundColor: t.surface,
        borderWidth: t.containerEdge,
        borderColor: t.line,
      }}
    >
      {/* Decorative: the title carries the meaning. */}
      <View style={{ marginTop: inset }}>
        <Icon name="check" color={t.tones.slate.ink} scale={fontScale} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt bold>{reminder.title}</Txt>
      </View>
      {/* U2.6 fix: the title already says "ready to file"; the chevron alone marks it as a way in. */}
      <View style={{ marginTop: inset }}>
        <Icon name="chevron-right" color={t.muted} scale={fontScale} />
      </View>
    </PressableScale>
  );
}

/**
 * S-476: notifications can be turned off in the phone's Settings later. While a reminder is `on` that is read, never asked,
 * when its settings open and each time Gas is in front again; once they are allowed, `again` sets the reminder.
 */
function useSilent(on: boolean, again: () => Promise<void> | undefined) {
  const [silent, setSilent] = React.useState(false);
  const allowed = React.useEffectEvent(again);
  React.useEffect(() => {
    if (!native || !on) return;
    let open = true;
    const read = async () => {
      const now = await Notifications.getPermissionsAsync().catch(() => null);
      if (!open || !now) return;
      setSilent(!now.granted);
      if (now.granted) await allowed();
    };
    void read();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void read();
    });
    return () => {
      open = false;
      sub.remove();
    };
  }, [on]);
  return [silent, setSilent] as const;
}

/**
 * W-10: the opt-in to the Sunday reminder. It sat on Today's filing card; S-006 keeps the strip to the count and one
 * action, so the opt-in moved to Weekly review, which the week bars on Today open. Native only (local notifications).
 * S-684: once on, it says so, or that the phone lets none through, and can be turned off here.
 */
export function WeeklyReminderOptIn() {
  const { weekly } = useStore(filingReminderStore).data;
  const reminder = useTodayReminder();
  /** S-872: what a tap came to: the phone's Settings to change (a caution), or a choice it could not save (an error). */
  const [answer, setNote] = React.useState<{ said: string; failed?: boolean }>();
  const [silent, setSilent] = useSilent(weekly, () =>
    reminder
      ? reschedule(reminder, filingReminderStore.snapshot().data.weekly)
      : undefined,
  );
  if (!native) return null;
  const turnOn = async () => {
    const asked = await Notifications.requestPermissionsAsync().catch(
      () => null,
    );
    if (!asked?.granted) {
      setNote({
        said: "Notifications for Gas are off. You can turn them on in the phone's Settings.",
      });
      return;
    }
    setSilent(false);
    await filingReminderStore.update((s) => ({ ...s, weekly: true }));
    setNote(undefined);
  };
  const turnOff = async () => {
    setNote(undefined);
    await filingReminderStore.update((s) => ({ ...s, weekly: false }));
  };
  const refused = (e: unknown) => setNote({ said: refusedText(e), failed: true });
  /** The reminder will not reach the resident until the phone's Settings change. */
  const blocked = !!answer || (weekly && silent);
  const note =
    answer?.said ??
    (!weekly
      ? undefined
      : silent
        ? "The Sunday reminder is on but can't reach you. Allow notifications for Gas in the phone's Settings."
        : "Gas will remind you on Sundays at 6 pm when cases are waiting.");
  return (
    <>
      {weekly ? (
        <Button
          subtle
          title="Turn off the Sunday reminder"
          onPress={() => void turnOff().catch(refused)}
        />
      ) : (
        <Button
          subtle
          title="Remind me on Sundays"
          hint="A local reminder when cases are ready to file."
          onPress={() => void turnOn().catch(refused)}
        />
      )}
      {answer?.failed ? <Notice error>{note}</Notice> : null}
      {note && !answer?.failed ? <Notice caution={blocked}>{note}</Notice> : null}
    </>
  );
}

/** Preferences (D-15, S-099): the end-of-shift reminder to log the day's cases, on weekdays; off until turned on. */
export function ShiftReminderSettings() {
  const { data: setting } = useStore(filingReminderStore);
  /** What a tap came to: the phone's Settings to change, or (S-888, 11) a choice it could not save, an error as its Sunday twin's. */
  const [answer, setNote] = React.useState<{ said: string; failed?: boolean }>();
  /** The last tap on Off or On. */
  const tapped = React.useRef("");
  const hour = setting.shiftHour;
  const on = !!hour;
  const [silent, setSilent] = useSilent(on, setShiftAgain);
  if (!native)
    return (
      <Txt muted role="secondary">
        End-of-shift reminder: on the phone, Gas can remind you to log the
        day&apos;s cases on weekdays, at a time you pick.
      </Txt>
    );
  const note =
    answer?.said ??
    (on && silent
      ? "The reminder can't reach you. Allow notifications for Gas in the phone's Settings, then tap On again."
      : undefined);
  const turn = async (v: string) => {
    tapped.current = v;
    setNote(undefined);
    setSilent(false);
    if (v === "off") {
      await filingReminderStore.update((s) => ({
        ...s,
        shiftHour: undefined,
      }));
      return;
    }
    const asked = await Notifications.requestPermissionsAsync().catch(
      () => null,
    );
    // Off was tapped while iOS was still asking.
    if (tapped.current !== "on") return;
    setSilent(!asked?.granted);
    if (!asked?.granted) {
      if (!on)
        setNote({
          said: "The reminder is still off. Allow notifications for Gas in the phone's Settings, then tap On again.",
        });
      return;
    }
    await filingReminderStore.update((s) => ({
      ...s,
      shiftHour: s.shiftHour ?? SHIFT_DEFAULT,
    }));
    if (on) await setShiftAgain();
  };
  const pickTime = (v: string) => {
    setNote(undefined);
    return filingReminderStore.update((s) => ({
      ...s,
      shiftHour: SHIFT_HOURS.find((h) => shiftLabel(h) === v),
    }));
  };
  const refused = (e: unknown) => setNote({ said: refusedText(e), failed: true });
  return (
    <View style={{ gap: 12 }}>
      <Choice
        label="Remind me to log the day's cases"
        display={sentence}
        options={["off", "on"]}
        value={hour ? "on" : "off"}
        onChange={(v) => void turn(v).catch(refused)}
      />
      {hour ? (
        <Choice
          label="Reminder time"
          options={SHIFT_HOURS.map(shiftLabel)}
          value={shiftLabel(hour)}
          onChange={(v) => void pickTime(v).catch(refused)}
        />
      ) : null}
      {note ? (
        <Revealed key={note} say={note}>
          {answer?.failed ? <Notice error>{note}</Notice> : <Txt role="secondary">{note}</Txt>}
        </Revealed>
      ) : (
        <Txt muted role="secondary">
          On weekdays, only when Gas holds cases not logged yet. It says how
          many and nothing else.
        </Txt>
      )}
    </View>
  );
}
