import RiveRuntime
import NitroModules

class HybridViewModelTriggerProperty: HybridViewModelTriggerPropertySpec {
  private let reference: RiveInstanceReference
  private let prop: TriggerProperty
  private var listenerTasks: [UUID: Task<Void, any Error>] = [:]

  init(instance: ViewModelInstance, path: String) {
    self.reference = RiveInstanceReference(instance)
    self.prop = TriggerProperty(path: path)
    super.init()
  }

  func trigger() {
    guard let inst = reference.value else { return }
    let p = prop
    Task { @MainActor in
      inst.fire(trigger: p)
    }
  }

  func addListener(onChanged: @escaping () -> Void) throws -> () -> Void {
    let id = UUID()
    // Capture the dependencies, not self: the infinite stream loop would
    // otherwise keep this wrapper alive until listeners are removed
    // explicitly, making the deinit cancelAll() safety net unreachable.
    let inst = try reference.get()
    let p = prop
    let task = Task { @MainActor in
      for try await _ in inst.stream(of: p) {
        onChanged()
      }
    }
    listenerTasks[id] = task
    return { [weak self] in
      self?.listenerTasks[id]?.cancel()
      self?.listenerTasks.removeValue(forKey: id)
    }
  }

  func removeListeners() throws {
    listenerTasks.values.forEach { $0.cancel() }
    listenerTasks.removeAll()
  }

  func dispose() {
    try? removeListeners()
    reference.release()
  }

  deinit {
    listenerTasks.values.forEach { $0.cancel() }
  }
}
