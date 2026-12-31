/// When the privacy cover is up (S-891, D-151). Nothing of UIKit is here, so tests/privacy-cover-s891.test.ts runs it.
struct CoverRule {
  /// What JavaScript asked for: the app lock is on, or a sheet that holds typed text is open.
  var wanted = false
  private(set) var up = false
  private(set) var inFront = true
  /// How many times Gas came to the front: the time limit of an earlier one says nothing about this one.
  private(set) var turn = 0

  /// Gas is leaving the front.
  mutating func left() {
    inFront = false
    if wanted { up = true }
  }

  /// Gas is in front again. The cover stays until the page under it is ready.
  mutating func came() {
    if inFront { return }
    inFront = true
    turn += 1
  }

  /// JavaScript has drawn its own cover, or needs none. Said late, with Gas away again, it counts for nothing.
  mutating func pageReady() {
    if inFront { up = false }
  }

  /// JavaScript never answered: the cover goes all the same, for Crisis may be under it.
  mutating func timeUp(_ turn: Int) {
    if turn == self.turn { pageReady() }
  }
}
