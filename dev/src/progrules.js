// ---------- Programmes : règles pures (bloc 2, livraison B, 01/12) — sans écran ni données, testées dans testprog2.py (Node) ----------
// Décisions de Vuthy (30/11) : un seul programme actif ; l'onglet Séance propose la PROCHAINE séance dans l'ordre (rater un jour
// n'est pas grave, comme Liftosaur, Boostcamp, Alpha, StrengthLog) ; option « jours fixes ». Réglages avancés : décharge toutes les
// N semaines, reps « Fixes » ou « Progressif ». Les valeurs ci-dessous sont des propositions à valider par Vuthy (voir le rapport).
const PR_WAVE = [2, 1, 0, -1]; // « Progressif » : sur 4 semaines, la fourchette visée descend d'une rep par semaine (+2, +1, 0, −1)
// clé « AAAA-MM-JJ » → jour (UTC, sans fuseau)
const prDay = k => { const [y, m, d] = String(k).split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const prMonday = k => { const n = prDay(k); return n - ((((n + 3) % 7) + 7) % 7); }; // 1970-01-01 = jeudi
// semaine du programme : 1 = la semaine (lundi → dimanche) où il a été activé
function prWeek(actKey, todayKey_) { if (!actKey) return null; return Math.max(1, Math.round((prMonday(todayKey_) - prMonday(actKey)) / 7) + 1); }
// prochaine séance dans l'ordre : celle après la dernière faite (la première si aucune ou si la dernière n'est plus au programme)
function prNext(names, lastName) { if (!names || !names.length) return null; const i = names.indexOf(lastName); return names[i < 0 ? 0 : (i + 1) % names.length]; }
// fourchette de reps de la semaine (« Fixes » = inchangée)
function prWave(r, week, mode) {
  if (mode !== "prog" || !week || !Array.isArray(r)) return r;
  const o = PR_WAVE[(week - 1) % PR_WAVE.length], lo = Math.max(1, r[0] + o);
  return [lo, Math.max(lo + 1, r[1] + o)]; // toujours une vraie fourchette (au moins 1 rep d'écart)
}
// décharge programmée : la dernière semaine de chaque bloc de N semaines (N ≥ 3)
function prDeloadWeek(week, every) { return !!(week && every >= 3 && week % every === 0); }
// séries d'une semaine de décharge : environ moitié moins (même règle que la décharge proposée par la fatigue), au moins 1
function prDeloadSets(n) { return Math.max(1, Math.round((n || 3) / 2)); }
// jours fixes : { nomSéance: [0..6] } (0 = lundi) → séance du jour, sinon la prochaine avec le nombre de jours d'attente
function prFixed(days, order, wd) {
  const at = d => (order || []).find(n => (days[n] || []).includes(d)) || null;
  const today = at(wd); if (today) return { today, next: today, inDays: 0 };
  for (let j = 1; j <= 7; j++) { const n = at((wd + j) % 7); if (n) return { today: null, next: n, inDays: j }; }
  return { today: null, next: null, inDays: null };
}
// fourchettes proposées par « − / ＋ » dans « Modifier le programme » (les mêmes que la fiche exercice)
const PR_RANGES = [[3, 5], [5, 8], [6, 8], [6, 10], [8, 10], [8, 12], [10, 12], [10, 15], [12, 15], [12, 20], [15, 20]];
function prRangeStep(r, dir) {
  const i = PR_RANGES.findIndex(x => x[0] === r[0] && x[1] === r[1]);
  const j = i >= 0 ? i + dir : dir > 0 ? PR_RANGES.findIndex(x => x[0] > r[0] || (x[0] === r[0] && x[1] > r[1])) : (() => { let k = -1; PR_RANGES.forEach((x, n) => { if (x[0] < r[0] || (x[0] === r[0] && x[1] < r[1])) k = n; }); return k; })();
  return PR_RANGES[Math.max(0, Math.min(PR_RANGES.length - 1, j < 0 ? 0 : j))].slice();
}
