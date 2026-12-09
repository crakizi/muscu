# Classement « conseillé » (dev/src/conseil.js, cahier 2026-12-09 § 3) : règles seules, dans Node.
# Lancer depuis dev/ : python3 testconseil.py
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
NODE = next((p for p in ["/Users/vuthy/.local/node/bin/node", "/usr/local/bin/node", "/opt/homebrew/bin/node"] if os.path.exists(p)), "node")
src = lambda f: open(os.path.join(D, "src", f), encoding="utf-8").read()
code = "const todayKey = () => '2026-12-09';\n" + src("douleurs.js") + src("conseil.js") + r"""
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
out.line = [altLineText({ n: 2, txt: '36 kg × 8' }, null), altLineText({ n: 1, txt: '36 kg × 8' }, 70), altLineText(null, 67.5), altLineText(null, null, true), altLineText(null, null)];
console.log(JSON.stringify(out));
"""
RES = {"ok": 0, "bad": []}
def check(name, cond, info=""):
  print(("OK   " if cond else "FAIL ") + name + (f"  ({info})" if info != "" else ""))
  if cond: RES["ok"] += 1
  else: RES["bad"].append(name)
r = subprocess.run([NODE, "-e", code], capture_output=True, text=True)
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
check("poids de départ (machine 75, haltères 30 par main, Smith 67,5, rien, corps, retour à la barre, minimum)", o["guess"] == [75, 30, 67.5, None, None, 67.5, 2], o["guess"])
check("ligne grise", o["line"] == ["ta dernière fois : 2 × 36 kg × 8", "ta dernière fois : 36 kg × 8", "jamais fait · on part à 67,5 kg", "poids du corps", "jamais fait"], o["line"])
print(f"\nOK {RES['ok']}/{RES['ok'] + len(RES['bad'])}  ÉCHECS : {RES['bad']}")
sys.exit(1 if RES["bad"] else 0)
