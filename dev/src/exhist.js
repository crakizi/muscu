// Fiche exercice › Historique (bloc 3, livraison C, maquette corrigée du 03/12, réponses de Vuthy du 03/12) : calculs seulement.
// 1. courbe par période (1M · 3M · 1A · Tout) et par mesure (1RM estimé · Charge max · Volume ; une seule courbe hors poids × reps),
//    avec la valeur de la dernière séance et l'évolution sur la période ;
// 2. records personnels de tous les temps (charge max, reps max, volume max série et séance, comme Liftoff et Caliber) ;
// 3. meilleure charge par nombre de reps (idée de StrengthLog) : « 6 reps » = la charge la plus lourde pour 6 reps OU PLUS (choix de Vuthy).
// L'écran : exHistHTML (core.js). Mêmes règles et mêmes cas que l'app iPhone : mobile/src/data/history.ts
// (cas communs : mobile/src/data/history.cases.json ; tests : dev/testhistoc.py et history.test.ts).
// rows = les séances de l'exercice, plus récente d'abord : [{ date, wid?, sets: [{ w, r, sec?, km? }] }] (séries de travail, ou stats),
// une ligne par séance (hcMerge).
const HC_PER = { '1M': 30, '3M': 91, '1A': 365 }; // jours ; « Tout » = tout l'historique
const HC_PERS = ['1M', '3M', '1A', 'Tout'];
const HC_MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const hcR2 = (v) => Math.round(v * 100) / 100;
// « 2 040 » (espace fine insécable des milliers), « 787,5 »
const hcBig = (v) => { const n = Math.round(mN(v)); return n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : mNum(v); };
// « 2 déc. », « 29 oct. 2025 » (l'année seulement si ce n'est pas celle d'aujourd'hui)
const hcDay = (t, now) => { const d = new Date(t); return `${d.getDate()} ${HC_MOIS[d.getMonth()]}${d.getFullYear() !== new Date(now).getFullYear() ? ` ${d.getFullYear()}` : ''}`; };

