import RiveRuntime
import NitroModules

class HybridViewModelArtboardProperty: HybridViewModelArtboardPropertySpec {
  private let reference: RiveInstanceReference
  private let prop: ArtboardProperty
  func dispose() { reference.release() }

  init(instance: ViewModelInstance, path: String) {
    self.reference = RiveInstanceReference(instance)
    self.prop = ArtboardProperty(path: path)
    super.init()
  }

  func set(artboard: (any HybridBindableArtboardSpec)?) throws {
    guard let hybridArtboard = artboard as? HybridBindableArtboard else {
      RCTLogWarn("[ArtboardProperty] set called with nil or incompatible artboard")
      return
    }

    // The caller may dispose its handle as soon as set() returns.
    guard let file = hybridArtboard.file else {
      throw RuntimeError.error(withMessage: "Rive artboard has been disposed")
    }
    let name = hybridArtboard.artboardName
    let target = try reference.get()
    let property = prop
    Task { @MainActor in
      do {
        let newArtboard = try await file.createArtboard(name)
        target.setValue(of: property, to: newArtboard)
      } catch {
        RCTLogError("[ArtboardProperty] Failed to set artboard '\(name)': \(error)")
      }
    }
  }
}
