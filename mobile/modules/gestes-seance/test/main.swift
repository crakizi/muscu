// Essai de GestesFile.swift sur le Mac, sans Xcode : modules/gestes-seance/test/lancer.sh
import Foundation

let nom = "test-gestes-\(UUID().uuidString)", mem = UserDefaults(suiteName: nom)!
let f = GestesFile(memoire: mem)
var appels = 0; f.surAppui = { appels += 1 }
f.ecouter(); f.ecouter() // deux fois : un seul enregistrement par appui
func appui(_ source: String?, _ cible: String?) { // exactement ce que fait WidgetsEvents.sendNotification
  let data: [String: Any] = ["source": source as Any, "target": cible as Any, "timestamp": 1_800_000_000_123, "type": "ExpoWidgetsUserInteraction"]
  NotificationCenter.default.post(name: GestesFile.signal, object: nil, userInfo: ["eventData": data] as [String: Any])
}
func verifier(_ ok: Bool, _ quoi: String) { print(ok ? "ok   \(quoi)" : "RATÉ \(quoi)"); if !ok { exit(1) } }

// « source » = l'identifiant de l'activité (WidgetLiveActivity.swift), jamais le nom de la carte
let geste = "{\"k\":\"f\",\"s\":\"w-1\"}", activite = UUID().uuidString
appui(activite, geste); appui(activite, geste); appui("AutreWidget", "x"); appui("AutreWidget", "{\"k\":\"f\"}"); appui(activite, nil)
var l = f.lire()
verifier(l.count == 2, "deux appuis gardés, les autres widgets et un appui vide ignorés")
verifier(Set(l.map { $0["id"] as! String }).count == 2, "un numéro différent par appui")
verifier(l[0]["at"] as? Int == 1_800_000_000_123 && l[0]["cible"] as? String == geste, "heure et geste gardés")
verifier(appels == 2, "le JavaScript est prévenu à chaque appui")
verifier(GestesFile(memoire: UserDefaults(suiteName: nom)!).lire().count == 2, "relus par une app relancée")
f.effacer([l[0]["id"] as! String]); l = f.lire()
verifier(l.count == 1, "seul l'appui joué est effacé")
for k in 0..<300 { f.ajouter(cible: "\(k)", at: k) }
verifier(f.lire().count == 200 && f.lire().last?["cible"] as? String == "299", "file bornée, les plus récents gardés")
DispatchQueue.concurrentPerform(iterations: 100) { k in f.effacer(["rien"]); f.ajouter(cible: "p\(k)", at: k) }
verifier(f.lire().suffix(100).allSatisfy { ($0["cible"] as! String).hasPrefix("p") }, "appuis en même temps : aucun perdu")
f.fini(); mem.removePersistentDomain(forName: nom)
