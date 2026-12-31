# Classement « conseillé » (dev/src/conseil.js, cahier 2026-12-09 § 3) : règles seules, dans Node.
# Lancer depuis dev/ : python3 testconseil.py
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
src = lambda f: open(os.path.join(D, "src", f), encoding="utf-8").read()
code = "const todayKey = () => '2026-12-09', mLb = () => false, exNomCalc = x => x.name;\n" + src("douleurs.js") + src("conseil.js") + r"""
const E = { // candidats pour remplacer un développé (charges : e épaule, c coude, p poignet)
  bench_press:  { id: 'bench_press',  sim: 15, art: artParse('e3c2p1'), guided: false, done: true,  niv: 1, pop: 0 },
  db_bench:     { id: 'db_bench',     sim: 14, art: artParse('e2c1'),   guided: false, done: true,  niv: 1, pop: 0 },
  db_neutral:   { id: 'db_neutral',   sim: 13, art: artParse('e2c1'),   guided: false, done: false, niv: 1, pop: 1 },
  smith_bench:  { id: 'smith_bench',  sim: 13, art: artParse('e2c2p1'), guided: true,  done: false, niv: 1, pop: 1 },
  machine:      { id: 'machine',      sim: 12, art: artParse('e1c1'),   guided: true,  done: false, niv: 1, pop: 0 },
  pushups:      { id: 'pushups',      sim: 9,  art: artParse('e2p2'),   guided: false, done: false, niv: 1, pop: 0 },
  dips:         { id: 'dips',         sim: 8,  art: artParse('e3c2'),   guided: false, done: true,  niv: 2, pop: 0 },
  incline_bar:  { id: 'incline_bar',  sim: 11, art: artParse('e3c2p1'), guided: false, done: true,  niv: 1, pop: 0 },
};
const C = ids => ids.map(k => E[k]);
const SH = l => [{ zone: 'epaule', level: l }];
const FROM_DB = { art: artParse('e2c1') }, FROM_BAR = { art: artParse('e3c2p1') };
const ids = r => r.list.map(c => c.id);
const out = {};
// 1) douleur à l'épaule (moyenne), on remplace les haltères : le développé couché barre n'est jamais conseillé, la machine passe devant
const all1 = ['bench_press', 'db_neutral', 'smith_bench', 'machine', 'pushups', 'dips', 'incline_bar'];
const r1 = rankAlts(C(all1), { pains: SH(2), level: 2, from: FROM_DB });
out.r1 = { best: r1.best && r1.best.id, why: r1.best && r1.best.why, list: ids(r1), risky: r1.risky.map(c => c.id), benchRisk: (r1.risky.find(c => c.id === 'bench_press') || {}).risk };
// 2) même cas pour tous les niveaux et toutes les intensités : bench_press jamais conseillé
out.neverBench = [1, 2, 3].every(lv => [1, 2, 3].every(l => { const r = rankAlts(C(all1), { pains: SH(l), level: lv, from: FROM_DB }); return !(r.best && r.best.id === 'bench_press') && !ids(r).includes('bench_press'); }));
// 3) douleur légère : les haltères prise neutre (épaule 2) restent prenables ; on remplace la barre → haltères déjà faits « doux pour l'épaule »
const r3 = rankAlts(C(['db_bench', 'db_neutral', 'smith_bench', 'machine', 'pushups', 'dips', 'incline_bar']), { pains: SH(1), level: 2, from: FROM_BAR });
out.r3 = { best: r3.best.id, why: r3.best.why, neutralOk: ids(r3).includes('db_neutral'), risky: r3.risky.map(c => c.id) };
// 4) sans douleur : l'exercice déjà fait reste conseillé, et rien ne change par rapport à « pas de douleur du tout »
const base = ['db_bench', 'db_neutral', 'smith_bench', 'machine', 'pushups', 'dips', 'incline_bar'];
const r4 = rankAlts(C(base), { pains: [], level: 2, from: FROM_BAR }), r4b = rankAlts(C(base), { level: 2, from: FROM_BAR });
out.r4 = { best: r4.best.id, why: r4.best.why, same: JSON.stringify(ids(r4)) === JSON.stringify(ids(r4b)), risky: r4.risky.length };
// 5) débutant qui n'a rien fait : le guidé d'abord
const fresh = base.map(k => Object.assign({}, E[k], { done: false }));
const r5 = rankAlts(fresh, { pains: [], level: 1, from: FROM_BAR }); out.r5 = { best: r5.best.id, why: r5.best.why };
// 6) confirmé qui n'a rien fait : pas de préférence guidé → le plus courant le plus proche
const r6 = rankAlts(fresh, { pains: [], level: 3, from: FROM_BAR }); out.r6 = { best: r6.best.id, why: r6.best.why };
// 7) tout est à risque : personne n'est conseillé, tout passe dans ⚠
const r7 = rankAlts(C(['bench_press', 'dips', 'incline_bar']), { pains: SH(2), level: 2, from: FROM_DB }); out.r7 = { best: r7.best, n: r7.list.length, risky: r7.risky.map(c => c.id) };
// 8) douleur au genou en remplaçant un développé : pas de « doux pour le genou »
const r8 = rankAlts(C(base), { pains: [{ zone: 'genou', level: 3 }], level: 2, from: FROM_BAR }); out.r8 = { best: r8.best.id, why: r8.best.why };
// 9) un exercice plus dur que le niveau passe derrière (même palier, pas fait)
const hard = [Object.assign({}, E.db_neutral, { id: 'hard', niv: 3, pop: 0, sim: 13 }), Object.assign({}, E.db_neutral, { id: 'easy', niv: 1, pop: 1, sim: 12 })];
out.r9 = ids(rankAlts(hard, { level: 2 }));
// 10) « Autre » (texte libre) ne change rien
out.r10 = JSON.stringify(ids(rankAlts(C(base), { pains: [{ zone: 'autre', level: 3, txt: 'talon' }], level: 2, from: FROM_BAR }))) === JSON.stringify(ids(r4));
// poids de départ et ligne grise
out.guess = [startGuess(85, 'barre', 'machine'), startGuess(85, 'barre', 'halteres'), startGuess(85, 'barre', 'smith'), startGuess(null, 'barre', 'machine'),
  startGuess(85, 'barre', 'corps'), startGuess(30, 'halteres', 'barre'), startGuess(2, 'barre', 'halteres')];
// règles de Vuthy (10/12) : machine et poulie −20 % ; poulie à une poignée par main = comme des haltères ; d'une machine / poulie vers plus lourd : rien
out.guess2 = [startGuess(85, 'barre', 'poulie'), startGuess(85, 'barre', 'poulie1'), startGuess(100, 'machine', 'barre'), startGuess(60, 'poulie', 'machine'),
  startGuess(30, 'poulie', 'halteres'), startGuess(10, 'poulie1', 'halteres'), startGuess(15, 'poulie1', 'machine'), startGuess(30, 'halteres', 'machine')];
out.line = [altLineText({ n: 2, txt: '36 kg × 8' }, null), altLineText({ n: 1, txt: '36 kg × 8' }, 70), altLineText(null, 67.5), altLineText(null, null, true), altLineText(null, null)];
// la ligne d'un remplaçant : un poids seulement pour le même mouvement avec un autre matériel ; séries de travail, pas un record à 1-3 reps
const EX = { bp: { name: 'Développé couché barre', eq: 'barre', fam: 'Développé couché' }, dbp: { name: 'Développé couché haltères', eq: 'halteres', fam: 'Développé couché' },
  mach: { name: 'Chest press machine', eq: 'machine', fam: 'Développé couché' }, cab: { name: 'Développé couché (poulie)', eq: 'poulie', fam: 'Développé couché' },
  close: { name: 'Développé couché prise serrée', eq: 'barre', fam: 'Développé couché' }, fly: { name: 'Écarté haltères', eq: 'halteres', fam: 'Écarté' },
  pd: { name: 'Tirage vertical prise large (poulie)', eq: 'poulie', fam: 'Tirage vertical' }, pdm: { name: 'Tirage vertical (machine guidée)', eq: 'machine', fam: 'Tirage vertical' },
  pd1: { name: 'Tirage vertical unilatéral (poulie)', eq: 'poulie', fam: 'Tirage vertical' }, pu: { name: 'Pompes', eq: 'corps', fam: 'Pompes' },
  root: { name: 'Curl marteau corde', eq: 'poulie' }, v_root_halteres: { name: 'Curl marteau haltères', eq: 'halteres', parent: 'root' },
  v_dbp_alterne: { name: 'Alterné', eq: 'halteres', parent: 'dbp' },
  lr: { name: 'Élévation latérale unilatérale (poulie)', eq: 'poulie' }, v_lr_dos: { name: 'Câble derrière le dos', eq: 'poulie', parent: 'lr' }, v_root_dos: { name: 'Dos au câble', eq: 'poulie', parent: 'root' } };
const EX_DB = { root: ['poulie', null, []], dbp: ['halteres', null, []], lr: ['poulie', null, []] }, getEx = id => EX[id] || {}, exAny = getEx, exFicheOf = () => null, mtOf = () => 'wr', fmtSet = s => `${s.w} kg × ${s.r}`;
const HIST = { bp: [{ sets: [{ w: 40, r: 10, wu: true }, { w: 100, r: 2 }, { w: 80, r: 8 }, { w: 80, r: 7 }] }, { sets: [{ w: 90, r: 8 }] }], pd: [{ sets: [{ w: 60, r: 10 }] }],
  root: [{ sets: [{ w: 30, r: 10 }] }] };
const exerciseHistory = id => HIST[id] || [];
out.from = altFrom('bp'); out.keys = [loadKeyOf('cab'), loadKeyOf('pd'), loadKeyOf('pd1'), loadKeyOf('mach'), loadKeyOf('v_lr_dos'), loadKeyOf('v_root_dos')];
out.same = [sameMove('bp', 'dbp'), sameMove('bp', 'fly'), sameMove('root', 'v_root_halteres'), sameMove('bp', 'bp'), sameMove('bp', 'pu'), sameMove('bp', 'v_dbp_alterne'), sameMove('fly', 'v_dbp_alterne')];
out.alt = ['dbp', 'mach', 'cab', 'close', 'fly', 'pu'].map(id => altLine(id, altFrom('bp')));
out.alt2 = [altLine('pdm', altFrom('pd')), altLine('pd1', altFrom('pd')), altLine('v_root_halteres', altFrom('root')), altLine('dbp', { top: 80, eq: 'barre' }), altLine('dbp', null)];
// « Prendre » : le poids de départ posé sur la ligne de la séance (même mouvement, autre matériel ; sinon rien)
out.start = [startFor('dbp', altFrom('bp')), startFor('fly', altFrom('bp')), startFor('close', altFrom('bp')), startFor('pu', altFrom('bp')), startFor('dbp', null)];
out.live = [liveStart({ id: 'bp' }, 'dbp'), liveStart({ id: 'bp' }, 'fly'), liveStart({ id: 'mach', from: 'bp' }, 'dbp'), liveStart({ id: 'mach' }, 'dbp'), liveStart(null, 'dbp'), liveStart({ id: 'bp' }, null)];
// variante jamais faite déjà dans la séance (sans « Prendre ») : à partir de la variante du même mouvement faite le plus récemment
const WK = [{ ex: [{ id: 'pd', sets: [{ w: 60, r: 10 }] }, { id: 'mach', sets: [] }] }, { ex: [{ id: 'bp', sets: [{ w: 80, r: 8 }] }, { id: 'root', sets: [{ w: 30, r: 10 }] }] }];
const workouts = () => WK;
out.sea = [seanceStart('dbp'), seanceStart('close'), seanceStart('pdm'), seanceStart('pu'), seanceStart('v_root_halteres'), seanceStart('fly'), seanceStart(null)];
out.lineSt = [lineStart({ id: 'dbp' }), lineStart({ id: 'dbp', start: 22 }), lineStart({ id: 'dbp', from: 'fly' }), lineStart(null)];
WK.unshift({ ex: [{ id: 'close', sets: [{ w: 60, r: 8 }] }] }); HIST.close = [{ sets: [{ w: 60, r: 8 }] }]; out.sea2 = seanceStart('dbp'); WK.shift(); delete HIST.close;
HIST.dbp = [{ sets: [{ w: 30, r: 8 }, { w: 30, r: 8 }] }]; out.done = altLine('dbp', altFrom('bp')); out.liveDone = liveStart({ id: 'bp' }, 'dbp'); out.seaDone = [seanceStart('dbp'), lineStart({ id: 'dbp' })];
HIST.bp = [{ sets: [{ w: 100, r: 2 }, { w: 105, r: 1 }] }]; out.record = [altFrom('bp').top, altLine('mach', altFrom('bp'))];
console.log(JSON.stringify(out));
"""
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
r = subprocess.run([NODE, "-"], input=code, capture_output=True, text=True, encoding="utf-8")  # par l'entrée : sous Windows la ligne de commande serait trop longue
if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
o = json.loads(r.stdout)
check("épaule moyenne : la machine passe devant, « doux pour l'épaule »", o["r1"]["best"] == "machine" and o["r1"]["why"] == "doux pour l'épaule", o["r1"])
check("épaule moyenne : développé couché barre dans ⚠, pas dans les suggestions", "bench_press" in o["r1"]["risky"] and "bench_press" not in o["r1"]["list"] and o["r1"]["benchRisk"] == ["epaule"], o["r1"])
check("développé couché barre jamais conseillé (3 niveaux × 3 intensités)", o["neverBench"] is True)
check("épaule légère : haltères déjà faits conseillés « doux pour l'épaule »", o["r3"]["best"] == "db_bench" and o["r3"]["why"] == "doux pour l'épaule" and o["r3"]["neutralOk"], o["r3"])
check("épaule légère : seulement les charges 3 dans ⚠", sorted(o["r3"]["risky"]) == ["dips", "incline_bar"], o["r3"]["risky"])
check("sans douleur : l'exercice déjà fait reste conseillé", o["r4"]["best"] == "db_bench" and o["r4"]["why"] == "tu l'as déjà fait" and o["r4"]["risky"] == 0, o["r4"])
check("sans douleur : même ordre que sans liste de douleurs", o["r4"]["same"] is True)
check("débutant : « guidé, idéal pour débuter »", o["r5"]["best"] in ("smith_bench", "machine") and o["r5"]["why"] == "guidé, idéal pour débuter", o["r5"])
check("confirmé : le plus courant et le plus proche", o["r6"]["best"] == "db_bench" and o["r6"]["why"] == "le plus courant", o["r6"])
check("tout à risque : aucun conseillé, tout dans ⚠", o["r7"]["best"] is None and o["r7"]["n"] == 0 and len(o["r7"]["risky"]) == 3, o["r7"])
check("douleur au genou en remplaçant un développé : pas de « doux pour le genou »", o["r8"]["best"] == "db_bench" and o["r8"]["why"] == "tu l'as déjà fait", o["r8"])
check("plus dur que son niveau : derrière", o["r9"] == ["easy", "hard"], o["r9"])
check("« Autre » ne change pas le classement", o["r10"] is True)
check("poids de départ (machine 67,5 : −20 % ; haltères 30 par main ; Smith 67,5 ; rien ; corps ; retour à la barre ; minimum)", o["guess"] == [67.5, 30, 67.5, None, None, 67.5, 2], o["guess"])
check("« Prendre » : poids de départ seulement pour le même mouvement avec un autre matériel (haltères 28 ; écarté, prise serrée, pompes, sans origine : rien)",
      o["start"] == [28, None, None, None, None], o["start"])
