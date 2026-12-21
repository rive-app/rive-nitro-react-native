import Foundation

// A JS wrapper can outlive dispose(). Each wrapper owns a separate reference
// so disposing one does not invalidate siblings or an operation's local copy.
final class DisposableReference<Value> {
  private let lock = NSLock()
  private var retained: Value?

  init(_ value: Value?) { retained = value }

  var value: Value? { lock.withLock { retained } }

  func release() {
    // Run the last owner's deinit outside the lock.
    let previous = lock.withLock {
      let previous = retained
      retained = nil
      return previous
    }
    withExtendedLifetime(previous) {}
  }
}
