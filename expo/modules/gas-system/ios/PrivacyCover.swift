import UIKit

/// S-891 (D-151): a blank page over every window and sheet of Gas while it is not in front, in the next frame iOS draws once
/// it has said that Gas leaves, where JavaScript's cover (features/AppLock.tsx) came up to a third of a second later.
/// JavaScript's own is still drawn under it. Touches go through it and it is never the key window, so a field keeps the
/// cursor. Face ID, the passcode and iOS's own questions are drawn by iOS over the whole app, this page too.
@MainActor
final class PrivacyCover: NSObject {
  /// How long it waits for JavaScript once Gas is in front.
  static let limit: TimeInterval = 1

  private var rule = CoverRule()
  private var color = UIColor.systemBackground
  private var window: CoverWindow?

  func start() {
    let center = NotificationCenter.default
    // Selectors run at once, in the turn of the run loop that iOS says it in. The first of each two does the work.
    for name in [UIScene.willDeactivateNotification, UIApplication.willResignActiveNotification, UIApplication.didEnterBackgroundNotification] {
      center.addObserver(self, selector: #selector(left), name: name, object: nil)
    }
    center.addObserver(self, selector: #selector(came), name: UIApplication.didBecomeActiveNotification, object: nil)
  }

  func stop() {
    NotificationCenter.default.removeObserver(self)
    rule = CoverRule()
    draw()
  }

  func want(_ wanted: Bool, _ color: UIColor) {
    rule.wanted = wanted
    self.color = color
    window?.page.backgroundColor = color
    prepare()
  }

  func pageReady() {
    rule.pageReady()
    draw()
  }

  @objc private func left() {
    rule.left()
    draw()
  }

  @objc private func came() {
    rule.came()
    prepare()
    guard rule.up else { return }
    let turn = rule.turn
    DispatchQueue.main.asyncAfter(deadline: .now() + Self.limit) { [weak self] in
      self?.rule.timeUp(turn)
      self?.draw()
    }
  }

  /// While a cover may be needed its window stands ready over Gas with nothing in it to see. iOS took 30 to 210 ms to draw a
  /// window that was new, or made ahead and hidden (iPhone SE simulator), and Gas could be read while it shrank. In a window
  /// that iOS already draws, the page is there 7 to 35 ms after iOS says that Gas leaves.
  private func prepare() {
    guard rule.wanted || rule.up else {
      window?.isHidden = true
      window = nil
      return
    }
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.filter { $0.session.role == .windowApplication }
    // It stays with its scene while iOS has that one, whatever others there are: they come in no order.
    if let own = window?.windowScene, scenes.contains(own) { return }
    guard let scene = scenes.first else { return }
    window?.isHidden = true
    window = CoverWindow(over: scene, color, shown: rule.up)
  }

  private func draw() {
    let shown = window?.page.isHidden == false
    prepare()
    window?.page.isHidden = !rule.up
    if rule.up && !shown { CATransaction.flush() }
  }
}

/// It has no view controller, so the status bar stays as the page under it asks. iOS then leaves the window at its first size
/// when the scene gets another (a phone that unfolds), so its page reaches far past every edge; iOS does not cut it off there.
private final class CoverWindow: UIWindow {
  let page = UIView()

  /// When another window closes, as a question does, iOS looks for the next one to take the keyboard.
  override var canBecomeKey: Bool { false }

  init(over scene: UIWindowScene, _ color: UIColor, shown: Bool) {
    super.init(windowScene: scene)
    // The highest that UIKit takes, over every window of the app. The keyboard's is as high, and stays drawn over the cover
    // (seen on iOS 26.2). The bar on it offers the word just typed unless both autocorrection and spell checking are off, as they
    // are in every field that takes words (components/ui/Field.tsx).
    windowLevel = UIWindow.Level(rawValue: 10_000_000)
    isUserInteractionEnabled = false
    accessibilityElementsHidden = true
    page.frame = bounds.insetBy(dx: -4000, dy: -4000)
    page.backgroundColor = color
    page.isHidden = !shown
    addSubview(page)
    isHidden = false
  }

  required init?(coder: NSCoder) { nil }
}
