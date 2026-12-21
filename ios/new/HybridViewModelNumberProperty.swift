import RiveRuntime
import NitroModules

class HybridViewModelNumberProperty: HybridViewModelNumberPropertySpec {
  private let reference: RiveInstanceReference
  private let prop: NumberProperty
  private let listeners = PropertyListenerStore()

  init(instance: ViewModelInstance, path: String) {
    self.reference = RiveInstanceReference(instance)
    self.prop = NumberProperty(path: path)
    super.init()
  }

  // Deprecated: Use getValueAsync (read) or set(value:) (write) instead
  var value: Double {
    get {
      DeprecationWarning.warn("NumberProperty.value", replacement: "getValueAsync")
      do {
        return try blockingAsync { try await Double(self.reference.get().value(of: self.prop)) }
      } catch {
        RiveLog.e("NumberProperty", "getValue failed: \(error)")
        return 0
      }
    }
    set { try? set(value: newValue) }
  }

  func set(value: Double) throws {
    let inst = try reference.get()
    let p = prop
    let v = Float(value)
    Task { @MainActor in
      inst.setValue(of: p, to: v)
    }
  }

  func setValueAsync(value: Double) throws -> Promise<Void> {
    let inst = try reference.get()
    let p = prop
    let v = Float(value)
    return Promise.async { @MainActor in
      inst.setValue(of: p, to: v)
    }
  }

  func getValueAsync() throws -> Promise<Double> {
    let inst = try reference.get()
    let p = prop
    return Promise.async {
      try await Double(inst.value(of: p))
    }
  }

  func addListener(onChanged: @escaping (Double) -> Void) throws -> () -> Void {
    // Capture the dependencies, not self: the infinite stream loop would
    // otherwise keep this wrapper alive until listeners are removed
    // explicitly, making the deinit cancelAll() safety net unreachable.
    let inst = try reference.get()
    let p = prop
    return listeners.register(Task { @MainActor in
      // Emit current value immediately so the first subscription receives it
      let current = try? await inst.value(of: p)
      if let current, !Task.isCancelled {
        onChanged(Double(current))
      }
      while !Task.isCancelled {
        let stream = inst.valueStream(of: p)
        do {
          for try await val in stream {
            onChanged(Double(val))
          }
          break
        } catch {
          RCTLogWarn("[NumberProperty] listener stream interrupted: \(error), restarting")
          try? await Task.sleep(nanoseconds: 100_000_000)
        }
      }
    })
  }

  func removeListeners() throws { listeners.cancelAll() }
  func dispose() {
    listeners.cancelAll()
    reference.release()
  }
  deinit { listeners.cancelAll() }
}
