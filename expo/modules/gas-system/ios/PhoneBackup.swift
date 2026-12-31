import CryptoKit
import Foundation

/// S-962 (D-152): the cases are in the phone's own backups (RCTAsyncStorageExcludeFromBackup is false in app.json), and
/// these are not. iOS has to be told again after a file is written anew, so this runs at each start and each exit.
enum PhoneBackup {
  /// Where the web view and iOS keep the ACGME sign-in: cookies, and what the site stored.
  static let webFolders = ["Cookies", "HTTPStorages", "WebKit"]

  static func leaveOutWebSession(in library: URL? = folder(.libraryDirectory)) {
    guard let library else { return }
    for name in webFolders { leaveOut(library.appendingPathComponent(name, isDirectory: true)) }
  }

  /// One value of the case store that has a file of its own (over 1,024 characters): the file is named by the MD5 of its
  /// key (RNCAsyncStorage.mm, _filePathForKey). On a phone set up from the backup the store finds no file and drops the key.
  @discardableResult
  static func leaveOut(key: String, in support: URL? = folder(.applicationSupportDirectory), app: String? = Bundle.main.bundleIdentifier) -> Bool {
    guard let support, let app else { return false }
    let name = Insecure.MD5.hash(data: Data(key.utf8)).map { String(format: "%02x", $0) }.joined()
    return leaveOut(support.appendingPathComponent("\(app)/RCTAsyncLocalStorage_V1/\(name)"))
  }

  private static func folder(_ which: FileManager.SearchPathDirectory) -> URL? {
    FileManager.default.urls(for: which, in: .userDomainMask).first
  }

  @discardableResult
  private static func leaveOut(_ url: URL) -> Bool {
    guard FileManager.default.fileExists(atPath: url.path) else { return false }
    var url = url
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    return (try? url.setResourceValues(values)) != nil
  }
}
