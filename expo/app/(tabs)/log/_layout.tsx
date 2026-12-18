import React from "react";
import MotionStack from "../../../components/ui/MotionStack";
import { SafetyNet } from "../../../features/SafetyNet";

/** U2.5 (S-079): this tab's stack has its own safety net, so a crash here leaves the tab bar and the other tabs working. */
export default function TabStack() {
  return (
    <SafetyNet>
      <MotionStack />
    </SafetyNet>
  );
}
