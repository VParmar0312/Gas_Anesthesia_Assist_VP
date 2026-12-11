/**
 * B-06a (SDK 58): expo-notifications now shows a notification that arrives while the app is open unless the app sets a
 * handler. Gas's two local reminders (the end-of-shift log reminder and the Sunday "ready to file" one) point at what
 * Today already shows when Gas is open, so they stay silent then, as they were before SDK 58: no banner, no sound, no
 * badge, and not added to Notification Center. Outside Gas they show as before.
 */
export const FOREGROUND_NOTICE = {
  shouldShowBanner: false,
  shouldShowList: false,
  shouldPlaySound: false,
  shouldSetBadge: false,
} as const;