check("« Prendre » : part de l'exercice remplacé (28), ou de celui d'origine s'il n'a jamais été fait (deux échanges de suite) ; sinon rien",
      o["live"] == [28, None, 28, None, None, None], o["live"])
check("« Prendre » : déjà fait une fois → plus de poids de départ", o["liveDone"] is None, o["liveDone"])
check("variante jamais faite déjà dans la séance : mêmes règles, à partir de la variante du même mouvement (barre 80 → haltères 28)",
      o["sea"] == [28, None, None, None, 12, None, None], o["sea"])
check("… la variante faite le plus récemment sert de départ (barre prise serrée 60 → haltères 20)", o["sea2"] == 20, o["sea2"])
check("ligne de la séance : poids noté par « Prendre » d'abord ; un échange sans chiffre reste sans chiffre", o["lineSt"] == [28, 22, None, None], o["lineSt"])
check("… déjà fait une fois → plus de poids de départ", o["seaDone"] == [None, None], o["seaDone"])
check("poids de départ : poulie 40 (60 %, −20 %), poulie par main 25 (40 %, −20 %), machine → barre 80, poulie → machine rien, poulie → haltères 12 (la moitié au plus), poulie par main → haltères 8, → machine rien, haltères → machine 60",
      o["guess2"] == [40, 25, 80, None, 12, 8, None, 60], o["guess2"])
