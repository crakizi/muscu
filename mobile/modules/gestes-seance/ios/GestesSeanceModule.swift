import ExpoModulesCore

public final class GestesSeanceModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GestesSeance")
    Events("appui")

    OnCreate {
      GestesFile.shared.ecouter()
      GestesFile.shared.surAppui = { [weak self] in self?.sendEvent("appui", [:]) }
    }
    OnDestroy { GestesFile.shared.surAppui = nil }

    Function("lire") { () -> [[String: Any]] in GestesFile.shared.lire() }
    Function("effacer") { (ids: [String]) in GestesFile.shared.effacer(ids) }
    Function("fini") { GestesFile.shared.fini() }
  }
}
