import React, { type PropsWithChildren } from "react";
import type { Href } from "expo-router";
import { StaticScope } from "../components/ui/StaticScope";
import { leadsToCrisis } from "../content/routes";

/**
 * C3.1 (the lead's rulings of 27 and 29 Dec 2026): nothing that leads to Crisis depends on the motion engine, which could
 * fail as it first draws and take the way there with it. A control that opens whatever its data names (a reference's row, a
 * favourite, a tool's chip) stands in this: static when `to` is a crisis page, by where it leads and not by its kind.
 * A control that always opens Crisis stands in a StaticScope itself.
 */
export function CrisisWay({ to, children }: PropsWithChildren<{ to: Href | null }>) {
  return leadsToCrisis(to) ? <StaticScope>{children}</StaticScope> : <>{children}</>;
}
