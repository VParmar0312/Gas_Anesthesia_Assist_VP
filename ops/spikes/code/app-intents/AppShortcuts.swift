import AppIntents

struct AppShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: OpenSpikeIntent(),
      phrases: [
        "Open the spike in \(.applicationName)"
      ],
      shortTitle: "Open spike",
      systemImageName: "hammer"
    )
  }
}
