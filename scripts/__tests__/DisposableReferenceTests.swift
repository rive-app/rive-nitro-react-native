// From the repository root:
// swiftc ios/new/DisposableReference.swift scripts/__tests__/DisposableReferenceTests.swift -o /tmp/rive-reference-tests && /tmp/rive-reference-tests
import Foundation

@main
struct DisposableReferenceTests {
  final class Payload {}
  final class Probe { weak var value: Payload? }

  static func main() {
    var object: Payload? = Payload()
    let probe = Probe()
    probe.value = object
    let first = DisposableReference(object)
    let sibling = DisposableReference(object)
    object = nil

    first.release()
    first.release()
    precondition(first.value == nil)
    precondition(probe.value != nil && sibling.value === probe.value)

    // An operation that acquired the object before disposal can finish.
    var inFlight = sibling.value
    sibling.release()
    precondition(sibling.value == nil)
    withExtendedLifetime(inFlight) {
      precondition(probe.value != nil)
    }
    inFlight = nil
    // The wrappers themselves must not keep the payload alive after release.
    withExtendedLifetime((first, sibling)) {
      precondition(probe.value == nil)
    }
  }
}
