import React, { createContext, useContext, type PropsWithChildren } from "react";
import { Platform, type TextStyle } from "react-native";
import { numeralFace, type NumeralFaceName } from "../../constants/theme";

/**
 * C1.3 (T-C1.3, craft program §3.1 item 2; spike S6): one numeral face per screen. The default is the system face.
 * Today, Plan, the case page, Log (with Progress) and the weekly review mount it round their Screen
 * (rounded); a count, a fraction or a chart label drawn there by one of the readers below takes it. Library, every
 * tool, every crisis page and the v1.0.0 screens never mount this, and a dose line never reads it (features/DoseLine,
 * features/CaseChecklist, NumberChip and everything utils/highlight.ts draws stay in the system face, so a dose and a
 * calculator result never change face). textRoles.numeral* hold no font family: the face is only ever added here.
 *
 * iOS only (rules-block rule 7): "ui-rounded" is the system's rounded face there. Everywhere else, the web export
 * included, the provider gives the system face, so the automated gate draws what it drew before.
 */
const Face = createContext<NumeralFaceName>("system");

export function NumeralFace({ face = "rounded", children }: PropsWithChildren<{ face?: NumeralFaceName }>) {
  return <Face.Provider value={Platform.OS === "ios" ? face : "system"}>{children}</Face.Provider>;
}

/** The style a numeral adds after its role on this screen: the rounded family, or nothing. */
export function useNumeralFace(): TextStyle {
  return numeralFace[useContext(Face)];
}