check("ligne grise : « environ » devant le poids", o["line"] == ["ta dernière fois : 2 × 36 kg × 8", "ta dernière fois : 36 kg × 8", "jamais fait · on part à environ 67,5 kg", "poids du corps", "jamais fait"], o["line"])
check("exercice remplacé : séries de travail de la dernière séance (80 kg), pas l'échauffement ni la série à 2 reps ni la séance d'avant", o["from"] == {"id": "bp", "top": 80, "eq": "barre"}, o["from"])
check("poulie à une poignée par main (développé, unilatéral) ≠ poulie à une barre ; une variante sans nom parlant suit son exercice de départ",
      o["keys"] == ["poulie1", "poulie", "poulie1", "machine", "poulie1", "poulie"], o["keys"])
check("même mouvement : même famille, variante du même exercice, variante d'un exercice de la même famille ; pas un autre mouvement ni lui-même", o["same"] == [True, False, True, False, False, True, False], o["same"])
check("même mouvement, autre matériel : « on part à environ … » (haltères 28, machine 62,5, poulie par main 25) ; même matériel ou autre mouvement : « jamais fait » ; poids du corps",
      o["alt"] == ["jamais fait · on part à environ 28 kg", "jamais fait · on part à environ 62,5 kg", "jamais fait · on part à environ 25 kg", "jamais fait", "jamais fait", "poids du corps"], o["alt"])
check("poulie → machine : rien ; poulie → poulie : rien ; variante (corde 30 → haltères 12) ; sans l'exercice remplacé : rien",
      o["alt2"] == ["jamais fait", "jamais fait", "jamais fait · on part à environ 12 kg", "jamais fait", "jamais fait"], o["alt2"])
check("déjà fait une fois : seulement ce qu'il a vraiment fait", o["done"] == "ta dernière fois : 2 × 30 kg × 8", o["done"])
check("seulement des séries de 1 à 3 reps : pas de poids de départ", o["record"] == [None, "jamais fait"], o["record"])
print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
sys.exit(1 if RES["bad"] else 0)
