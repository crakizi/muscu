// Types de mesure en séance (livraison 3b du bloc Exercices, option B choisie par Vuthy le 30/11) : la carte, les ▲ ＝ ▼,
// le record, la courbe et la charge conseillée suivent ce qu'on note pour l'exercice.
// Mêmes règles et mêmes cas que l'app iPhone : mobile/src/data/measure.ts (cas communs : measure.cases.json, test : testmesure.py).
//   wr Poids × reps · r Reps seules · lest Lesté (+kg) · assist Assisté (−kg) · time Durée · dist Distance
// Série : { w, r } (w = charge, 0, lest ou aide) ; durée { w: 0, r: 0, sec } ; distance { w: 0, r: 0, km, sec }.
// Noms internes en m… (mN, mR1…) : ce fichier est collé avec les autres dans le même script.
const mN = (v) => +(v) || 0;
const mR1 = (v) => Math.round(v * 10) / 10;
const mNum = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
// charges en livres (Profil › Unités, 20/12, unites.js) : seulement l'affichage ; en kg, exactement comme avant
const mLb = () => typeof uW === 'function' && uW() === 'lb';
const mKg = (v) => (mLb() ? uWTxt(v) : `${mNum(v)} kg`);
const mWN = (v) => (mLb() ? uWNum(v) : mNum(v));
const mVolU = (v, f) => (mLb() ? `${f(v / 0.45359237)} lb` : `${f(v)} kg`); // volume (kg soulevés) : en livres si les charges sont en lb
const mE1rm = (w, r) => w * (1 + r / 30); // Epley, comme le reste de l'app
const mReps = (r) => `${r} rep${r > 1 ? 's' : ''}`;
// Types de série (décision Séance 8 du 18/12) : « k » facultatif d'une série = 'd' drop set, 'f' à l'échec, et les techniques avancées
// 'rp' rest-pause, 'my' myo-reps, 'pa' pause, 'tp' tempo, 'pt' partielles, 'am' AMRAP, 'ng' négatives. Rest-pause et myo-reps s'écrivent
// « 6+3+2 » : r = le total (11, compté dans le volume et les reps de la séance) + rp = [6, 3, 2]. Pour les records, le 1RM estimé
// et la charge conseillée, une série « 6+3+2 » compte comme sa plus longue mini-série (6), et les partielles / négatives ne comptent
// pas (choix prudents V311, V312). Même règle dans l'app iPhone : mobile/src/data/measure.ts (recView), cas communs measure.cases.json.
const M_NOREC = ['pt', 'ng'];
const mRpOf = (s) => (s && Array.isArray(s.rp) && s.rp.length > 1 ? s.rp.map(mN) : null);
function mRecView(s) {
  if (!s) return null; if (!s.wu && M_NOREC.includes(s.k)) return null;
  const rp = mRpOf(s); return rp ? Object.assign({}, s, { r: Math.max(...rp) }) : s;
}
const mRepsTxt = (s) => { const rp = mRpOf(s); return rp ? rp.join('+') : String(mN(s && s.r)); };
const mRepsS = (s) => (mRpOf(s) ? `${mRepsTxt(s)} reps` : mReps(mN(s.r)));

const MT_LABEL = { wr: 'Poids × reps', r: 'Reps seules', lest: 'Lesté (+kg)', assist: 'Assisté (−kg)', time: 'Durée', dist: 'Distance' };
const asMt = v => (typeof v === 'string' && v in MT_LABEL ? v : 'wr');

