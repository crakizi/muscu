# Douleurs et articulations (dev/src/douleurs.js, cahier 2026-12-09 § 4) : règles seules, dans Node, avec un faux Store.
# Lancer depuis dev/ : python3 testdouleurs.py
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
STUB = r"""
const window = { EX_FICHE: { bench_press: [0,0,0,0,0,0,0,0,1,0,'muscu','Développé couché','e3c2p1'], db_neutral: [0,0,0,0,0,0,0,0,1,0,'muscu','Développé haltères','e2c1'], squat: [0,0,0,0,0,0,0,0,1,0,'muscu','Squat','g3b2a2'] } };
const EX = { bench_press: {}, db_neutral: {}, v_bench_x: { parent: 'bench_press' } };
let DOCS = {}; const Store = { get(k, d) { return k in DOCS ? JSON.parse(JSON.stringify(DOCS[k])) : d; }, set(k, v) { DOCS[k] = JSON.parse(JSON.stringify(v)); } };
let TODAY = '2026-12-09'; const todayKey = () => TODAY;
let CUSTOM = { c_mine: { like: 'squat' }, c_free: {} }; const customEx = () => CUSTOM;
let PROF = {}; const profile = () => PROF; let NW = 0; const workouts = () => Array(NW).fill({});
"""
code = STUB + open(os.path.join(D, "src", "douleurs.js"), encoding="utf-8").read() + r"""
const out = {};
out.parse = artParse('e3c2p1'); out.parseBad = artParse('x9'); out.parseZero = artParse('e0g2');
out.art = [artOf('bench_press'), artOf('c_mine'), artOf('c_free'), artOf('v_bench_x'), artOf('inconnu')];
const A = { epaule: 3, coude: 2, poignet: 1 };
out.risk = [riskZones(A, [{ zone: 'epaule', level: 1 }]), riskZones(A, [{ zone: 'epaule', level: 2 }]), riskZones(A, [{ zone: 'coude', level: 2 }]),
  riskZones(A, [{ zone: 'poignet', level: 3 }]), riskZones(A, [{ zone: 'poignet', level: 2 }]), riskZones(A, [{ zone: 'coude', level: 1 }]),
  riskZones({ epaule: 2 }, [{ zone: 'epaule', level: 2 }]), riskZones({ epaule: 2 }, [{ zone: 'epaule', level: 1 }]),
  riskZones(A, [{ zone: 'poignet', level: 3 }, { zone: 'epaule', level: 2 }]), riskZones(A, [{ zone: 'autre', level: 3, txt: 'dos' }])];
// accord
out.noAgree = painAdd('epaule', 2, 'seance'); out.docNoAgree = DOCS.pains || null;
painAgree(); out.agreed = painsAgreed();
out.add = painAdd('epaule', undefined, 'seance'); out.addAgain = painAdd('epaule', 3, 'profil'); out.addBadZone = painAdd('nez', 2);
out.list1 = pains();
out.set = painSet('epaule', 1); out.setBad = painSet('epaule', 7); out.setMissing = painSet('genou', 2);
TODAY = '2026-12-10'; painAdd('autre', 2, 'profil', '  Talon droit  '); painAdd('autre', 1, 'profil', 'Mâchoire'); out.autres = pains().filter(p => p.zone === 'autre');
out.exRisk = [exRisk('bench_press'), exRisk('squat')];
// suivi : 13 j → rien ; 14 j → la plus ancienne ; « encore un peu » → repoussée
TODAY = '2026-12-22'; out.f13 = painFollowUp();
TODAY = '2026-12-23'; out.f14 = painFollowUp() && painFollowUp().zone;
painAskLater('epaule'); out.fLater = painFollowUp() && painFollowUp().zone; // autre (10/12) a 13 jours → rien
TODAY = '2026-12-24'; out.fAutre = painFollowUp() && painFollowUp().zone;
out.since = [painSinceTxt({ level: 2, since: '2026-12-02' }, '2026-12-09'), painSinceTxt({ level: 3, since: '2026-12-09' }, '2026-12-09')];
out.ago = [painAgoTxt({ zone: 'epaule', since: '2026-11-25' }, '2026-12-09'), painAgoTxt({ zone: 'genou', since: '2026-12-08' }, '2026-12-09'), painAgoTxt({ zone: 'genou', since: '2026-12-09' }, '2026-12-09')];
const rm = painRemove('epaule'); out.rm = rm && rm.zone; out.afterRm = pains().map(p => p.zone); out.restore = painRestore(rm); out.afterRestore = pains().map(p => p.zone);
out.level = []; NW = 0; out.level.push(userLevel()); NW = 5; out.level.push(userLevel()); NW = 60; out.level.push(userLevel()); NW = 200; out.level.push(userLevel()); PROF = { level: 1 }; NW = 200; out.level.push(userLevel());
out.zones = PAIN_ZONES.map(z => z.pill); out.name = [painName({ zone: 'epaule' }), painName({ zone: 'autre', txt: 'talon' })];
console.log(JSON.stringify(out));
"""
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
r = subprocess.run([NODE, "-"], input=code, capture_output=True, text=True, encoding="utf-8")
if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
o = json.loads(r.stdout)
check("charge « e3c2p1 » lue", o["parse"] == {"epaule": 3, "coude": 2, "poignet": 1}, o["parse"])
check("charge illisible → rien", o["parseBad"] == {} and o["parseZero"] == {"genou": 2}, (o["parseBad"], o["parseZero"]))
check("charge : catalogue, perso « comme », perso libre, variante, inconnu", o["art"] == [{"epaule": 3, "coude": 2, "poignet": 1}, {"genou": 3, "bas_dos": 2, "hanche": 2}, {}, {"epaule": 3, "coude": 2, "poignet": 1}, {}], o["art"])
check("légère : seulement la charge 3", o["risk"][0] == ["epaule"] and o["risk"][5] == [] and o["risk"][7] == [], o["risk"])
check("moyenne : charge 2 ou plus", o["risk"][1] == ["epaule"] and o["risk"][2] == ["coude"] and o["risk"][6] == ["epaule"] and o["risk"][4] == [], o["risk"])
check("forte : charge 1 ou plus", o["risk"][3] == ["poignet"], o["risk"])
check("plusieurs zones : la plus chargée d'abord", o["risk"][8] == ["epaule", "poignet"], o["risk"][8])
check("« Autre » ne change rien au risque", o["risk"][9] == [], o["risk"][9])
check("sans accord : rien d'enregistré", o["noAgree"] is None and o["docNoAgree"] is None, (o["noAgree"], o["docNoAgree"]))
check("accord donné", o["agreed"] is True)
check("ajout : moyenne par défaut, date, source", o["add"] == {"zone": "epaule", "level": 2, "since": "2026-12-09", "source": "seance", "lastAsk": None}, o["add"])
check("déjà là : rien ne change", o["addAgain"]["level"] == 2 and len(o["list1"]) == 1, o["addAgain"])
check("zone inconnue refusée", o["addBadZone"] is None)
check("modifier l'intensité", o["set"]["level"] == 1 and o["setBad"] is None and o["setMissing"] is None, (o["set"], o["setBad"]))
check("« Autre » : un seul, texte nettoyé", len(o["autres"]) == 1 and o["autres"][0]["txt"] == "Mâchoire", o["autres"])
check("exercice à risque (épaule légère)", o["exRisk"] == ["epaule", None], o["exRisk"])
check("suivi : rien à 13 jours", o["f13"] is None, o["f13"])
check("suivi : 14 jours → la plus ancienne", o["f14"] == "epaule", o["f14"])
check("suivi : « encore un peu » repousse de 14 jours", o["fLater"] is None, o["fLater"])
check("suivi : puis la suivante", o["fAutre"] == "autre", o["fAutre"])
check("« moyenne · depuis le 2 déc. »", o["since"] == ["moyenne · depuis le 2 déc.", "forte · depuis aujourd'hui"], o["since"])
check("« déclarée il y a 2 semaines »", o["ago"] == ["déclarée il y a 2 semaines", "déclaré il y a 1 jour", "déclaré aujourd'hui"], o["ago"])
check("« Je n'ai plus mal » retire, Annuler remet", o["rm"] == "epaule" and "epaule" not in o["afterRm"] and o["restore"] is True and "epaule" in o["afterRestore"], (o["afterRm"], o["afterRestore"]))
check("niveau : 0 séance → intermédiaire, 5 → débutant, 60 → intermédiaire, 200 → confirmé, profil d'abord", o["level"] == [2, 1, 2, 3, 1], o["level"])
check("10 zones de la maquette 1A", o["zones"] == ["Cou", "Épaules", "Coudes", "Poignets", "Haut du dos", "Bas du dos", "Hanches", "Genoux", "Chevilles", "Autre…"], o["zones"])
check("nom d'une douleur", o["name"] == ["épaule", "talon"], o["name"])
print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
sys.exit(1 if RES["bad"] else 0)
