// La file des appuis faits sur la carte de l'écran verrouillé (24/12). Seulement Foundation : vérifiable sans Xcode (test/lancer.sh).
//
// Pourquoi : quand iOS a fermé l'app, un appui la relance en arrière-plan, mais expo-widgets ne fait que prévenir le JavaScript, qui
// n'est pas encore prêt : l'appui serait perdu. On l'écrit donc ici, tout de suite, avec un numéro unique et l'heure ; le JavaScript
// lit la file quand il démarre. Cette file est la SEULE source des appuis : ne jamais écouter aussi addUserInteractionListener dans
// l'app, sinon une série compterait deux fois.
import Foundation

public final class GestesFile {
  public static let shared = GestesFile()
  // nom envoyé par expo-widgets (WidgetsModule.swift, onUserInteraction) ; un test vérifie qu'il n'a pas changé (carte-natif.test.ts)
  public static let signal = Notification.Name("onExpoWidgetsUserInteraction")
  static let cle = "muscu_gestes_seance"
  static let maximum = 200

  private let memoire: UserDefaults
  private let verrou = NSLock()
  private var ecoute = false
  private var attente: DispatchSemaphore?
  // appelé à chaque nouvel appui (module prêt) : le JavaScript vient lire la file
  public var surAppui: (() -> Void)?

  public init(memoire: UserDefaults = .standard) { self.memoire = memoire }

  // Commence à écouter ; appelé dès le lancement, avant le JavaScript. Deux appels ne comptent qu'une fois.
  public func ecouter() {
    verrou.lock(); defer { verrou.unlock() }
    if ecoute { return }
    ecoute = true
    NotificationCenter.default.addObserver(forName: Self.signal, object: nil, queue: nil) { [weak self] n in
      guard let d = n.userInfo?["eventData"] as? [String: Any], let c = d["target"] as? String, Self.deLaCarte(c) else { return }
      self?.ajouter(cible: c, at: (d["timestamp"] as? Int) ?? Int(Date().timeIntervalSince1970 * 1000))
    }
  }

  // Un geste de notre carte, reconnu à ce qu'il contient : une lettre « k » et la séance « s » (Cible, carte.ts). Jamais à « source » :
  // pour une activité en direct, expo-widgets y met l'identifiant donné par iOS, différent à chaque séance, pas le nom de la carte.
  static func deLaCarte(_ cible: String) -> Bool {
    guard let x = cible.data(using: .utf8), let o = (try? JSONSerialization.jsonObject(with: x)) as? [String: Any], let k = o["k"] as? String, k.count == 1 else { return false }
    return o["s"] is String
  }

  func ajouter(cible: String, at: Int) {
    verrou.lock()
    var l = memoire.array(forKey: Self.cle) as? [[String: Any]] ?? []
    l.append(["id": UUID().uuidString, "cible": cible, "at": at])
    memoire.set(Array(l.suffix(Self.maximum)), forKey: Self.cle)
    verrou.unlock()
    resterEveille()
    surAppui?()
  }

  public func lire() -> [[String: Any]] {
    verrou.lock(); defer { verrou.unlock() }
    return memoire.array(forKey: Self.cle) as? [[String: Any]] ?? []
  }

  // Le JavaScript a joué ET enregistré ces appuis : on peut les effacer
  public func effacer(_ ids: [String]) {
    verrou.lock(); defer { verrou.unlock() }
    let l = (memoire.array(forKey: Self.cle) as? [[String: Any]] ?? []).filter { !ids.contains($0["id"] as? String ?? "") }
    memoire.set(l, forKey: Self.cle)
  }

  // Demande à iOS de laisser l'app travailler un peu (20 s au plus), le temps de noter la série et de redessiner la carte
  private func resterEveille() {
    #if os(iOS)
    verrou.lock()
    if attente != nil { verrou.unlock(); return }
    let s = DispatchSemaphore(value: 0); attente = s
    verrou.unlock()
    ProcessInfo.processInfo.performExpiringActivity(withReason: "Noter une série depuis l'écran verrouillé") { [weak self] fini in
      if !fini { _ = s.wait(timeout: .now() + 20) } else { s.signal() }
      self?.oublier(s)
    }
    #endif
  }
  private func oublier(_ s: DispatchSemaphore) { verrou.lock(); if attente === s { attente = nil }; verrou.unlock() }

  // La carte est à jour : l'app peut se rendormir
  public func fini() { verrou.lock(); let s = attente; attente = nil; verrou.unlock(); s?.signal() }
}
