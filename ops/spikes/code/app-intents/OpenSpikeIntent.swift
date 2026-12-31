import AppIntents
internal import ExpoAppIntents

/// Spike S11: open Gas and hand JavaScript an invocation that names a route and a synthetic entity id.
struct OpenSpikeIntent: AppIntent {
  static let title: LocalizedStringResource = "Open spike"
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(
      name: "openRoute",
      params: ["route": "spike/s11", "entity": "synthetic-1"]
    )
    return .result()
  }
}