// « 45 s », « 1:30 », « 1:02:05 »
function fmtSec(sec) {
  const s = Math.max(0, Math.round(mN(sec)));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = (v) => String(v).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`;
}

const isWorkSet = (s) => !s.wu && (mN(s.r) > 0 || mN(s.sec) > 0 || mN(s.km) > 0);

function fmtSet(s, mt) {
  const w = mN(s.w), r = mRepsTxt(s);
  if (mt === 'r') return mRepsS(s);
  if (mt === 'lest') return w > 0 ? `+${mKg(w)} × ${r}` : mRepsS(s);
  if (mt === 'assist') return w > 0 ? `Aide ${mKg(w)} × ${r}` : mRepsS(s);
  // série notée avant la 3b avec la carte poids × reps (pas de durée / distance) : on l'affiche telle quelle
  if ((mt === 'time' && !(mN(s.sec) > 0)) || (mt === 'dist' && !(mN(s.km) > 0))) return w > 0 ? `${mKg(w)} × ${r}` : mRepsS(s);
  if (mt === 'time') return fmtSec(mN(s.sec));
  if (mt === 'dist') return mN(s.sec) > 0 ? `${mNum(mN(s.km))} km · ${fmtSec(mN(s.sec))}` : `${mNum(mN(s.km))} km`;
  return `${mKg(w)} × ${r}`;
}
function fmtShort(s, mt) {
  const w = mN(s.w), r = mRepsTxt(s);
  if (mt === 'r') return mRepsS(s);
  if (mt === 'lest') return w > 0 ? `+${mWN(w)}×${r}` : mRepsS(s);
  if (mt === 'assist') return w > 0 ? `−${mWN(w)}×${r}` : mRepsS(s);
  if ((mt === 'time' && !(mN(s.sec) > 0)) || (mt === 'dist' && !(mN(s.km) > 0))) return w > 0 ? `${mWN(w)}×${r}` : mRepsS(s);
  if (mt === 'time') return fmtSec(mN(s.sec));
  if (mt === 'dist') return `${mNum(mN(s.km))} km`;
  return `${mWN(w)}×${r}`;
}

// score d'une série (record, courbe) : lesté / assisté comptent le poids du corps, pour que moins d'aide = mieux
function setScore(s, mt, bw) {
  s = mRecView(s); if (!s) return 0; // partielles, négatives : pas de score ; « 6+3+2 » : sa plus longue mini-série
  const w = mN(s.w), r = mN(s.r), b = mN(bw) || 75;
  if (mt === 'r') return r;
  if (mt === 'time') return mN(s.sec);
  if (mt === 'dist') return mN(s.km);
  if (mt === 'lest') return mE1rm(b + w, r);
  if (mt === 'assist') return mE1rm(Math.max(0, b - w), r);
  return mE1rm(w, r);
}
// Records (bloc 3, maquette corrigée du 03/12 au soir, choix de Vuthy) : un record = une vraie série qui bat TOUTES les séries
// d'avant, avec son type écrit en clair (plus de « 1RM » trompeur : le 1RM estimé reste pour les courbes) :
//  · charge max : plus lourd (poids × reps, lesté ; > 0 kg) ; fait en 1 rep : « 1 rep (vrai 1RM) » ;
//  · moins d'aide (assisté ; « sans aide » à 0) ;
//  · reps max : le plus de reps en une série, toutes charges confondues (comme Liftoff et Caliber) ;
//  · volume max (série) : le plus de kg × reps en une série (poids × reps) ;
//  · durée max, distance max (il faut une durée / une distance avant : pas d'anciennes séries poids × reps).
// Jamais la 1re fois (prior = null), égalité exclue. Une série qui bat plusieurs records : le 1er de la liste ci-dessus.
// prior = les maxima des séries d'avant (recordPrior), passe tel quel par le pont iPhone (JSON : « aucune aide » = null).
const REC_LABELS = { charge: 'charge max', one: '1 rep (vrai 1RM)', aid: "moins d'aide", reps: 'reps max', volume: 'volume max (série)', time: 'durée max', dist: 'distance max' };
function recordPrior(sets, base) {
  const p = base ? Object.assign({}, base) : { nR: 0, maxW: 0, maxR: 0, maxVol: 0, minAid: null, maxSec: 0, maxKm: 0 };
  (sets || []).forEach((s0) => {
    const s = mRecView(s0); if (!s) return;
    const w = mN(s.w), r = mN(s.r);
    if (r > 0) { p.nR++; p.maxW = Math.max(p.maxW, w); p.maxR = Math.max(p.maxR, r); p.maxVol = Math.max(p.maxVol, w * r); p.minAid = p.minAid == null ? w : Math.min(p.minAid, w); }
    p.maxSec = Math.max(p.maxSec, mN(s.sec)); p.maxKm = Math.max(p.maxKm, mN(s.km));
  });
  return p;
}
// tous les records battus par une série, dans l'ordre de la liste
function recordKinds(s, p, mt) {
  const out = []; s = mRecView(s); if (!s) return out;
  const E = 1e-9, w = mN(s.w), r = mN(s.r);
  if (!p) return out;
  if (mt === 'time') return mN(s.sec) > 0 && p.maxSec > 0 && mN(s.sec) > p.maxSec + E ? ['time'] : out;
  if (mt === 'dist') return mN(s.km) > 0 && p.maxKm > 0 && mN(s.km) > p.maxKm + E ? ['dist'] : out;
  if (!(r > 0) || !(p.nR > 0)) return out;
  if ((mt === 'wr' || mt === 'lest') && w > 0 && w > p.maxW + E) out.push(mt === 'wr' && r === 1 ? 'one' : 'charge');
  if (mt === 'assist' && p.minAid != null && w < p.minAid - E) out.push('aid');
  if (r > p.maxR) out.push('reps');
  if (mt === 'wr' && w > 0 && w * r > p.maxVol + E) out.push('volume');
  return out;
}
const recordKind = (s, p, mt) => recordKinds(s, p, mt)[0] || null;
const recordLabel = (k, s) => (k === 'aid' && !(mN(s && s.w) > 0) ? 'sans aide' : REC_LABELS[k] || 'record');
// message « Nouveau record » pendant la séance : les maxima comptent les séances d'avant (base) ET les séries déjà notées
// aujourd'hui (today : un seul message par record) ; mais « jamais la 1re fois » (déjà des reps, une durée, une distance, une
// aide avant) se lit sur les séances d'avant seulement, comme l'écran Records (recordLog) — relecture du 03/12 au soir :
// sinon la 1re séance après un changement de type de mesure annonçait un record que l'écran Records ne montre pas.
function recordKindLive(s, base, today, mt) {
  if (!base) return null;
  const ok = k => (k === 'time' ? base.maxSec > 0 : k === 'dist' ? base.maxKm > 0 : k === 'aid' ? base.minAid != null : base.nR > 0);
  return recordKinds(s, recordPrior(today, base), mt).find(ok) || null;
}
// ▲ ＝ ▼ d'une série par rapport à la même série la dernière fois
function setCmp(cur, prev, mt, bw) {
  if (!prev) return null;
  const sg = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
  if (mt === 'r') return sg(mN(cur.r) - mN(prev.r));
  // durée / distance : une série sans durée (ou sans km), notée avant la 3b, ne se compare pas ; même distance sans temps = ＝
  if (mt === 'time') return mN(cur.sec) > 0 && mN(prev.sec) > 0 ? sg(mN(cur.sec) - mN(prev.sec)) : null;
  if (mt === 'dist') {
    if (!(mN(cur.km) > 0 && mN(prev.km) > 0)) return null;
    if (mN(cur.km) !== mN(prev.km)) return sg(mN(cur.km) - mN(prev.km));
    return mN(cur.sec) > 0 && mN(prev.sec) > 0 ? sg(mN(prev.sec) - mN(cur.sec)) : 0;
  }
  if (mN(cur.w) === mN(prev.w)) return sg(mN(cur.r) - mN(prev.r));
  const a = setScore(cur, mt, bw), b = setScore(prev, mt, bw);
  if (!(b > 0)) return a > 0 ? 1 : 0;
  if (Math.abs(a - b) / b < 0.01) return 0;
  return a > b ? 1 : -1;
}
// « volume » du résumé de la séance fantôme : kg soulevés, reps, secondes ou km
function volM(sets, mt, bw) {
  const b = mN(bw) || 75;
  return sets.reduce((t, s) => t + (mt === 'r' ? mN(s.r) : mt === 'time' ? mN(s.sec) : mt === 'dist' ? mN(s.km)
    : (mt === 'lest' ? b + mN(s.w) : mt === 'assist' ? Math.max(0, b - mN(s.w)) : mN(s.w)) * mN(s.r)), 0);
}
const volLabel = (mt) => (mt === 'r' ? 'reps' : mt === 'time' ? 'durée' : mt === 'dist' ? 'distance' : 'volume');
const curveLabel = (mt) => ({ wr: '1RM estimé', lest: 'Force estimée', assist: 'Force estimée', r: 'Meilleure série', time: 'Meilleur temps', dist: 'Plus longue distance' })[mt];
function scoreUnit(v, mt) {
  if (mt === 'r') return mReps(Math.round(v));
  if (mt === 'time') return fmtSec(v);
  if (mt === 'dist') return `${mNum(v)} km`;
  return mKg(mR1(v));
}
function recordNote(v, mt) {
  if (mt === 'wr') return `1RM estimé ${mKg(mR1(v))}`;
  if (mt === 'lest' || mt === 'assist') return `Force estimée ${mKg(mR1(v))} (avec ton poids)`;
  return '';
}

// Charge conseillée hors poids × reps (poids × reps : suggestion() du moteur, inchangée).
// last = séries de travail de la dernière fois (plus récente), null la première fois ; rr = fourchette de reps.
function sugM(mt, last, rr, inc) {
  const [lo, hi] = rr, base = { kind: 'first', w: null, sec: null, km: null, top: 0, lo, hi };
  // durée / distance : seulement les séries qui ont une durée / des km (pas celles notées en reps avant la 3b)
  const L = (last || []).filter(s => isWorkSet(s) && (mt === 'time' ? mN(s.sec) > 0 : mt === 'dist' ? mN(s.km) > 0 : true));
  if (!L.length) return base;
  if (mt === 'time') { const b = Math.max(...L.map(s => mN(s.sec))); return { ...base, kind: 'keep', sec: Math.round(b) + 5, top: b }; }
  if (mt === 'dist') {
    const b = L.reduce((x, s) => (mN(s.km) > mN(x.km) || (mN(s.km) === mN(x.km) && mN(s.sec) > 0 && (mN(x.sec) === 0 || mN(s.sec) < mN(x.sec))) ? s : x));
    return { ...base, kind: 'keep', km: mN(b.km), sec: mN(b.sec) || null, top: mN(b.km) };
  }
  if (mt === 'r') {
    const kind = L.every(s => mN(s.r) >= hi) ? 'up' : L.some(s => mN(s.r) < lo) ? 'under' : 'keep';
    return { ...base, kind };
  }
  // lesté : même double progression que la charge ; assisté : on part de la plus petite aide et on l'enlève cran par cran
  const top = mt === 'assist' ? Math.min(...L.map(s => mN(s.w))) : Math.max(...L.map(s => mN(s.w)));
  const at = L.filter(s => mN(s.w) === top);
  if (at.every(s => mN(s.r) >= hi)) return { ...base, kind: 'up', top, w: mt === 'assist' ? Math.max(0, mR1(top - inc)) : mR1(top + inc) };
  if (at.some(s => mN(s.r) < lo)) return { ...base, kind: 'under', top, w: top };
  return { ...base, kind: 'keep', top, w: top };
}

function sugPillM(s, mt) {
  const { lo, hi, top } = s;
  if (mt === 'time') return s.kind === 'first'
    ? { up: false, goal: 'Tiens le plus longtemps possible', why: 'Première fois : tiens en gardant une bonne position, le chrono note ton temps.' }
    : { up: false, goal: `Objectif ${fmtSec(s.sec || 0)}`, why: `Ton meilleur temps la dernière fois : ${fmtSec(top)}. On vise 5 s de plus.` };
  if (mt === 'dist') return s.kind === 'first'
    ? { up: false, goal: 'Note ta distance et ton temps', why: 'Première fois : note la distance et le temps, on te proposera de faire mieux la prochaine fois.' }
    : s.sec ? { up: false, goal: `Objectif ${mNum(s.km || 0)} km en moins de ${fmtSec(s.sec)}`, why: `La dernière fois : ${mNum(s.km || 0)} km en ${fmtSec(s.sec)}. Même distance, un peu plus vite.` }
      : { up: false, goal: `Objectif ${mNum(s.km || 0)} km`, why: `La dernière fois : ${mNum(s.km || 0)} km. Même distance, en notant ton temps.` };
  if (mt === 'r') {
    if (s.kind === 'up') return { up: true, goal: `▲ Objectif ${hi}+ reps`, why: `Tu as atteint ${hi} reps sur toutes tes séries : continue à monter, ou passe à une version plus dure.` };
    if (s.kind === 'under') return { up: false, goal: `Objectif ${lo}-${hi} reps`, why: `En dessous de ${lo} reps la dernière fois : vise ${lo} à ${hi} reps.` };
    if (s.kind === 'keep') return { up: false, goal: `Objectif ${hi} reps`, why: `+1 rep par série, jusqu'à ${hi} reps partout.` };
    return { up: false, goal: `Objectif ${lo}-${hi} reps`, why: `Première fois : fais ${lo} à ${hi} reps propres, en gardant 1 à 2 reps en réserve.` };
  }
  if (mt === 'assist') {
    if (s.kind === 'up') return { up: true, goal: (s.w || 0) > 0 ? `▲ Objectif aide ${mKg(s.w || 0)} × ${lo}+` : `▲ Objectif sans aide × ${lo}+`, why: `Toutes tes séries avec ${mKg(top)} d'aide ont atteint ${hi} reps : on enlève un cran d'aide et on repart à ${lo}.` };
    if (s.kind === 'under') return top > 0
      ? { up: false, goal: `Objectif aide ${mKg(top)} × ${lo}-${hi}`, why: `En dessous de ${lo} reps la dernière fois : on garde ${mKg(top)} d'aide et on vise ${lo} à ${hi} reps.` }
      : { up: false, goal: `Objectif sans aide × ${lo}-${hi}`, why: `En dessous de ${lo} reps la dernière fois : on reste sans aide et on vise ${lo} à ${hi} reps.` };
    if (s.kind === 'keep') return top > 0
      ? { up: false, goal: `Objectif aide ${mKg(top)} × ${hi}`, why: `On garde ${mKg(top)} d'aide et on fait +1 rep par série, jusqu'à ${hi} reps partout.` }
      : { up: false, goal: `Objectif sans aide × ${hi}`, why: `On reste sans aide et on fait +1 rep par série, jusqu'à ${hi} reps partout.` };
    return { up: false, goal: `Trouve l'aide pour ${lo}-${hi} reps`, why: 'Première fois : choisis l’aide qui te laisse 1 à 2 reps en réserve. Moins d’aide = plus dur.' };
  }
  // lesté (et poids × reps passé ici par erreur : mêmes phrases, avec « + »)
  const same = top > 0 ? `+${mKg(top)}` : 'le poids du corps', at = top > 0 ? `à +${mKg(top)}` : 'au poids du corps';
  if (s.kind === 'up') return { up: true, goal: `▲ Objectif +${mKg(s.w || 0)} × ${lo}+`, why: `Toutes tes séries ${at} ont atteint ${hi} reps : on ajoute un peu de lest et on repart à ${lo}.` };
  if (s.kind === 'under') return { up: false, goal: top > 0 ? `Objectif +${mKg(top)} × ${lo}-${hi}` : `Objectif ${lo}-${hi} reps`, why: `En dessous de ${lo} reps la dernière fois : on garde ${same} et on vise ${lo} à ${hi} reps.` };
  if (s.kind === 'keep') return { up: false, goal: top > 0 ? `Objectif +${mKg(top)} × ${hi}` : `Objectif ${hi} reps`, why: `On garde ${same} et on fait +1 rep par série, jusqu'à ${hi} reps partout.` };
  return { up: false, goal: `Objectif ${lo}-${hi} reps`, why: `Première fois : commence au poids du corps ; ajoute du lest quand tu dépasses ${hi} reps.` };
}
