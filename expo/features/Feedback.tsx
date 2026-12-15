/**
 * S-010 (packet 010; J-FEEDBACK, D-46): the feedback row in Preferences. One button opens the GitHub feedback form
 * prefilled with the build commit, where Gas is running and the tab Preferences was opened from; the other shares
 * the same facts as a note through the share sheet, for a resident without a GitHub account. Neither carries anything
 * from a case, a note or the log (content/feedback.ts).
 */
import React, { useState } from "react";
import { Linking, Platform, Share } from "react-native";
import Constants from "expo-constants";
import { AsyncButton, Notice, Txt } from "../components/ui";
import {
  feedbackNote,
  feedbackUrl,
  type FeedbackBuild,
} from "../content/feedback";

export function Feedback({ from }: { from?: string }) {
  const [failed, setFailed] = useState("");
  const build: FeedbackBuild = {
    version: Constants.expoConfig?.version,
    commit: Constants.expoConfig?.extra?.buildCommit,
    profile: Constants.expoConfig?.extra?.buildProfile,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
    platform: Platform.OS,
    from,
  };
  return (
    <>
      <Txt>
        Say what you saw and where. The build and the screen are filled in; add
        synthetic details only, never a patient&apos;s.
      </Txt>
      <AsyncButton
        title="Open the feedback form"
        action={async () => {
          try {
            await Linking.openURL(feedbackUrl(build));
            setFailed("");
          } catch {
            setFailed("The form did not open. Share a note instead.");
          }
        }}
      />
      <AsyncButton
        subtle
        title="Share a feedback note"
        action={async () => {
          await Share.share({ message: feedbackNote(build) });
        }}
      />
      {failed ? <Notice error>{failed}</Notice> : null}
    </>
  );
}
