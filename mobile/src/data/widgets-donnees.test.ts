// Ce que montrent les widgets — cd mobile && node --test src/data/widgets-donnees.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { donnees } from '../../scripts/apercu-widgets/exemples.ts';
import { boire, type Brut, cleJour, EAU0, garderChoix, lireEau, moments, type Props, semaines, vue, type W } from './widgets-donnees.ts';

const NOW = new Date(2026, 11, 24, 18, 42).getTime(), H = 36e5, B = donnees(NOW), avec = (x: Partial<Brut>): Brut => ({ ...B, ...x }), P = B.prog!, N = B.nutri!, a = (x: Partial<Brut>, at = NOW) => vue('A', avec(x), at);
const TOUS: W[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

test('A : séance du jour, charges connues seulement, le lien lance cette séance', () => {
  const p = a({}); assert.equal(p.seances![0].n, 'Push A'); assert.equal(p.seances![0].s, '6 exos · 55 min'); assert.equal(p.u, 'muscu://commencer/Push%20A'); assert.equal(p.seances![0].plus, '+ 3 exercices');
  assert.deepEqual(p.seances![0].ex.map(e => e[1]), ['62,5 kg', '+10 kg', '9 kg']); assert.equal(p.seances![1].ex[0][1], ''); assert.equal(p.seances![2].s, '3 exos'); assert.equal(p.seances![2].plus, '');
  assert.match(a({ u: 'lb' }).seances![0].ex[0][1], /lb$/);
});
test('A : pas de programme, repos, déjà faite, en cours', () => {
  assert.equal(a({ prog: null }).vide!.b, 'Choisir'); assert.equal(a({ prog: { ...P, rest: 1 } }).vide!.s, 'Demain : Push A, 6 exos'); assert.equal(a({ prog: { ...P, rest: 3 } }).vide!.s, 'Prochaine : Push A, dans 3 j');
  const f = { n: 'Pull A', min: 58 }; assert.equal(a({ fait: f }).vide!.t, 'Pull A, c’est fait'); assert.equal(a({ fait: f }).vide!.s, '58 min · ensuite : Push A'); assert.equal(a({ fait: f, prog: { ...P, rest: 1 } }).vide!.s, '58 min · demain : Push A'); assert.equal(a({ fait: { n: 'X', min: 0 }, prog: { ...P, rest: 2 } }).vide!.s, 'demain : repos');
  const e = a({ live: { n: 'Push A', t0: NOW - H }, prog: null }); assert.equal(e.vide!.b, 'Reprendre'); assert.equal(e.vide!.s, 'Push A · depuis 17:42'); assert.equal(e.u, 'muscu://seance');
});
test('A : le widget passe seul au lendemain, au jour de séance, et oublie une séance fermée après 5 h', () => {
  const M = moments('A', avec({ prog: { ...P, rest: 2 }, fait: { n: 'Pull A', min: 50 } }), NOW); assert.deepEqual(M.map(m => m.props.vide?.t ?? m.props.seances![0].n), ['Pull A, c’est fait', 'Repos aujourd’hui', 'Push A']); assert.equal(new Date(M[1].at).getHours(), 0); assert.equal(cleJour(M[2].at), '2026-12-26');
  const L = moments('A', avec({ live: { n: 'Push A', t0: NOW - H } }), NOW); assert.equal(L[0].props.vide!.t, 'Séance en cours'); assert.equal(L[1].at, NOW + 4 * H); assert.ok(L[1].props.seances);
});
test('B : semaines d’affilée ; la semaine en cours ne casse rien, une semaine vide oui', () => {
  assert.equal(semaines([], '2026-12-24'), 0); assert.equal(semaines(['2026-12-21'], '2026-12-24'), 1); assert.equal(semaines(['2026-12-20', '2026-12-08'], '2026-12-24'), 2); assert.equal(semaines(['2026-12-10'], '2026-12-24'), 0); assert.equal(semaines(['2027-01-03', '2026-12-25'], '2027-01-04'), 2); // passage d'année
  assert.equal(semaines(['2026-10-26', '2026-10-25', '2026-10-12'], '2026-11-01'), 3); // changement d'heure
  const v = vue('B', avec({ jours: ['2026-12-23', '2026-12-21', '2026-12-15'] }), NOW); assert.equal(v.n, '2'); assert.equal(v.bas, '2 / 4 cette semaine'); assert.deepEqual(v.on, [true, false, true, false, false, false, false]); assert.equal(v.part, 0.5);
  assert.equal(vue('B', avec({ jours: [] }), NOW).s, 'C’est parti !'); assert.equal(vue('B', avec({ jours: ['2026-12-23'], prog: null }), NOW).bas, '1 séance cette semaine'); assert.equal(vue('B', avec({ jours: ['2026-12-23'] }), NOW).s, 'semaine d’affilée');
  const M = moments('B', avec({ jours: ['2026-12-23'] }), NOW); assert.equal(M.length, 2); assert.equal(cleJour(M[1].at), '2026-12-28'); assert.equal(M[1].props.bas, '0 / 4 cette semaine'); assert.equal(M[1].props.n, '1'); // lundi : les jours repartent, la série reste
});
test('C : km de la semaine, dernière sortie, allure seulement si le temps est connu', () => {
  const v = vue('C', avec({ course: [{ j: '2026-12-23', km: 5.2, sec: 1810 }, { j: '2026-12-21', km: 7.2, sec: 0 }, { j: '2026-12-20', km: 9, sec: 0 }] }), NOW); assert.equal(v.n, '12,4'); assert.equal(v.der, '5,2 km · 5:48/km');
  assert.equal(vue('C', avec({ course: [{ j: '2026-12-01', km: 10, sec: 0 }] }), NOW).der, '10 km'); assert.equal(vue('C', avec({ course: [] }), NOW).vide!.t, 'Pas encore couru');
});
test('D : restantes, au-dessus, rien de noté, éteinte ; à minuit la journée repart à zéro avec l’objectif du lendemain', () => {
  const v = vue('D', B, NOW); assert.equal(v.n, '760'); assert.equal(v.haut!.replace(/\u202f/g, ' '), '1 840 / 2 600 kcal'); assert.deepEqual(v.mac!.map(m => m.t), ['112/160', '190/280', '58/78']); assert.equal(v.type, 'jour de séance');
  const d = vue('D', avec({ nutri: { ...N, kcal: 2720 } }), NOW); assert.equal(d.n, '+ 120'); assert.equal(d.s, 'kcal au-dessus'); assert.equal(d.part, 1); assert.equal(vue('D', avec({ nutri: null }), NOW).vide!.b, 'Activer');
  const M = moments('D', B, NOW); assert.equal(M[1].props.n!.replace(/\u202f/g, ' '), '2 400'); assert.equal(M[1].props.bouton, 'Premier repas'); assert.equal(M[1].props.type, 'jour de repos'); assert.equal(M[1].props.mac![0].v, 0);
});
test('F, G, H : conseil, amis, frigo, et ce qu’ils disent quand il n’y a rien', () => {
  const f = vue('F', B, NOW); assert.equal(f.quand, 'Dîner conseillé'); assert.deepEqual(f.repas!.map(r => r.ok), [true, false]); assert.equal(vue('F', B, NOW - 8 * H).quand, 'Déjeuner conseillé'); assert.equal(vue('F', avec({ nutri: { ...N, kcal: 2500 } }), NOW).vide!.t, 'Tes repas sont notés'); assert.equal(vue('F', avec({ recettes: [] }), NOW).vide!.b, 'Ajouter');
  assert.equal(vue('G', B, NOW).n, '3 amis se sont entraînés'); assert.equal(vue('G', avec({ amis: { n: 1, l: [{ n: 'Mina', s: 'A' }, { n: 'Mina', s: 'B' }] } }), NOW).n, 'Mina a fait sa séance'); assert.equal(vue('G', avec({ amis: null }), NOW).vide!.b, 'Inviter'); assert.equal(moments('G', B, NOW)[1].props.vide!.t, 'Personne pour l’instant');
  assert.deepEqual(vue('H', B, NOW).l!.map(x => x.b), ['demain', '2 j', '3 j']); assert.deepEqual(moments('H', B, NOW)[1].props.l!.map(x => x.b), ['auj.', 'demain', '2 j']); assert.equal(vue('H', avec({ frigo: { n: 0, l: [] } }), NOW).vide!.b, 'Ajouter'); assert.equal(vue('H', avec({ frigo: { n: 2, l: [] } }), NOW).vide!.s, 'Ajoute une date à tes aliments');
});
test('mode muscu seul : aucun chiffre de nutrition nulle part', () => { const M = avec({ mode: 'muscu', nutri: null, frigo: null, recettes: [] }); for (const w of ['D', 'E', 'F', 'H'] as W[]) assert.equal(vue(w, M, NOW).vide?.b, 'Activer', w); });
test('aucun « null » ni « undefined » dans ce qui part vers le téléphone, heures croissantes, une flèche nulle part dans les textes', () => {
  for (const w of TOUS) for (const x of [{}, { prog: null, nutri: null, frigo: null, amis: null, course: [], jours: [], recettes: [] }]) { const M = moments(w, avec(x), NOW), t = JSON.stringify(M); assert.ok(!/null|undefined|NaN/.test(t), `${w} ${t}`); assert.ok(M[0].at === NOW && M.every((m, i) => !i || m.at > M[i - 1].at)); assert.ok(!/[↗→]/.test(t)); }
});
test('eau : chaque verre compte une fois, même relu ; bon jour ; vieux jours oubliés', () => {
  const v = (id: string, at: number) => ({ id, at }), m = (q: { id: string; at: number }[]) => [{ props: { w: 'E', u: '', q } as Props }]; let e = boire(EAU0, m([v('a', NOW), v('b', NOW + 1)]), NOW); assert.equal(e.jours['2026-12-24'], 500);
  assert.equal(boire(e, m([v('a', NOW), v('b', NOW + 1)]), NOW), e); e = boire(e, m([v('b', NOW), v('c', NOW + 6 * H)]), NOW + 6 * H); assert.deepEqual(e.jours, { '2026-12-24': 500, '2026-12-25': 250 }); assert.deepEqual(lireEau(JSON.stringify(e)), e); for (const t of [null, '', '{', '[]', '{"jours":3}']) assert.equal(lireEau(t), EAU0);
  assert.deepEqual(Object.keys(boire(e, m([v('z', NOW + 60 * 24 * H)]), NOW + 60 * 24 * H).jours).length, 1); assert.equal(vue('E', B, NOW, e.jours).eau, 500); assert.equal(moments('E', B, NOW, e.jours)[1].props.eau, 250);
});
test('« Changer » : le choix reste après une mise à jour, sauf si le programme a changé', () => {
  const M = moments('A', B, NOW), av = [{ props: { ...M[0].props, i: 2 } }]; assert.equal(garderChoix(M, av, NOW)[0].props.i, 2); assert.equal(garderChoix(moments('A', avec({ prog: { ...P, seances: P.seances.slice(0, 2) } }), NOW), av, NOW)[0].props.i, 0); assert.equal(garderChoix(M, [], NOW), M);
});
