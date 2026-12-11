import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { FOREGROUND_NOTICE } from "../content/foregroundNotice";

// B-06a (SDK 58): expo-notifications 58 shows a notification that arrives while the app is open unless a handler says
// otherwise. Gas keeps its reminders silent while it is open, as on SDK 55.
test("B-06a: a reminder that arrives while Gas is open is not shown, played, badged or listed", () => {
  assert.deepEqual(FOREGROUND_NOTICE, {
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  });
  const src = fs.readFileSync(path.join(__dirname, "..", "features", "FilingReminder.tsx"), "utf8");
  assert.match(src, /Notifications\.setNotificationHandler\(\{\s*handleNotification: async \(\) => FOREGROUND_NOTICE,/);
});
