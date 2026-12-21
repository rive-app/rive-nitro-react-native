import RiveRuntime
import NitroModules

class HybridViewModelInstance: HybridViewModelInstanceSpec {
  private let reference: RiveInstanceReference
  var viewModelInstance: ViewModelInstance? { reference.value }
  func requireInstance() throws -> ViewModelInstance { try reference.get() }

  func dispose() {
    reference.release()
    fileReference.release()
  }

  let worker: Worker
  private let _instanceName: String
  private let fileReference: DisposableReference<File>
  private let vmName: String?

  init(viewModelInstance: ViewModelInstance, worker: Worker, instanceName: String = "", file: File? = nil, vmName: String? = nil) {
    self.reference = RiveInstanceReference(viewModelInstance)
    self.worker = worker
    self._instanceName = instanceName
    self.fileReference = DisposableReference(file)
    self.vmName = vmName
  }

  var instanceName: String { _instanceName }

  func getPropertiesAsync() throws -> Promise<[ViewModelPropertyInfo]> {
    // "No metadata" must not read as "no properties" — instances obtained
    // via nested paths, list items, or the view don't carry their file and
    // ViewModel name on this backend.
    guard let file = fileReference.value, let vmName = vmName else {
      return Promise.rejected(
        withError: RuntimeError.error(
          withMessage:
            "getPropertiesAsync is unavailable for this instance: its ViewModel "
            + "metadata is unknown (nested/list/view-obtained instances). Query the "
            + "ViewModel it was created from instead."))
    }
    return Promise.async {
      let props = try await file.getProperties(of: vmName)
      return props.map { ViewModelPropertyInfo(name: $0.name, type: mapPropertyType($0.type)) }
    }
  }

  // Note: Unlike legacy API, experimental API can't sync-validate if property exists
  // Non-existent properties return wrapper objects that fail on getValue()
  // This is a known limitation documented in EXPERIMENTAL_IOS_API.md

  func numberProperty(path: String) throws -> (any HybridViewModelNumberPropertySpec)? {
    return HybridViewModelNumberProperty(instance: try requireInstance(), path: path)
  }

  func stringProperty(path: String) throws -> (any HybridViewModelStringPropertySpec)? {
    return HybridViewModelStringProperty(instance: try requireInstance(), path: path)
  }

  func booleanProperty(path: String) throws -> (any HybridViewModelBooleanPropertySpec)? {
    return HybridViewModelBooleanProperty(instance: try requireInstance(), path: path)
  }

  func colorProperty(path: String) throws -> (any HybridViewModelColorPropertySpec)? {
    return HybridViewModelColorProperty(instance: try requireInstance(), path: path)
  }

  func enumProperty(path: String) throws -> (any HybridViewModelEnumPropertySpec)? {
    return HybridViewModelEnumProperty(instance: try requireInstance(), path: path)
  }

  func triggerProperty(path: String) throws -> (any HybridViewModelTriggerPropertySpec)? {
    return HybridViewModelTriggerProperty(instance: try requireInstance(), path: path)
  }

  func imageProperty(path: String) throws -> (any HybridViewModelImagePropertySpec)? {
    return HybridViewModelImageProperty(instance: try requireInstance(), path: path, worker: worker)
  }

  func listProperty(path: String) throws -> (any HybridViewModelListPropertySpec)? {
    return HybridViewModelListProperty(instance: try requireInstance(), path: path, worker: worker)
  }

  func artboardProperty(path: String) throws -> (any HybridViewModelArtboardPropertySpec)? {
    return HybridViewModelArtboardProperty(instance: try requireInstance(), path: path)
  }

  private func viewModelImpl(path: String) async throws -> (any HybridViewModelInstanceSpec)? {
    let prop = ViewModelInstanceProperty(path: path)
    do {
      let vmi = try await self.requireInstance().value(of: prop)
      return HybridViewModelInstance(viewModelInstance: vmi, worker: self.worker)
    } catch {
      RiveLog.e("ViewModelInstance", "viewModel(path: '\(path)') failed: \(error)")
      return nil
    }
  }

  // Deprecated: Use viewModelAsync instead
  func viewModel(path: String) throws -> (any HybridViewModelInstanceSpec)? {
    DeprecationWarning.warn("viewModel", replacement: "viewModelAsync")
    return try blockingAsync { try await self.viewModelImpl(path: path) }
  }

  func viewModelAsync(path: String) throws -> Promise<(any HybridViewModelInstanceSpec)?> {
    return Promise.async { try await self.viewModelImpl(path: path) }
  }

  func replaceViewModel(path: String, instance: any HybridViewModelInstanceSpec) throws {
    guard let hybridInstance = instance as? HybridViewModelInstance else {
      throw RuntimeError.error(withMessage: "Invalid ViewModelInstance provided to replaceViewModel")
    }
    let prop = ViewModelInstanceProperty(path: path)
    let vmi = try hybridInstance.requireInstance()
    let inst = try requireInstance()
    Task { @MainActor in
      inst.setValue(of: prop, to: vmi)
    }
  }
}

typealias RiveInstanceReference = DisposableReference<ViewModelInstance>

extension DisposableReference where Value == ViewModelInstance {
  func get() throws -> ViewModelInstance {
    guard let instance = value else {
      throw RuntimeError.error(withMessage: "Rive ViewModelInstance has been disposed")
    }
    return instance
  }
}
