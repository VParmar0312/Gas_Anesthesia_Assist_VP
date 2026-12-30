/**
 * C1.1 (T-C1.1, craft design rule 11): the React twin of each native surface in this folder. A twin is what the web,
 * Android, an older binary and every fall-back setting of content/native.ts draw. X.tsx re-exports its twin under the
 * pair's name; X.ios.tsx draws the native surface when nativeOn says so and this twin otherwise. The twins import no
 * native package.
 *
 * This folder is not part of the kit barrel (components/ui): crisis routes import the barrel, and nothing they reach
 * may load glass, @expo/ui or expo-image (design rule 12, tests/static-scope.test.ts).
 */
import React from "react";
import { View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import { Link, type Href } from "expo-router";

export type GlassProps = ViewProps & {
  /** The ground the twin draws in place of glass: an opaque fill, and a line or shadow if the surface floats. */
  opaque: StyleProp<ViewStyle>;
};
/** An opaque surface. */
export function GlassTwin({ opaque, style, ...rest }: GlassProps) {
  return <View {...rest} style={[style, opaque]} />;
}

export type KeepAwakeProps = {
  /** Names who keeps the screen on, so two holders do not release each other. */
  tag: string;
};
/** Nothing: the screen sleeps as the system decides. */
export function KeepAwakeTwin(_props: KeepAwakeProps) {
  return null;
}

/** One item of a bar. There is no overflow menu: no screen has more page actions than fit its bar (note and star). */
export type BarItem = {
  /** Names the item in its bar (content/barItems.ts); no two items of one bar share it. */
  key: string;
  /** The word drawn on the item, and its spoken name. An `iconOnly` item only speaks it. */
  title: string;
  /** An SF Symbols name. Drawn on an `iconOnly` item alone: a bar item is a word or an icon, never both. */
  icon?: string;
  /** Draws the icon alone, with `title` as its spoken name. Without an `icon` the word is drawn. */
  iconOnly?: boolean;
  /** The palette's ink of that name: danger for Crisis, accent for a page that has a note or is saved. Left out, the bar's own. */
  tint?: "danger" | "accent";
  /** Spoken after the name. */
  hint?: string;
  /** On now, as a favourite is; spoken and drawn as the system does. */
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
};
export type BarItemsProps = {
  placement?: "left" | "right";
  items: readonly BarItem[];
  /** The React controls for the same items, drawn wherever the native bar items are not. */
  children: React.ReactNode;
};
/** The React controls the caller handed over. */
export function BarItemsTwin({ children }: BarItemsProps) {
  return <>{children}</>;
}

export type PreviewAction = {
  title: string;
  /** An SF Symbols name. */
  icon?: string;
  destructive?: boolean;
  onPress: () => void;
};
export type PreviewLinkProps = {
  href: Href;
  /** The row or card that is pressed: one pressable element. */
  children: React.ReactElement;
  /** A peek of the page on a long press. Never on a row that shows private text (spike S4). */
  preview?: boolean;
  /** The long-press menu. Each action also has a button on the page it acts on (design rule 15). */
  actions?: readonly PreviewAction[];
  /**
   * Whether the row shows private text. Every caller states it. true draws the plain link, with no peek and no menu:
   * their labels would be drawn outside the lock cover (spike S4, B-14b). Only an explicit false allows them; a value
   * left out at run time is treated as private.
   */
  privateRow: boolean;
};
/** A plain link: a tap opens the page, over the one it is on; there is no peek and no long-press menu. */
export function PreviewLinkTwin({ href, children }: PreviewLinkProps) {
  return (
    <Link href={href} push asChild>
      {children}
    </Link>
  );
}

export type DateFieldProps = {
  /** The label of the picker, and its spoken name. */
  label: string;
  value: Date;
  onChange: (next: Date) => void;
  min?: Date;
  max?: Date;
  /** The React date control for the same value, drawn wherever the native picker is not. */
  children: React.ReactNode;
};
/** The React date control the caller handed over. */
export function DateFieldTwin({ children }: DateFieldProps) {
  return <>{children}</>;
}