const hcMetrics = (mt) => (mt === 'wr' ? ['rm', 'load', 'vol'] : ['rm']);
const hcMetLabel = (met, mt) => (met === 'load' ? 'Charge max' : met === 'vol' ? 'Volume' : curveLabel(mt));
function hcInfoText(met, mt) {
  if (met === 'load') return 'Charge max : la charge la plus lourde soulevée à chaque séance.';
  if (met === 'vol') return 'Volume : charge × reps de toutes tes séries, à chaque séance.';
  if (mt === 'wr') return '1RM estimé : la charge que tu pourrais soulever une seule fois, calculée avec ta meilleure série de chaque séance (charge × (1 + reps ÷ 30)). Ton vrai 1RM, c\'est une série d\'une seule rep : il est marqué « (vrai 1RM) » dans « Meilleure charge par nombre de reps » quand tu en as fait une.';
  if (mt === 'lest' || mt === 'assist') return 'Force estimée : comme un 1RM estimé (charge × (1 + reps ÷ 30)), en comptant ton poids du corps, plus le lest ou moins l\'aide.';
  if (mt === 'r') return 'Meilleure série : le plus de reps en une série, à chaque séance.';
  if (mt === 'time') return 'Meilleur temps : ta série la plus longue, à chaque séance.';
  return 'Plus longue distance : ta plus longue série, à chaque séance.';
}
// une ligne par séance (relecture de la livraison C) : si l'exercice revient dans la même séance (variante reprise, exercice
// ajouté deux fois), ses séries sont mises bout à bout, dans l'ordre de la séance ; même séance = même wid (sinon même date)
function hcMerge(rows) {
  const out = [], at = new Map();
  rows.forEach((x) => { const key = x.wid != null ? x.wid : x.date, o = at.get(key);
    if (o) o.sets = o.sets.concat(x.sets); else { const n = Object.assign({}, x, { sets: x.sets.slice() }); at.set(key, n); out.push(n); } });
  return out;
}
// une courbe à montrer ? (non pour un exercice noté à 0 kg : la carte de la courbe est cachée, les records restent)
const hcHasCurve = (rows, mt, bw) => hcMetrics(mt).some((m) => hcCurve(rows, mt, bw, m, 'Tout', 0).pts.length > 0);
// valeur d'une séance pour la courbe (arrondie comme elle s'affiche)
function hcPoint(sets, mt, bw, met) {
  if (met === 'load') return Math.max(0, ...sets.map((s) => mN(s.w)));
  if (met === 'vol') return mR1(sets.reduce((t, s) => t + mN(s.w) * mN(s.r), 0));
  const v = Math.max(0, ...sets.map((s) => setScore(s, mt, bw)));
  return mt === 'wr' || mt === 'lest' || mt === 'assist' ? mR1(v) : v;
}
// une valeur par séance de la période, plus ancienne d'abord ; une séance sans valeur (0 kg, ancienne série sans durée) n'est pas un point
function hcCurve(rows, mt, bw, met, per, now) {
  const from = HC_PER[per] ? now - HC_PER[per] * 864e5 : -Infinity;
  const pts = rows.filter((x) => x.date >= from && x.sets.length).map((x) => ({ date: x.date, v: hcPoint(x.sets, mt, bw, met) })).filter((p) => p.v > 0).reverse();
  const n = pts.length;
  return { pts, cur: n ? pts[n - 1].v : null, delta: n > 1 ? hcR2(pts[n - 1].v - pts[0].v) : null };
}
// 3 mois s'il y a au moins 2 séances dedans, sinon tout l'historique (pour ne pas ouvrir sur une courbe vide)
const hcDefaultPer = (rows, now) => (rows.filter((x) => x.date >= now - HC_PER['3M'] * 864e5).length >= 2 ? '3M' : 'Tout');
function hcValText(v, mt, met) {
  if (v == null) return '';
  if (met === 'vol') return `${hcBig(v)} kg`;
  if (met === 'load') return mKg(v);
  return scoreUnit(v, mt);
}
// « ↑ 12 kg », « ↓ 3 kg », « ＝ » ; rien avec une seule séance
function hcDeltaText(d, mt, met) {
  if (d == null) return '';
  if (!d) return '＝';
  const a = Math.abs(d);
  const t = met === 'vol' ? `${hcBig(a)} kg` : met === 'load' ? mKg(a) : mt === 'r' ? mReps(Math.round(a)) : mt === 'time' ? fmtSec(a) : mt === 'dist' ? `${mNum(a)} km` : mKg(mR1(a));
  return `${d > 0 ? '↑' : '↓'} ${t}`;
}
// records personnels de tous les temps : [{ k, label, val, note }] ; à égalité, la série la plus récente
function hcPRs(rows, mt, bw, now) {
  const all = [], out = [], add = (k, label, val, note) => out.push({ k, label, val, note });
  rows.forEach((x) => x.sets.forEach((s0) => { const s = mRecView(s0); if (s) all.push({ w: mN(s.w), r: mN(s.r), sec: mN(s.sec), km: mN(s.km), date: x.date }); })); // types de série (18/12) : « 6+3+2 » = sa plus longue mini-série ; partielles, négatives à part
  const best = (arr, better) => arr.reduce((b, s) => (!b || better(s, b) ? s : b), null);
  const reps = all.filter((s) => s.r > 0);
  if (mt === 'time') { const b = best(all.filter((s) => s.sec > 0), (s, o) => s.sec > o.sec); if (b) add('time', 'Durée max', fmtSec(b.sec), hcDay(b.date, now)); return out; }
  if (mt === 'dist') {
    const b = best(all.filter((s) => s.km > 0), (s, o) => s.km > o.km || (s.km === o.km && s.sec > 0 && !(o.sec > 0 && o.sec <= s.sec)));
    if (b) add('dist', 'Distance max', `${mNum(b.km)} km`, b.sec > 0 ? `en ${fmtSec(b.sec)}` : hcDay(b.date, now));
    return out;
  }
  if (mt === 'wr' || mt === 'lest') {
    const b = best(reps.filter((s) => s.w > 0), (s, o) => s.w > o.w || (s.w === o.w && s.r > o.r));
    if (b) add('charge', 'Charge max', (mt === 'lest' ? '+' : '') + mKg(b.w), `× ${b.r}`);
  }
  if (mt === 'assist') {
    const b = best(reps, (s, o) => s.w < o.w || (s.w === o.w && s.r > o.r));
    if (b) add('aid', b.w > 0 ? "Moins d'aide" : 'Sans aide', b.w > 0 ? `Aide ${mKg(b.w)}` : mReps(b.r), b.w > 0 ? `× ${b.r}` : '');
  }
  const rb = best(reps, (s, o) => s.r > o.r || (s.r === o.r && (mt === 'assist' ? s.w < o.w : s.w > o.w)));
  if (rb) {
    const note = mt === 'r' ? hcDay(rb.date, now) : mt === 'assist' ? (rb.w > 0 ? `aide ${mKg(rb.w)}` : 'sans aide')
      : mt === 'lest' ? (rb.w > 0 ? `à +${mKg(rb.w)}` : 'sans lest') : rb.w > 0 ? `à ${mKg(rb.w)}` : '';
    add('reps', 'Reps max (série)', mReps(rb.r), note);
  }
  if (mt === 'r') {
    const j = best(rows.map((x) => ({ v: x.sets.reduce((t, s) => t + mN(s.r), 0), date: x.date })).filter((x) => x.v > 0), (s, o) => s.v > o.v);
    if (j) add('repsJ', 'Reps max (séance)', mReps(j.v), hcDay(j.date, now));
  }
  if (mt === 'wr') {
    const v = best(reps.filter((s) => s.w > 0), (s, o) => s.w * s.r > o.w * o.r);
    if (v) add('volS', 'Volume max (série)', `${hcBig(v.w * v.r)} kg`, `${mNum(v.w)} × ${v.r}`);
    const j = best(rows.map((x) => ({ v: mR1(x.sets.reduce((t, s) => t + mN(s.w) * mN(s.r), 0)), date: x.date })).filter((x) => x.v > 0), (s, o) => s.v > o.v);
    if (j) add('volJ', 'Volume max (séance)', `${hcBig(j.v)} kg`, hcDay(j.date, now));
  }
  return out;
}
// meilleure charge par nombre de reps (poids × reps et lesté) : une ligne par nombre de reps déjà fait, la charge la plus lourde
// pour N reps ou plus ; « one » = cette charge a vraiment été faite en 1 rep (« vrai 1RM ») ; « isNew » = battue à la dernière séance
// (il fallait déjà une charge pour N reps ou plus avant : jamais la 1re fois) ; les lignes à 0 kg ne s'affichent pas ;
// « vrai 1RM » seulement en poids × reps (en lesté, la charge soulevée comprend le poids du corps)
function hcRepBest(rows, mt) {
  if (mt !== 'wr' && mt !== 'lest') return [];
  const sets = [], E = 1e-9;
  rows.forEach((x, k) => x.sets.forEach((s0) => { const s = mRecView(s0); if (s && mN(s.r) > 0) sets.push({ w: mN(s.w), r: mN(s.r), k }); }));
  const ns = [...new Set(sets.map((s) => s.r))].sort((a, b) => a - b);
  return ns.map((n) => {
    const ok = sets.filter((s) => s.r >= n), w = Math.max(...ok.map((s) => s.w)), prev = Math.max(0, ...ok.filter((s) => s.k > 0).map((s) => s.w));
    return { n, w, val: (mt === 'lest' ? '+' : '') + mKg(w), one: mt === 'wr' && n === 1 && sets.some((s) => s.r === 1 && s.w === w), isNew: prev > 0 && w > prev + E };
  }).filter((x) => x.w > 0);
}
