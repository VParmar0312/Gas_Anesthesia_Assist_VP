import React from "react";
import { Tabs } from "expo-router";
import {
  CalendarDays,
  ClipboardList,
  HeartPulse,
  NotebookPen,
  BookOpen,
} from "../../components/ui/icons";
import { useGlove, useTheme } from "../../components/ui";

/**
 * B-16: tabs in the order of a resident's day (ops/design/IA.md §2): Today, Plan, OR, Log, Library.
 * Crisis protocols open first on the OR tab, so any protocol is two taps from anywhere; detail screens also keep
 * their header Crisis button. D-55: when a case is current, the OR tab is that case, with the crisis chips above it.
 */
export default function Layout() {
  const t = useTheme();
  const glove = useGlove();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: {
          backgroundColor: t.chrome,
          borderTopWidth: 1,
          elevation: 8,
          borderTopColor: t.line,
          height: glove ? 88 : 72,
          paddingBottom: 12,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: glove ? 15 : 12, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: "Today",
          tabBarIcon: ({ color, size }) => (
            <CalendarDays color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: "Plan",
          tabBarIcon: ({ color, size }) => (
            <ClipboardList color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="or"
        options={{
          title: "OR",
          tabBarAccessibilityLabel: "OR: your case now, crisis protocols and tools",
          tabBarIcon: ({ size }) => <HeartPulse color={t.danger} size={size} />,
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: "Log",
          tabBarIcon: ({ color, size }) => (
            <NotebookPen color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color, size }) => (
            <BookOpen color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
