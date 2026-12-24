import ExpoModulesCore

// Écoute les appuis dès le lancement de l'app, bien avant que le JavaScript soit prêt
public class GestesSeanceSubscriber: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication, willFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    GestesFile.shared.ecouter()
    return true
  }
  public func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    GestesFile.shared.ecouter()
    return true
  }
}
