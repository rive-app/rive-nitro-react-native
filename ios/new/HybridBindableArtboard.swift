import RiveRuntime
import NitroModules

class HybridBindableArtboard: HybridBindableArtboardSpec {
  private let name: String
  private let fileReference: DisposableReference<File>
  var file: File? { fileReference.value }

  init(name: String, file: File) {
    self.name = name
    self.fileReference = DisposableReference(file)
    super.init()
  }

  var artboardName: String { name }

  func dispose() {
    fileReference.release()
  }
}
