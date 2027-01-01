// Pont entre les écrans natifs et l'app web (qui tourne en arrière-plan dans la vue web).
// Pendant la migration, l'app web reste le « moteur » : mêmes données, mêmes calculs (suggestions, records,
// historique), même synchro Supabase. Les écrans natifs lisent un résumé (« vm ») et envoient des actions.
// Avantage : une seule connexion, une seule synchro, aucune donnée dupliquée.
import { setLang } from './i18n';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { useSyncExternalStore } from 'react';
import type { WebView } from 'react-native-webview';

import EXLIB from './exlib.json';
import { carteInject } from './carte-inject';
import { editInject } from './edit-inject';
import { Ended } from './ended';
import { Feel } from './feel';
import { Notifs } from './notifs';
import { endInject } from './end-inject';
import { exlibInject } from './exlib-inject';
import EXFICHES from './exfiches.json';
import { exfichesInject } from './exfiches-inject';
import { INSTR_JS } from './instr-inject';
import { nomsJs } from './noms-inject';
import { recordPriorJs } from './record-inject';
import { StartLieu } from './start-lieu';
import { setUnits } from './unites';
import { bestsJs, type Bests } from './records-live';
import type { LSet, Pend, Sib } from './seance-rows';
import { navMark, onTab, openSeance, reduceSeance, type Shell, SHELL0, type Via } from './shell';
import type { MSet, Mt, Prior } from './measure';
import type { Sug } from './sug';
import { widgetsInject } from './widgets-inject';

export type SetRow = { w: number; r: number; sec?: number; km?: number; rir: number | null; wu: boolean; t: number; k?: string; rp?: number[] }; // k : drop set / à l'échec (06/12), techniques avancées et rp « 6+3+2 » (19/12)
export type LiveEx = {
  id: string; name: string; focus: string[]; done: boolean; sets: SetRow[];
  nf?: string | null; // « Ma salle », lot D : « Pas faisable dehors » quand l'exercice ne se fait pas dans le lieu du jour (sinon null)
  hidden?: boolean; // retiré par « Modifier » avec des séries : plus affiché, séries enregistrées à « Terminer » (livraison 4)
  last: { date: number; sets: SetRow[] } | null; sug: { text: string; w: number | null; up?: boolean } & Sug;
  rr: [number, number]; draft: { w: number | string; r: number | string }; rest: number; img?: string | null;
  start?: number | null; // exercice jamais fait (pris par « Prendre », ou variante du programme) : poids de départ « environ », proposé en gris (10/12)
  prior: Prior | null; wuStats?: boolean; // record : maxima des séances d'avant (recordPrior ; null = 1re fois) et réglage « Échauffement dans les stats »
  dayOther?: MSet[]; // record : séries du même exercice dans les autres cartes de cette séance (comptées dans les maxima, pas dans « 1re fois »)
  mt: Mt; bw: number; // type de mesure (livraison 3b) et poids du corps (pour comparer lesté / assisté)
  note?: string; lastNote?: string; // note de cette séance, sinon la dernière note de l'exercice
  bar?: { kind: BarKind; kg: number | null } | null; // exercice à la barre : type et poids de la barre (null = pas réglé)
  barSup?: boolean; // cette barre est supposée (monteevue.js mtBarSup)
  wb?: number | null; // barre qui sert à la montée en charge et aux séries d'échauffement, en kg (monteevue.js mtBarKg)
  dropped?: boolean; swapped?: boolean; hint?: string; rirOff?: boolean; ss?: string | null; ssRest?: boolean; ssNext?: string | null; // supersets (livraison C)
  // bloc 2 : « /4 · dégressive 10-12 » (séance du programme), RIR non noté (réglage du programme)
  // séance inspiré d'une autre appli (06/12) : la dernière fois complète (échauffements et types), plan du programme, lignes à faire, matériel,
  // autre variante faite la dernière fois, meilleures séries d'avant (records : tous les temps / 12 derniers mois)
  prev?: { date: number; sets: LSet[] } | null; planK?: string[] | null; planN?: number; pend?: Pend[] | null; eq?: string | null;
  sib?: Sib | null; best?: { all: Bests | null; year: Bests | null } | null;
  ru?: RuEx | null; // montée en charge (mode expert, lot 6, 31/12) : null = rien à montrer
  cd?: CdEx | null; // conseil de charge (lot 7, 31/12) : absent avec une app web publiée plus ancienne
  pd?: PdEx | null; // pendant la séance (lot 4, 30/12) : absent avec une app web publiée plus ancienne
  risk?: string | null; // 4c (09/12) : « ton épaule » si l'exercice peut charger une zone douloureuse déclarée
};
// Pendant la séance (lot 4, 30/12) : le moteur est dans l'app web (PDX, dev/src/pendant.js) ; l'appli dessine (screens/seance/pendant.tsx)
export type PdEx = { put: boolean; tag: boolean; later: string; book: boolean; next: { txt: string; why: string } | null; sep: { name: string; min: number } | null };
export type PdDone = { t: string; undo: boolean } | null; // ce qui vient d'être fait, et s'il y a un « Annuler » (gardé dans la page web)
// le conseil de charge (lot 7) : le moteur est dans l'app web (CDX, dev/src/charge.js) ; l'appli dessine (screens/seance/charge.tsx)
export type CdLine = { k: 'up' | 'down' | 'back' | 'stag'; ic: string; b: string; t: string; no?: boolean };
export type CdEx = { off: boolean; fol: boolean; line: CdLine | null };
export type CdChoices = { name: string; kg: string; L: { k: 'less' | 'reps' | 'swap' | 'keep'; t: string; s: string }[] };
// la montée en charge, déjà calculée par l'app web (MTX.ex, dev/src/monteevue.js) ; v, st, lo, hi : dans l'unité affichée
export type RuRow = { w: number; v: number; lo?: number; hi?: number; n: string; t: string; r: number; on: boolean; out: number[] | null; side: string };
export type RuEx = { none: string } | { none?: undefined; open: boolean; vu: boolean; top: string; txt: string; u: string; kept: boolean; st: number; lo: number; hi: number; say: string; L: RuRow[] };
export type PdMenu = { ru?: { t: string; s: string } | null; later: string | null; db: { id: string; name: string; kg: number | null; t: string } | null };
export type PdIdeas = { i: number; id: string; name: string; lieu: string; rows: { id: string; name: string; img: string | null; t: string }[] };
export type PdDay = { i: number; id: string; from: string; a: PdPhoto; b: PdPhoto; back: string; keep: string };
export type PdPhoto = { id: string; t: string; img: string | null };
export type PdSet = { n: string; v: string };
export type PdBook = { i: number; id: string; name: string; lieu: string; dans: string; sets: PdSet[]; note: string; base: string[]; more: string[]; grips: string[] };
export type PdRest = { id: string; name: string; v: number; base: number; day: boolean; list: number[] };
export type PdTimes = { name: string; min: number; times: number[] };
export type PdFitEx = { id: string; name: string; img: string | null; n: number; was: number; rest: number; top: boolean };
export type PdFit = { min: number; k: number; set: number; move: number; L: PdFitEx[] };
// Échauffement et semaine légère (lot 5, 31/12) : le moteur est dans l'app web (WUX, dev/src/echauf.js ; SLX, dev/src/legere.js) ; l'appli dessine
export type WuMove = { id: string; name: string; dose: string; sec: number; img: string | null; nw?: boolean; mine?: boolean };
export type WuList = { min: number; L: WuMove[]; was: boolean; done: boolean; run: boolean };
export type WuRows = { tabs: [string, string][]; L: WuMove[] };
export type WuRun = { i: number; n: number; cur: WuMove; next: WuMove | null; left: number; rest: number; paused: boolean; manu: boolean };
export type SlCard = { now?: { until: string; day: number; days: number; left: string; t: string; back: string }; ask?: [string, string][] };
export type SlInfo = { kg: boolean; sets: { a: number; b: number } | null; min: { a: string; b: string } | null; why: string[]; on: boolean };
export type BarKind = 'barre' | 'ez' | 'smith';
export type Variant = { key: string; eq: 'libre' | 'machine' | 'poulie'; name: string; desc: string; id: string | null; img: string | null; current: boolean };
export type Preview = { name: string; ex: { id: string; name: string; img: string | null; focus: string[]; rr: [number, number]; rest: number }[] };
export type ExAt = number | string; // place dans la séance en cours, ou identifiant de l'exercice (hors séance)
export type ExSheet = { i: number; live: boolean; id: string; name: string; desc: string; sets: number; cible: string[]; aussi: string[]; prim: string[]; sec: string[]; focus: string[];
  pat: string; view: 'front' | 'back'; imgs: string[]; cues: string[]; variants: Variant[]; eq: Record<string, string>; rest: number; rr: [number, number];
  custom?: boolean; note?: string; likeName?: string; mt?: Mt; primN?: string[]; secN?: string[]; eqx?: string | null; fiche?: ExFiche | null; art?: ExArt | null };
// fiche du catalogue (onglet Instructions, maquette B du 09/12) : absente pour un exercice perso ou une ancienne version de l'app web
export type ExRef = { id: string; name: string; short: string; sub: string; img: string | null };
export type ExFiche = { desc: string; tips: string[]; errs: string[]; syn: string[]; alts: ExRef[]; vars: ExRef[] };
// « Articulations sollicitées » (09/12) : hurt = « à l'épaule » si une douleur déclarée est chargée ; best = remplaçant conseillé plus doux
export type ExArt = { rows: { zone: string; name: string; n: number; hurt: boolean }[]; hurt: string | null; best: { id: string; name: string } | null };
// formulaire d'un exercice perso (créer / modifier)
// « Ma salle », § 18 : le matériel ajouté par la personne (« Nouvel exercice » le propose avant la liste)
export type SalleMat = { id: string; nom: string };
export type SalleMats = { items: SalleMat[]; sel: string[] } | null;
export type SalleMatFound = { connus: { id: string; nom: string; n: number }[]; deja: { id: string; nom: string; perso: boolean }[] } | null;
export type SalleMatAdded = { id?: string; nom?: string; n?: number; lieu?: string; error?: string };
export type CustomForm = { id?: string; name: string; like: string | null; likeName?: string; eq: string; prim: string[]; sec: string[]; mt: string; note: string };
export type ProgInfo = { id: string; name: string; days: number; week: number | null; deload: boolean; next: { name: string; ex: number; min: number | null; rest: number | null; dur?: number | null } | null; /* dur : la durée se touche (« Moins de temps ») */ sessions: { name: string; n: number }[] };
// Remplacer (C6, 09/12) : une ligne (why : raison du conseil, « » = conseillé sans raison, null = pas conseillé ; risk : « ton épaule »)
export type Alt = { id: string; name: string; img: string | null; line: string; why: string | null; risk: string | null };
export type Replace = { i: number; id: string; name: string; img: string | null; sets: number; agreed: boolean; old?: boolean; inW?: string[];
  pains: { zone: string; one: string; ton: string; level: number }[]; hurt: { zone: string; pill: string }[]; sug: Alt[]; risky: Alt[]; riskTitle: string;
  // « Tout afficher » (option B, Vuthy 10/12) : gym = nombre d'exercices de sa salle affichés ; out = les exercices proches hors de sa salle
  // (seulement si demandés) ; absents avec une app web publiée plus ancienne : la ligne « N dans ta salle · Tout afficher › » ne s'affiche pas
  gym?: number; all?: boolean; out?: Alt[];
  // « Ma salle », lots D et E : le lieu du jour, ses mots (« 8 faisables dehors », « Dehors seulement › ») et la ligne de matériel à décocher
  // (« Pas cette machine ici ? ») ; absents avec une app web publiée plus ancienne : les mots « dans ta salle », pas de ligne
  lieu?: string; txt?: { bar: string; seul: string; vide: string }; dec?: { id: string; nom: string; q: string; t: string } | null };
export type SalleDec = { id: string; nom: string; lieu: string; lieuTxt: string; avant: unknown };
export type SeanceVM = { follow?: { zone: string; title: string; ago: string } | null; programs: { name: string; n: number }[]; prog?: ProgInfo | null; inc: number; restAuto?: boolean; restWu?: number; keepAwake?: boolean; restAlert?: 'son' | 'vibr' | null; caps?: { pause?: boolean; today?: boolean; ss?: boolean; unchecked?: boolean; day?: boolean; past?: boolean; gen?: boolean; salle?: boolean; lieu?: boolean; pd?: boolean; wu?: boolean; sl?: boolean }; semaine?: SlCard | null; leger?: string | null; /* semaine légère (lot 5) ; deload : app web plus ancienne */ deload?: { until?: string; weeks?: number; why?: string[] } | null; // décharge en cours (until) ou conseillée (lot 7, 17/12)
  lieuHab?: string | null; today?: string; plateMin?: number | null; uW?: 'kg' | 'lb'; uB?: 'kg' | 'lb'; /* livres : Profil › Unités (20/12) */ recSnd?: boolean; recVib?: boolean; autoClosed?: { id: string; name: string; min: number; h: number } | null;
  creat?: { id: string; title: string; ok: string; later: string } | null; // compléments (19/12) : carte créatine après la séance
  live: null | { id: string; name: string; start: number; ten?: { end: number } | null; puts?: string[]; ex: LiveEx[]; kcal?: { net: number; bmrMin: number } | null;
    lieu?: { id: string; txt: string; hab: string } | null; durBase?: number; past?: boolean; allDone?: { n: number; p: number } | null; paused?: number | null; ask?: { since: number; min: number } | null; lastAct?: number | null; askOff?: number | null; notes?: string; day?: string; warm?: { done: boolean; items: string[] } | null; rirToday?: boolean; light?: boolean; wuLine?: { min: number; done: boolean; run: boolean } | null; wuMenu?: boolean; sl?: { band: string | null; menu: { t: string; s: string } | null } | null } };
export type Refuse = { name: string; sets: number; alts: { id: string; name: string; focus: string[]; img: string | null }[] };
export type Energy = { height: number; weight: number; ex1: number; ex2: number };

let web: WebView | null = null;
let vm: SeanceVM | null = null;
let ready = false;
let reqN = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(f => f());

export function setWeb(w: WebView | null) { web = w; }
export function webLoading() { ready = false; snap = { vm, ready }; } // la page web se recharge (mise à jour) : attendre « ready »

// Code ajouté dans la page web (après chargement) : expose __mb.vm() / __mb.act() et
// envoie les clics sur « Séance » vers l'écran natif.
export const INJECT = `(function(){
  var send = function(o){ try { window.ReactNativeWebView.postMessage(JSON.stringify(o, nomTr)); } catch(e){} };
  ${nomsJs} /* noms d'exercices dans la langue de l'app (noms-inject.ts) */
  var recPrior = ${recordPriorJs}; /* maxima des séries d'avant pour « 🏆 Nouveau record : … » (record-inject.ts) */
  if (window.__mb) { send({ type: 'ready' }); return true; }
  try {
  // Catalogue d'exercices free-exercise-db (768, noms FR) : injecté seulement si l'app web publiée ne l'a pas encore (30/11)
  ${exlibInject(EXLIB)}
  // Fiches complètes du catalogue (09/12) : description, astuces, erreurs, alternatives, popularité
  ${exfichesInject(EXFICHES)}
  // Moteur des variantes (copie de dev/src/program.js, utilisée seulement si l'app web en ligne est plus ancienne)
  if (typeof takeVar !== 'function') {
    window.slugVar = function(s){ return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40); };
    window.varRoot = function(id){ var x = getEx(id); return x.parent && EX_DB[x.parent] ? x.parent : x.like && EX_DB[x.like] ? x.like : id; };
    window.varKey = function(parent, v){ return v[3] || ('v_' + parent + '_' + slugVar(v[1])); };
    window.exImgOf = function(id){ var x = getEx(id); return (EX_DB[id] && EX_DB[id][1]) || x.img || null; };
    window.exVariants = function(id){ var root = varRoot(id), db = EX_DB[root]; if (!db) return []; var rx = getEx(root), seen = {};
      var out = [{ key: root, eq: db[0], name: rx.name, desc: 'Version de départ', id: root, img: db[1] || null, current: root === id }];
      db[2].forEach(function(v){ var key = varKey(root, v); out.push({ key: key, eq: v[0], name: v[1], desc: v[2], id: v[3] || (customEx()[key] ? key : null), img: v[4] || null, current: key === id }); });
      return out.filter(function(v){ if (seen[v.key]) return false; seen[v.key] = 1; return true; }); };
    window.ensureVariant = function(parentId, key){ if (EX[key] || customEx()[key]) return key;
      var roots = [varRoot(parentId)].concat(Object.keys(EX_DB).filter(function(r){ return key.indexOf('v_' + r + '_') === 0; })), root = null, v = null;
      for (var k = 0; k < roots.length && !v; k++) { v = (EX_DB[roots[k]] ? EX_DB[roots[k]][2] : []).find(function(x){ return varKey(roots[k], x) === key; }); if (v) root = roots[k]; }
      if (!v) return null; var px = getEx(root), doc = clone(Store.get('program', {})); doc.customEx = doc.customEx || {};
      doc.customEx[key] = { id: key, name: v[1], cat: px.cat, prim: px.prim.slice(), sec: px.sec.slice(), focus: px.focus.slice(), parent: root, img: v[4] || null, desc: v[2] };
      Store.set('program', doc); return key; };
    window.takeVar = function(i, key, keep){ var w = liveWorkout(); if (!w || !w.ex[i]) return null; var old = w.ex[i].id, id = ensureVariant(old, key);
      if (!id || id === old) return { id: old, added: false }; var added = (w.ex[i].sets || []).length > 0;
      updW(function(o){ if (added) { o.ex[i].done = true; o.ex.splice(i + 1, 0, { id: id, sets: [] }); } else { o.ex[i] = { id: id, sets: [] }; } });
      if (keep) { var P = program()[w.name], k = P ? P.ex.indexOf(old) : -1;
        if (k >= 0) { var doc = clone(Store.get('program', {})); doc.templates = doc.templates || {}; var ex = P.ex.slice(); ex[k] = id; doc.templates[w.name] = Object.assign({}, P, { ex: ex }); Store.set('program', doc); } }
      if (typeof S !== 'undefined') S.draft = {}; return { id: id, added: added }; };
  }
  // Fiche › Instructions, maquette B (09/12) : copie de exRefOf / exInstrInfo (dev/src/program.js) si l'app web publiée ne les a pas
  ${INSTR_JS}
  // « Ajouter un exercice » (copie de dev/src/program.js, bloc Exercices livraison 2, 30/11) : liste trouvable, usage, ajout à la séance
  if (typeof hasAnim !== 'function') window.hasAnim = function(id){ var x = getEx(id); if (EX_ANIM[id] || (x.parent && EX_ANIM[x.parent]) || (x.like && EX_ANIM[x.like])) return true;
    if (x.like && typeof likeRoot === 'function') { var r = likeRoot(x.like, id); if (r && EX_ANIM[r]) return true; }
    return /^v_/.test(id) && Object.keys(EX_DB).some(function(r){ return id.indexOf('v_' + r + '_') === 0 && EX_ANIM[r]; }); };
  if (typeof exPickItems !== 'function') {
    window.exPickItems = function(){ var EN = typeof EX_EN !== 'undefined' ? EX_EN : {}, EQ = typeof EX_EQ !== 'undefined' ? EX_EQ : {}, cust = customEx(), seen = {}, out = [];
      var item = function(x, sub){ var o = { id: x.id, name: x.name, en: [x.en].concat(EN[x.id] || []).filter(Boolean), syn: x.syn || [], prim: x.prim || [],
        eq: x.eq || EQ[x.id] || 'autre', img: exImgOf(x.id), anim: hasAnim(x.id), kind: x.kind || 'muscu', mine: !x.lib, mt: x.mt || null }; if (sub) o.sub = sub; return o; };
      Object.keys(EX).forEach(function(k){ var x = EX[k]; seen[x.id] = 1; out.push(item(x)); });
      Object.keys(cust).forEach(function(k){ var x = cust[k]; if (seen[x.id]) return; seen[x.id] = 1; if (x.deleted) return; out.push(item(x, x.parent ? 'variante de ' + getEx(x.parent).name : '')); });
      Object.keys(EX_DB).forEach(function(root){ EX_DB[root][2].forEach(function(v){ var key = varKey(root, v); if (v[3] || seen[key]) return; seen[key] = 1;
        out.push({ id: key, name: v[1], sub: 'variante de ' + getEx(root).name, en: EN[key] || [], syn: [], prim: getEx(root).prim, eq: EQ[key] || 'autre',
          img: v[4] || null, anim: !!EX_ANIM[root], kind: 'muscu', mine: true }); }); });
      return out; };
    window.exUseStats = function(){ var st = {}; workouts().forEach(function(w){ var done = {}; (w.ex || []).forEach(function(e){ if (!(e.sets || []).length || done[e.id]) return; done[e.id] = 1;
      var o = st[e.id] || (st[e.id] = { n: 0, last: 0 }); o.n++; o.last = Math.max(o.last, w.start || 0); }); }); return st; };
    window.addExToLive = function(id){ var w = liveWorkout(); if (!w || !id) return null; var real = id; if (customEx()[id] && customEx()[id].deleted) return null;
      if (!EX[id] && !customEx()[id]) { var root = /^v_/.test(id) ? Object.keys(EX_DB).find(function(r){ return id.indexOf('v_' + r + '_') === 0; }) : null;
        real = root ? ensureVariant(root, id) : null; if (!real) return null; }
      updW(function(o){ o.ex.push({ id: real, sets: [] }); }); return liveWorkout().ex.length - 1; };
  }
  // Exercice perso (copie de dev/src/program.js, bloc Exercices livraison 3a, 30/11) : créer / modifier / supprimer, modèle « Ressemble à »
  if (typeof saveCustomEx !== 'function') {
    window.__EXCAT = { delt_ant: 'Épaules', delt_lat: 'Épaules', delt_post: 'Épaules', rot_cuff: 'Épaules', pec_up: 'Pectoraux', pec_mid: 'Pectoraux',
      biceps_long: 'Biceps', biceps_short: 'Biceps', brachialis: 'Biceps', brachioradialis: 'Biceps', forearm: 'Avant-bras', triceps_long: 'Triceps', triceps_latmed: 'Triceps',
      lats: 'Dos', teres: 'Dos', traps_up: 'Dos', traps_mid: 'Dos', traps_low: 'Dos', erectors: 'Dos', abs: 'Abdos', obliques: 'Abdos' };
    // modèle choisi → le vrai modèle (perso, variante prise ou pas encore prise), sans boucle ni retour à soi
    window.likeRoot = function(start, selfId){ var all = customEx(), seen = {}, cur = start;
      while (cur) { if (cur === selfId || seen[cur]) return null; seen[cur] = 1; if (EX[cur]) return cur; var c = all[cur];
        if (!c) { var r = /^v_/.test(cur) && Object.keys(EX_DB).find(function(k){ return cur.indexOf('v_' + k + '_') === 0; }); return r || null; }
        if (c.parent) cur = c.parent; else if (c.like) cur = c.like; else return cur; }
      return null; };
    window.saveCustomEx = function(d){ d = d || {}; var name = String(d.name || '').trim(); if (!name) return { error: "Donne un nom à l'exercice." };
      var all = customEx(), old = d.id ? all[d.id] : null; if (d.id && !old) return { error: 'Exercice introuvable.' };
      var like = d.like ? likeRoot(d.like, d.id) : null;
      var src = like ? ((d.like !== d.id && (EX[d.like] || all[d.like])) ? d.like : like) : null, m = src ? getEx(src) : null;
      var prim = like ? m.prim.slice() : (d.prim || []).filter(function(x){ return MUSCLES[x]; });
      if (!prim.length) return { error: 'Choisis un exercice proche, ou le muscle principal sur la silhouette.' };
      var sec = (Array.isArray(d.sec) ? d.sec : like ? m.sec : []).filter(function(x, k, a){ return MUSCLES[x] && prim.indexOf(x) < 0 && a.indexOf(x) === k; });
      var id = old ? old.id : 'c_' + uid();
      var x = Object.assign({}, old || {}, { id: id, name: name, cat: __EXCAT[prim[0]] || 'Jambes', prim: prim, sec: sec, focus: like ? ((m.focus && m.focus.length) ? m.focus.slice() : [prim[0]]) : [prim[0]],
        eq: d.eq || (like && (m.eq || (typeof EX_EQ !== 'undefined' && (EX_EQ[src] || EX_EQ[like])))) || 'autre', mt: d.mt || (like && (m.mt || getEx(like).mt)) || 'wr', note: String(d.note || '').trim(), created: (old && old.created) || Date.now() });
      if (like) x.like = like; else delete x.like; delete x.deleted;
      var doc = clone(Store.get('program', {})); doc.customEx = Object.assign({}, doc.customEx || {}); doc.customEx[id] = x;
      if (like && (!old || old.like !== like)) { doc.rest = Object.assign({}, doc.rest || {}); doc.rest[id] = restDefault(src); }
      Store.set('program', doc); return { id: id }; };
    window.deleteCustomEx = function(id){ var doc = clone(Store.get('program', {})); if (!doc.customEx || !doc.customEx[id]) return false;
      doc.customEx[id] = Object.assign({}, doc.customEx[id], { deleted: true });
      doc.templates = doc.templates || {}; var P = program(); Object.keys(P).forEach(function(n){ var t = P[n]; if ((t.ex || []).indexOf(id) >= 0) doc.templates[n] = Object.assign({}, t, { ex: t.ex.filter(function(e){ return e !== id; }) }); });
      Store.set('program', doc); return true; };
    // exercice perso supprimé : plus proposé nulle part (« Pas envie », générateur) — remplace les fonctions du moteur publié
    if (typeof allEx === 'function' && !window.__allExDel) { window.__allExDel = 1; var _allEx = allEx, _gym = gymExIds;
      window.allEx = function(){ return _allEx().filter(function(x){ return !x.deleted; }); };
      window.gymExIds = function(){ var s = _gym(), c = customEx(); Object.keys(c).forEach(function(k){ if (c[k].deleted) s.delete(k); }); return s; }; }
    window.customExForm = function(id){ var x = customEx()[id]; if (!x) return null;
      return { id: id, name: x.name, like: x.like || null, likeName: x.like ? getEx(x.like).name : '', eq: x.eq || 'autre', prim: x.prim || [], sec: x.sec || [], mt: x.mt || 'wr', note: x.note || '' }; };
  }
  // Calculateur de disques (copie de dev/src/extras.js, utilisée seulement si l'app web en ligne est plus ancienne)
  if (typeof barOf !== 'function') {
    window.__BAR_DEF = { barre: 20, ez: 10, smith: null };
    window.barOf = function(id){ var x = getEx(id); if (!x) return null; var img = exImgOf(id) || '', t = id + ' ' + (x.name || '') + ' ' + img;
      if (/smith/i.test(t)) return 'smith'; if (/(^|[^a-z])ez([^a-z]|$)/i.test(t)) return 'ez';
      if (['squat', 'bench_press', 'rdl', 'hip_thrust'].indexOf(id) >= 0 || /barbell/i.test(img)) return 'barre'; return null; };
    window.barKg = function(kind){ var b = Object.assign({}, __BAR_DEF, profile().bars || {}); return b[kind] == null ? null : b[kind]; };
    window.setBarKg = function(kind, kg){ var p = Store.get('profile', {}), b = Object.assign({}, __BAR_DEF, p.bars || {}); b[kind] = kg; Store.set('profile', Object.assign({}, p, { bars: b })); };
  }
  // Refus d'exercice 🚫 (copie de dev/src/program.js, si l'app web en ligne est plus ancienne) : même règle que les variantes
  if (typeof takeAlt !== 'function') {
    window.refuseAlts = function(i){ var w = liveWorkout(), cur = w && w.ex[i] && w.ex[i].id; return cur ? replacementsFor(cur, w.ex.map(function(e){ return e.id; })).slice(0, 4) : []; };
    window.takeAlt = function(i, id, ban){ var w = liveWorkout(); if (!w || !w.ex[i]) return null; var old = w.ex[i].id; if (id === old) return { id: id, added: false };
      var added = (w.ex[i].sets || []).length > 0;
      updW(function(o){ if (added) { o.ex[i].done = true; o.ex.splice(i + 1, 0, { id: id, sets: [] }); } else { o.ex[i] = { id: id, sets: [] }; } });
      if (ban) banEx(old); if (typeof S !== 'undefined') S.draft = {}; return { id: id, added: added }; };
    window.dropEx = function(i, ban){ var w = liveWorkout(); if (!w || !w.ex[i]) return null; var old = w.ex[i].id, kept = (w.ex[i].sets || []).length > 0;
      updW(function(o){ if (kept) o.ex[i].done = true; else o.ex.splice(i, 1); }); if (ban) banEx(old); if (typeof S !== 'undefined') S.draft = {}; return { kept: kept }; };
  }
  // « Modifier la séance » (livraison 4) : ordre, retrait caché / supprimé, ré-ajout d'un caché, « hidden » retiré à la fin (edit-inject.ts)
  ${editInject}
  // question de fin de séance (livraison 5) : changements, « Terminer et garder », remplaçants marqués (end-inject.ts)
  ${endInject}
  // Gestes de l'écran verrouillé (24/12) : chaque série notée depuis la carte porte un numéro, jamais comptée deux fois (carte-inject.ts)
  ${carteInject}
  // Widgets (24/12) : lecture seule de ce qui existe déjà (widgets-inject.ts)
  ${widgetsInject}
  // Minuteur de repos (copie de dev/src/extras.js, si l'app web en ligne est plus ancienne) : durée de base par exercice,
  // gros 2:30 / petits 1:45, gardée dans program.rest (synchronisé) ; anciennes durées copiées à part une fois, rien supprimé
  // « Reps visées » d'un exercice, réglée dans la fiche (program.ranges, synchronisé) — même règle que core.js setRange
  if (typeof setRange !== 'function') {
    window.setRange = function(id, lo, hi){ lo = Math.round(+lo); hi = Math.round(+hi); if (!(lo >= 1 && hi > lo && hi <= 50)) return repRange(id);
      var doc = clone(Store.get('program', {})); doc.ranges = Object.assign({}, doc.ranges || {}); doc.ranges[id] = [lo, hi]; Store.set('program', doc); return [lo, hi]; };
  }
  if (typeof setRest !== 'function') {
    var GROS = ['squat', 'bench_press', 'rdl', 'leg_press', 'hack_squat', 'hip_thrust', 'pull_up', 'lat_pulldown_pron', 'row_neutral_close', 'row_pron_wide', 'incline_press_machine', 'chest_press', 'db_incline_press', 'shoulder_press', 'dips', 'bulgarian', 'lunges', 'db_row'];
    window.restBaseOf = function(id){ if (GROS.indexOf(id) >= 0) return 150; var x = getEx(id); return x && x.parent && GROS.indexOf(x.parent) >= 0 && !/pull-?over/i.test(x.name || '') ? 150 : 105; };
    window.restDefault = function(id){ var v = (Store.get('program', {}).rest || {})[id]; return v > 0 ? v : restBaseOf(id); };
    window.setRest = function(id, sec){ var v = Math.min(300, Math.max(30, Math.round((+sec || 0) / 15) * 15)), doc = clone(Store.get('program', {}));
      doc.rest = Object.assign({}, doc.rest || {}); doc.rest[id] = v; Store.set('program', doc); return v; };
    try { if (!localStorage.getItem('muscu_rest_v3')) { var m = JSON.parse(localStorage.getItem('muscu_rest') || '{}');
      if (Object.keys(m).length) Store.set('rest-old-' + Date.now(), { at: Date.now(), from: navigator.userAgent.slice(0, 80), values: m });
      localStorage.setItem('muscu_rest_v3', '1'); } } catch (e) {}
  }
  var barInfo = function(id){ var k = barOf(id); return k ? { kind: k, kg: barKg(k) } : null; };
  // mouvement du mannequin : celui de l'exercice, sinon de l'exercice d'origine (variante créée)
  // pas de mouvement connu (catalogue, exercice perso sans modèle) : mannequin debout immobile, jamais de mouvement deviné (30/11)
  // Types de mesure (livraison 3b, 30/11) : copie de mtOf (dev/src/program.js), utilisée si l'app web en ligne est plus ancienne
  if (typeof mtOf !== 'function') {
    window.EX_MT = { pull_up: 'lest', dips: 'lest' };
    window.mtOf = function(id, depth){ var x = getEx(id), ok = { wr: 1, r: 1, lest: 1, assist: 1, time: 1, dist: 1 };
      if (x.mt) return ok[x.mt] ? x.mt : 'wr'; if (EX_MT[id]) return EX_MT[id];
      if (x.parent && (depth || 0) < 5) { if (/assist/i.test(x.name || '')) return 'assist';
        var v = ((EX_DB[x.parent] || [])[2] || []).find(function(t){ return varKey(x.parent, t) === id; }); if (v && v[0] !== 'libre') return 'wr';
        return mtOf(x.parent, (depth || 0) + 1); }
      return 'wr'; };
  }
  // série de travail (reps, durée ou distance) et score d'une série (record) : mêmes règles que measure.js / measure.ts
  var isWork = function(s){ return !s.wu && ((+s.r || 0) > 0 || (+s.sec || 0) > 0 || (+s.km || 0) > 0); };
  var bwNow = function(){ return (typeof latestWeight === 'function' ? +latestWeight() : 0) || 75; };
  var e1 = function(w, r){ return w * (1 + r / 30); };
  var score = function(s, mt, bw){ var w = +s.w || 0, r = +s.r || 0;
    return mt === 'r' ? r : mt === 'time' ? (+s.sec || 0) : mt === 'dist' ? (+s.km || 0) : mt === 'lest' ? e1(bw + w, r) : mt === 'assist' ? e1(Math.max(0, bw - w), r) : e1(w, r); };
  // séances passées d'un exercice (séries de travail), plus récente d'abord ; all = workouts()
  // w.ses : séance du programme quand la séance a reçu un autre nom après coup (« Modifier », app web : modifseance.js, 23/12)
  var histOf = function(all, exId, excludeId, routine){ var o = []; all.forEach(function(w){ if (w._id === excludeId || (routine && (w.ses || w.name) !== routine)) return;
    (w.ex || []).forEach(function(e){ if (e.id !== exId) return; var ws = (e.sets || []).filter(isWork); if (ws.length) o.push({ date: w.start, sets: ws, wid: w._id, light: !!w.light }); }); }); return o; };
  var patOf = function(id){ var x = getEx(id), r = x.like && typeof likeRoot === 'function' ? likeRoot(x.like, id) : null;
    return EX_ANIM[id] || (x.parent && EX_ANIM[x.parent]) || (x.like && EX_ANIM[x.like]) || (r && EX_ANIM[r]) || 'still'; };
  var thumb = function(id){ var im = exImgOf(id); return im ? exImg(im, 0) : null; };
  // exercice désigné par sa place dans la séance en cours (nombre) ou par son identifiant (texte, hors séance)
  var exAt = function(at){ if (typeof at === 'string') { if (at && /^v_/.test(at) && !EX[at] && !customEx()[at]) at = ensureVariant(at, at) || at; return at ? { id: at, sets: [] } : null; } var w = liveWorkout(); return w && w.ex[at] ? w.ex[at] : null; };
  // ---- séance inspiré d'une autre appli (06/12, src/data/seance-rows.ts et records-live.ts) ----
  var bestsF = ${bestsJs}; /* meilleures séries par type (records-live.ts, testée : records-live.test.ts) */
  // types de série (décision Séance 8 du 18/12) : 'd', 'f' + techniques avancées ; « rp » = mini-séries d'un rest-pause / myo-reps (« 6+3+2 »)
  var KOK = ['d', 'f', 'rp', 'my', 'pa', 'tp', 'pt', 'am', 'ng'];
  /* records et maxima : « 6+3+2 » compte comme sa plus longue mini-série, partielles et négatives ne comptent pas (recView, measure.ts) */
  var recV = function(s){ if (!s) return null; if (!s.wu && (s.k === 'pt' || s.k === 'ng')) return null; if (s.rp && s.rp.length > 1) { var o = {}; for (var q in s) o[q] = s[q]; o.r = Math.max.apply(null, s.rp.map(function(x){ return +x || 0; })); return o; } return s; };
  var recVs = function(L){ return (L || []).map(recV).filter(Boolean); };
  var setOut = function(s){ var o = { w: +s.w || 0, r: +s.r || 0, wu: !!s.wu }; if (s.sec) o.sec = +s.sec; if (s.km) o.km = +s.km; if (KOK.indexOf(s.k) >= 0) o.k = s.k; if (s.rp && s.rp.length > 1) o.rp = s.rp.slice(); if (s.rir != null) o.rir = s.rir; return o; };
  // la dernière séance de cet exercice (même variante), avec TOUTES ses séries (échauffements et types compris) : colonne PRÉCÉDENT
  var lastFull = function(all, exId, exclude, routine){ var lg = null; /* une séance légère ne sert de repère que s'il n'y a rien d'autre (lot 5) */ for (var k = 0; k < all.length; k++) { var w = all[k]; if (w._id === exclude || (routine && (w.ses || w.name) !== routine)) continue;
    var e = (w.ex || []).find(function(x){ return x.id === exId && (x.sets || []).some(isWork); }); if (e) { var rl = { date: w.start, sets: e.sets.map(setOut) }; if (!w.light || typeof SLX !== 'object') return rl; lg = lg || rl; } } return lg; };
  // matériel (pas du pavé, conversion entre variantes) : catalogue, sinon le nom
  var eqOf = function(id){ var x = getEx(id) || {}, e = (typeof EX_EQ !== 'undefined' && EX_EQ[id]) || x.eq || null; if (e && e !== 'autre') return e;
    var t = (x.name || '') + ' ' + id; if (/halt[eè]re|dumbbell|(^|_)db_/i.test(t)) return 'halteres'; if (/poulie|c[aâ]ble|cable/i.test(t)) return 'poulie';
    if (/smith/i.test(t)) return 'barre'; if (/machine|presse/i.test(t)) return 'machine'; if (typeof barOf === 'function' && barOf(id)) return 'barre'; return e; };
  // 1re fois avec cette variante : la dernière fois avec une AUTRE variante du même exercice (« 1re fois en haltères · avec la barre… »)
  var sibOf = function(all, exId, exclude){ if (typeof varRoot !== 'function') return null; var root = varRoot(exId);
    for (var k = 0; k < all.length; k++) { var w = all[k]; if (w._id === exclude) continue;
      var e = (w.ex || []).find(function(x){ return x.id !== exId && varRoot(x.id) === root && (x.sets || []).some(isWork); });
      if (e) return { name: getEx(e.id).name, eq: eqOf(e.id), date: w.start, sets: e.sets.map(setOut) }; } return null; };
  // plan série par série du programme (types w / n / d) pour les lignes de départ
  var planKOf = function(lw, e){ var t = program()[lw.name] || {}, ex = t.ex || [], src = ex.indexOf(e.id) >= 0 ? e.id : e.from && ex.indexOf(e.from) >= 0 ? e.from : null;
    return src && !e.swapped && t.plan && t.plan[src] ? t.plan[src].map(function(z){ return z.t || 'n'; }) : null; };
  // séries prévues : avec des lignes à faire enregistrées (pend), ce sont elles qui comptent (séries pas cochées, fin de séance)
  var plan0 = typeof sxPlanOf === 'function' ? sxPlanOf : null;
  if (plan0) window.sxPlanOf = function(w){ var f = plan0(w); return function(id){
    var e = (w.ex || []).find(function(x){ return x.id === id && !x.swapped && Array.isArray(x.pend); }); if (!e) return f(id);
    return (e.sets || []).filter(function(z){ return !z.wu; }).length + e.pend.filter(function(p){ return p.k !== 'w'; }).length; }; };
  // fin de séance : les lignes à faire ne sont pas enregistrées (rien à garder dans la séance terminée)
  if (typeof ACT !== 'undefined' && ACT.finishW && !ACT.__pendFin) { var fw0 = ACT.finishW; ACT.__pendFin = 1;
    ACT.finishW = function(){ var w = liveWorkout(); if (w && (w.pendV || (w.ex || []).some(function(e){ return e.pend || e.skip; }))) updW(function(o){ delete o.pendV; o.ex.forEach(function(e){ delete e.pend; delete e.skip; }); }); return fw0.apply(this, arguments); }; }
  // durée de la séance = (maintenant ou début de la pause) − durBase ; durBase = début + pauses finies + correction
  var durBaseOf = function(lw, now){ return lw.start + (typeof sxPausedMs === 'function' ? sxPausedMs(Object.assign({}, lw, { pauses: (lw.pauses || []).filter(function(p){ return p.b; }) }), now) : 0) + (lw.cut || 0); };
  // onglet allumé dans la barre pendant que la séance de l'app iPhone est ouverte par-dessus une autre page (06/12)
  var mark = null;
  var markNav = function(){ if (!mark) return; var bs = document.querySelectorAll('#nav [data-act=tab]'); for (var k = 0; k < bs.length; k++) bs[k].classList.toggle('on', bs[k].getAttribute('data-v') === mark); };
  // séance en cours en très court : pastille de l'app iPhone sur tous les onglets (06/12), sans recalculer toute la séance
  var lite = function(){ var lw = typeof liveWorkout === 'function' ? liveWorkout() : null; return lw ? { id: lw._id, name: lw.name, durBase: durBaseOf(lw, Date.now()), paused: lw.paused || null } : null; };
  window.__mb = {
    vm: function(){
      var lw = liveWorkout(), P = program(), pr = profile();
      var out = { programs: Object.keys(P).map(function(n){ return { name: n, n: (P[n].ex || []).length }; }), inc: pr.increment || 2.5, live: null };
      // bloc 2, livraison B : programme actif et prochaine séance dans l'ordre (null avec une app web pas encore mise à jour)
      out.prog = typeof progInfo === 'function' ? progInfo() : null;
      // bloc 2, livraison D : Réglages muscu (Profil) — écran allumé, fin du repos, plus petit disque
      // fin du repos : telle qu'enregistrée (null = pas encore choisie : c'est l'iPhone qui garde son réglage et l'envoie)
      out.keepAwake = pr.keepAwake !== false; out.restAuto = pr.restAuto !== false; out.restWu = typeof restWu === 'function' ? restWu() : 60; out.recSnd = pr.recSnd !== false; out.recVib = pr.recVib !== false; /* Réglages muscu : son et vibration du record (06/12) */ out.restAlert = pr.restAlert === 'vibr' || pr.restAlert === 'son' ? pr.restAlert : null; out.plateMin = +pr.plateMin || null;
      // livres (Profil › Unités, 20/12) : unité des charges et du poids du corps ; kg avec une app web plus ancienne (tout reste stocké en kg)
      out.uW = typeof uW === 'function' ? uW() : 'kg'; out.uB = typeof uB === 'function' ? uB() : 'kg';
      // ce que sait faire l'app web en ligne : pas de bouton qui ne ferait rien avec une version plus ancienne
      out.caps = { pause: typeof wPauseNow === 'function', today: typeof progRirOff === 'function', ss: typeof ssLinkLive === 'function', unchecked: typeof uncheckedInfo === 'function', day: typeof sxMoveDay === 'function', past: typeof pastGo === 'function' && typeof addDays === 'function',
        gen: typeof ACT.genOpen === 'function', salle: typeof ACT.msOpen === 'function', lieu: typeof lieuJourSet === 'function', pd: typeof PDX === 'object', wu: typeof WUX === 'object', sl: typeof SLX === 'object' }; out.today = todayKey();
      if (out.caps.pd && out.prog && out.prog.next) out.prog = Object.assign({}, out.prog, { next: Object.assign({}, out.prog.next, { dur: PDX.dur(out.prog.next.name) }) }); // « Moins de temps » (lot 4)
      // décharge en cours ou conseillée (deloadCardHTML du web, onglet Séance)
      try { var da = !liveWorkout() && typeof deloadAdvice === 'function' && ACT.deloadStart ? deloadAdvice() : null; out.semaine = out.caps.sl ? SLX.card() : null; out.leger = out.caps.sl ? SLX.what() : null;
        out.deload = !da || out.caps.sl ? null : da.active ? { until: da.until } : { weeks: da.weeks, why: da.why }; } catch (e) { out.deload = null; }
      out.lieuHab = typeof lieuHabituel === 'function' ? lieuHabituel() : null; // lieu proposé avant de commencer
      // bloc 2, livraison C : séance fermée toute seule (5 h sans série), avec « Annuler »
      var ac = typeof autoClosedW === 'function' ? autoClosedW() : null;
      out.autoClosed = ac ? { id: ac._id, name: ac.name, min: Math.round(wDurMs(ac) / 60000), h: autoCloseH() } : null;
      // compléments (19/12, Pro essai) : « 💊 Créatine prise aujourd'hui ? » après une séance terminée aujourd'hui (complements.js)
      out.creat = typeof suCreatAsk === 'function' ? suCreatAsk() : null;
      // suivi des douleurs (09/12) : « Ton épaule, ça va mieux ? » 14 jours après (douleurs.js)
      var fu = typeof painFollowUp === 'function' ? painFollowUp() : null;
      out.follow = fu ? { zone: fu.zone, title: (fu.zone === 'autre' ? 'Ta douleur' : painCap(painZone(fu.zone).ton)) + ', ça va mieux ?', ago: painAgoTxt(fu) } : null;
      if (!lw) return out;
      // « Dernière fois » : n'importe quelle séance (défaut) ou même routine (Profil → Séance). Calculé ici pour marcher
      // aussi avec une app web pas encore mise à jour (mêmes règles que core.js : exerciseHistory, lastNote, exDraft).
      var routine = pr.lastScope === 'routine' ? lw.name : null, all = workouts();
      var work = function(e){ return (e.sets || []).filter(isWork); }, bw = bwNow();
      var hist = function(exId, scoped){ return histOf(all, exId, lw._id, scoped ? routine : null); };
      var lastNote = function(exId){ for (var k = 0; k < all.length; k++) { var w = all[k]; if (w._id === lw._id) continue;
        var e = (w.ex || []).find(function(x){ return x.id === exId && x.note; }); if (e) return e.note; } return ''; };
      // calories de la séance (modèle Scott 2014, energy.js) : nettes par les séries + métabolisme de repos par minute
      var kcal = typeof workoutKcal === 'function' ? { net: workoutKcal(lw), bmrMin: bmr(pr, latestWeight()) / 1440 } : null;
      var now = Date.now(), ask = typeof sxPauseAsk === 'function' ? sxPauseAsk(lw, now, 15) : null;
      // « Ma salle », lot D : le lieu du jour de la séance (pastille « Aujourd'hui : en salle ▾ ») et les exercices pas faisables dans ce lieu
      var sctx = typeof salleCtx === 'function' && typeof lieuJourSet === 'function' ? salleCtx(lieuDuJour()) : null;
      out.live = { id: lw._id, name: lw.name, start: lw.start, kcal: kcal, lieu: sctx ? { id: sctx.lieu, txt: lieuNom(sctx.lieu, 2), hab: lieuHabituel() } : null,
        durBase: durBaseOf(lw, now), past: !!lw.past,
        allDone: typeof FSX === 'object' ? FSX.allDone() : null, // « Tout est fait » (étape 2) : séries faites sur séries prévues, quand tout est coché
        day: dateKey(new Date(lw.start)), // jour de la séance (modifiable, comme le champ « Date » du web)
        /* échauffement en une case (17/12) : seulement si la séance du programme en prévoit un ; même case que la séance web (warmDone) */
        warm: (P[lw.name] || {}).warmup ? { done: !!lw.warmDone, items: typeof WARMUP_UPPER !== 'undefined' ? WARMUP_UPPER.map(function(x){ return x[0]; }) : [] } : null,
        paused: lw.paused || null, ask: ask, notes: lw.notes || '', lastAct: typeof sxActAsk === 'function' ? sxActAsk(lw) : null, /* séries et reprises seulement (pas une note) */ askOff: lw.askOff || null,
        rirToday: lw.rirOn != null ? !!lw.rirOn : (typeof progAdv === 'function' ? !!progAdv().rir : false), light: lw.light != null ? !!lw.light : (typeof isDeload === 'function' ? isDeload() : false),
        ex: lw.ex.map(function(e, i){
        var x = getEx(e.id), h = hist(e.id, true), last = (typeof SLX === 'object' && h.find(function(z){ return !z.light; })) || h[0], /* comme le web : une séance légère n'est pas un repère */ rr = repRange(e.id), sug = suggestion(e.id, lw._id, routine || undefined);
        // pastille « Objectif » : le cas du conseil (une app web pas encore mise à jour ne le donne pas : mêmes règles que suggestion())
        if (!sug.kind) { var top = last ? Math.max.apply(null, last.sets.map(function(s){ return s.w; })) : 0;
          sug = Object.assign({}, sug, { lo: rr[0], hi: rr[1], top: top, kind: !last ? 'first' : sug.up ? 'up'
            : last.sets.some(function(s){ return s.w === top && s.r < rr[0]; }) ? 'under' : 'keep' }); }
        /* record : séries comme les records de Progrès (échauffement selon le réglage) quand l'app web le sait (bloc 3, 03/12) */
        /* prior = maxima des séries d'avant (mêmes champs que recordPrior, measure.ts) ; null s'il n'y a aucune séance d'avant (jamais de record la 1re fois) ; */
        /* prior = séances d'avant SEULEMENT (« jamais la 1re fois » se lit là, comme l'écran Records) ; dayOther = séries du même exercice */
        /* dans les autres cartes de cette séance (comptées dans les maxima par recordKindLive, measure.ts ; relecture du 03/12 au soir) */
        var mt = mtOf(e.id), st = typeof statSets === 'function' && typeof exerciseHistory === 'function', wuS = st && typeof profile === 'function' && !!profile().wuStats;
        var prevH = (st ? exerciseHistory(e.id, lw._id, undefined, true) : hist(e.id, false)).filter(function(z){ return z.sets && z.sets.length; });
        var prior = null, dayOther = [];
        lw.ex.forEach(function(o, k){ if (k !== i && o.id === e.id) dayOther = dayOther.concat((st ? statSets(o) : work(o)).map(function(z){ var d = { w: z.w, r: z.r, sec: z.sec, km: z.km, wu: !!z.wu }; if (z.k) d.k = z.k; if (z.rp) d.rp = z.rp; return d; })); });
        var best = null;
        if (prevH.length) {
          var pool = [], dpool = [];
          prevH.forEach(function(z){ pool = pool.concat(recVs(z.sets)); recVs(z.sets).forEach(function(s){ dpool.push({ w: s.w, r: s.r, sec: s.sec, km: s.km, d: z.date }); }); });
          prior = recPrior(pool);
          best = { all: bestsF(dpool), year: bestsF(dpool, Date.now() - 365 * 864e5) }; // « avant » des records, 🥇 / 🥈 (records-live.ts)
        }
        var pf = lastFull(all, e.id, lw._id, routine), pn = typeof sxPlanOf === 'function' && plan0 ? plan0(lw)(e.id) : 0;
        // pré-remplissage (comme exDraft) : la série d'avant de cette séance, sinon le conseil de charge, sinon la même série la dernière fois
        var ws = work(e), lastW = ws[ws.length - 1], gs = last ? last.sets[ws.length] : null;
        // remplaçant jamais fait (« Prendre ») : son poids de départ « environ », modifiable, et la pastille « Départ : environ … » tant qu'aucune série n'est notée
        // poids de départ « environ » : noté par « Prendre », ou variante jamais faite du programme (lineStart, conseil.js, 10/12) ; app web plus ancienne : celui de la ligne
        var st0 = mt === 'wr' ? (typeof lineStart === 'function' ? lineStart(e) : e.start) : null; if (!(st0 > 0)) st0 = null;
        if (st0 != null && sug.kind === 'first' && !ws.length) sug = Object.assign({}, sug, { start: st0 });
        var dw = lastW ? lastW.w : (sug.w != null ? sug.w : (gs ? gs.w : (st0 != null ? st0 : '')));
        var drr = lastW ? lastW.r : (sug.up ? rr[0] : sug.reps && sug.reps.length ? sug.reps[Math.min(ws.length, sug.reps.length - 1)] : gs ? Math.min(Math.max(gs.r + 1, rr[0]), rr[1]) : rr[1]);
        return { id: e.id, name: typeof pdName === 'function' ? pdName(e.id) : x.name, pd: typeof PDX === 'object' ? PDX.ex(lw, i) : null, ru: typeof MTX === 'object' ? MTX.ex(lw, i) : null, cd: typeof CDX === 'object' ? CDX.ex(lw, i, sug) : null, img: thumb(e.id), focus: (x.focus || []).map(function(m){ return (MUSCLES[m] || [m])[0]; }), done: !!e.done, hidden: !!e.hidden, sets: e.sets || [],
          last: last ? { date: last.date, sets: last.sets } : null, note: e.note || '', lastNote: lastNote(e.id),
          sug: sug, rr: rr, draft: { w: dw, r: drr }, start: st0, rest: restDefault(e.id), prior: prior, dayOther: dayOther, wuStats: wuS, bar: barInfo(e.id), wb: typeof mtBarKg === 'function' ? mtBarKg(e.id) : undefined, barSup: typeof mtBarSup === 'function' ? mtBarSup(e.id) : false, mt: mt, bw: bw,
          hint: typeof progSetHint === 'function' ? progSetHint(lw, e.id, ws.length) : '', rirOff: typeof progRirOff === 'function' ? !!progRirOff() : false,
          dropped: !!e.dropped, swapped: !!e.swapped, ss: e.ss || null, ssRest: typeof sxRestAfter === 'function' ? sxRestAfter(lw.ex, i) : true,
          ssNext: (function(){ var k = typeof sxNextInGroup === 'function' ? sxNextInGroup(lw.ex, i) : null; return k != null ? getEx(lw.ex[k].id).name : null; })(),
          prev: pf, planK: planKOf(lw, e), planN: pn || 0, pend: Array.isArray(e.pend) ? e.pend : null, eq: eqOf(e.id), sib: pf ? null : sibOf(all, e.id, lw._id), best: best,
          // 4c (09/12) : « ⚠ Peut charger ton épaule » si une douleur est déclarée et que l'exercice dépasse le seuil (douleurs.js)
          risk: typeof exRisk === 'function' ? (function(z){ return z ? painZone(z).ton : null; })(exRisk(e.id)) : null,
          nf: sctx && !exFaisable(e.id, sctx.lieu, sctx) ? lieuTxt(sctx.lieu).pas : null };
      }) };
      if (out.caps.wu) { out.live.wuLine = WUX.line(lw); out.live.wuMenu = WUX.menu(lw); } if (out.caps.sl) out.live.sl = SLX.live(lw); // lot 5
      if (out.caps.pd) Object.assign(out.live, PDX.live(lw)); // finir en 10 minutes, exercices reportés (lot 4)
      return out;
    },
    send: function(id){ nomAttend(); try { send({ type: 'vm', id: id, vm: this.vm() }); } catch(e) { send({ type: 'vm', id: id, error: String(e) }); } },
    act: function(k, a){
      var lw = liveWorkout();
      // marqueur : ce pont sait dire « pas faite » (skip) ; sans lui (app iPhone plus ancienne), une ligne disparue ne réduit jamais le programme
      if (lw && a && Array.isArray(a.pend) && lw.pendV !== 2) updW(function(w){ w.pendV = 2; });
      if (k === 'start') { var had = !!liveWorkout(); ACT.startW({ dataset: { v: a.name } }); if (!had && a.lieu && typeof lieuJourSet === 'function') lieuJourSet(a.lieu); } // lieu choisi avant de commencer
      else if (k === 'log') { if (typeof wResume === 'function') wResume(); updW(function(w){ var s = { w: a.w == null ? 0 : a.w, r: a.r == null ? 0 : a.r, rir: a.wu ? null : (a.rir == null ? null : a.rir), wu: !!a.wu, t: Date.now() };
          if (a.sec != null) s.sec = a.sec; if (a.km != null) s.km = a.km; if (KOK.indexOf(a.k) >= 0) s.k = a.k; if (a.rp && a.rp.length > 1 && (a.k === 'rp' || a.k === 'my')) s.rp = a.rp; w.ex[a.i].sets.push(s); // durée / distance (3b), type (06/12)
          if (Array.isArray(a.pend)) w.ex[a.i].pend = a.pend; }); // lignes qui restent à faire (séance inspiré d'une autre appli)
        if (typeof S !== 'undefined' && S.draft) { var d = S.draft[a.i] || (S.draft[a.i] = {}); d.w = a.w; d.r = a.r; if (a.sec != null) d.sec = a.sec; if (a.km != null) d.km = a.km; } }
      else if (k === 'del') updW(function(w){ w.ex[a.i].sets.splice(a.j, 1); if (Array.isArray(a.pend)) w.ex[a.i].pend = a.pend; });
      else if (k === 'ins') updW(function(w){ var e = w.ex[a.i]; if (!e || !a.set) return; e.sets.splice(Math.min(a.j, e.sets.length), 0, a.set); if (Array.isArray(a.pend)) e.pend = a.pend; }); // « Annuler » une série retirée
      else if (k === 'pend') updW(function(w){ if (w.ex[a.i]) { w.ex[a.i].pend = Array.isArray(a.pend) ? a.pend : []; if (a.skip > 0) w.ex[a.i].skip = (w.ex[a.i].skip || 0) + a.skip; if (a.unskip > 0) { var sk = Math.max(0, (w.ex[a.i].skip || 0) - a.unskip); if (sk) w.ex[a.i].skip = sk; else delete w.ex[a.i].skip; } } }); // skip : séries pas faites, écartées (pas un changement du programme, seanceend.js) ; lignes à faire (ajout, retrait, type, valeur tapée)
      else if (k === 'edit') updW(function(w){ var s = w.ex[a.i].sets[a.j]; if (s) { s.w = a.w == null ? 0 : a.w; s.r = a.r == null ? 0 : a.r; if (a.sec != null) s.sec = a.sec; if (a.km != null) s.km = a.km; if (a.kind != null) { if (a.kind === 'w') { s.wu = true; delete s.k; } else { s.wu = false; if (KOK.indexOf(a.kind) >= 0) s.k = a.kind; else delete s.k; } if (a.kind !== 'rp' && a.kind !== 'my') delete s.rp; } if (a.rp !== undefined) { if (a.rp && a.rp.length > 1) s.rp = a.rp; else delete s.rp; } /* type (06/12) */
          s.rir = s.wu ? null : (a.rir == null ? null : a.rir); } });
      else if (k === 'note') updW(function(w){ if (!w.ex[a.i]) return; if (a.note) w.ex[a.i].note = a.note; else delete w.ex[a.i].note; });
      else if (k === 'warm') updW(function(w){ w.warmDone = !!a.on; }); // « Échauffement fait » (warmAll du web)
      else if (k === 'done') updW(function(w){ w.ex[a.i].done = true; });
      else if (k === 'reopen') updW(function(w){ w.ex[a.i].done = false; });
      else if (k === 'finish') ACT.finishW();
      else if (k === 'cancel') { if (lw) Store.del(lw._id); if (typeof restStop === 'function') restStop(); } // séries à rattraper : la dernière séance terminée les garde (bloc 2)
      else if (k === 'bar') setBarKg(a.kind, a.kg == null ? null : a.kg);
    },
    // appels avec réponse (promesse) : __mb.call(id, nom, [arguments]) → message { type: 'res', id, value | error }
    call: function(id, name, args){
      var fn = this.fn[name];
      Promise.resolve().then(function(){ return fn.apply(null, args || []); })
        .then(function(v){ send({ type: 'res', id: id, value: v === undefined ? null : v }); }, function(e){ send({ type: 'res', id: id, error: String(e) }); });
    },
    fn: {
      // « Pas envie » : jusqu'à 4 exercices de la salle pour les mêmes muscles, puis remplacer / retirer (même règle que les variantes)
      refuse: function(i){ var w = liveWorkout(); if (!w || !w.ex[i]) return null; var x = getEx(w.ex[i].id);
        return { name: x.name, sets: (w.ex[i].sets || []).length, alts: refuseAlts(i).map(function(id){ var y = getEx(id);
          return { id: id, name: y.name, focus: (y.focus || []).map(function(m){ return (MUSCLES[m] || [m])[0]; }), img: thumb(id) }; }) }; },
      takeAlt: function(i, id, ban){ return takeAlt(i, id, !!ban); },
      // « Ma salle », lot C (11/12) : la question du lieu puis « Ton matériel », une seule fois, au premier « Remplacer… ». Ce sont des
      // feuilles de l'app web : l'iPhone ferme sa fenêtre Remplacer, montre la page web, et rouvre Remplacer quand c'est fini
      // (message « open remplacer »). App web publiée plus ancienne : jamais de question.
      // lot D : le lieu du jour (cette séance seulement) ; lot E : décocher une ligne de matériel dans le lieu du jour, et « Annuler »
      lieuSet: function(l){ return typeof lieuJourSet === 'function' ? lieuJourSet(l) : false; },
      salleDec: function(id){ if (typeof salleBrut !== 'function') return null; var L = lieuDuJour(), l = typeof salleLigne === 'function' ? salleLigne(id) : SALLE.by[id]; if (!l || !salleCoche(L, id)) return null;
        var avant = salleBrut(L, id); salleSet(L, id, false); return { id: id, nom: l.nom, lieu: L, lieuTxt: lieuNom(L, 2), avant: avant }; },
      salleUndo: function(d){ return typeof salleRemet === 'function' && d ? salleRemet(d.lieu, d.id, d.avant) : false; },
      salleDue: function(){ return typeof salleQuestionDue === 'function' && typeof salleQuestionOuvrir === 'function' && !!salleQuestionDue(); },
      // depuis l'onglet Séance natif (17/12) : le générateur (feuille web) ou Ma salle (page web) ; les fermer ramène à l'onglet Séance
      seanceWeb: function(v){ if (v === 'salle') { if (typeof ACT.msOpen !== 'function') return false; back = 'salle'; ACT.msOpen(); return true; }
        if (typeof ACT.genOpen !== 'function') return false; document.querySelectorAll('.toast').forEach(function(x){ x.remove(); }); S.tab = 'workout'; lastTab = 'workout'; render(); ACT.genOpen(); back = 'gen'; return true; },
      salleAsk: function(i){ if (typeof salleQuestionOuvrir !== 'function') return false;
        salleQuestionOuvrir(function(){ send({ type: 'open', screen: 'remplacer', i: i }); return true; }); return true; },
      // Remplacer (C6, 09/12) : classement « conseillé » avec sa raison, section ⚠, « J'ai mal à… » (conseil.js, douleurs.js) ;
      // avec une app web publiée plus ancienne : l'ancien classement (« Pas envie »), sans raison ni douleur
      // all (10/12, option B « Tout afficher ») : aussi les exercices proches hors de sa salle (v.out, « pas dans ta salle »)
      replace: function(i, all){ var v = typeof replaceView === 'function' ? replaceView(i, !!all) : null, w = liveWorkout();
        if (v) { v.img = thumb(v.id); v.inW = w.ex.map(function(e){ return e.id; }); v.sug.concat(v.risky, v.out || []).forEach(function(r){ r.img = thumb(r.id); }); return v; }
        if (!w || !w.ex[i]) return null; var x = getEx(w.ex[i].id);
        return { i: i, id: w.ex[i].id, name: x.name, img: thumb(w.ex[i].id), sets: (w.ex[i].sets || []).length, agreed: false, pains: [], hurt: [], old: true,
          inW: w.ex.map(function(e){ return e.id; }), sug: refuseAlts(i).map(function(id, k){ return { id: id, name: getEx(id).name, img: thumb(id), line: '', why: k === 0 ? '' : null, risk: null }; }), risky: [], riskTitle: '' }; },
      // Récents / Tous : ligne grise seulement si elle apprend quelque chose (déjà fait, ou poids de départ d'une variante du même mouvement ;
      // sinon '' : l'écran met muscle · matériel) et exercices à risque (seulement s'il y a des douleurs)
      replaceRows: function(i, ids){ var w = liveWorkout(), e = w && w.ex[i], out = {};
        var last = e && typeof altLast === 'function' ? altLast(e.id) : null;
        // altFrom (10/12) : l'exercice remplacé ; app web plus ancienne : l'ancien calcul
        var from = !e ? null : typeof altFrom === 'function' ? altFrom(e.id) : typeof eqKeyOf === 'function' ? { top: last && last.top, eq: eqKeyOf(e.id) } : null;
        var rk = typeof riskMap === 'function' ? riskMap(ids) : {};
        (ids || []).forEach(function(id){ out[id] = { line: typeof altHint === 'function' ? altHint(id, from) : typeof altLine === 'function' ? altLine(id, from) : '', risk: rk[id] ? painZone(rk[id]).ton : null }; }); return out; },
      replaceTake: function(i, id){ return typeof replaceTake === 'function' ? replaceTake(i, id) : takeAlt(i, id, false); },
      // C7 « Ne plus me le proposer » : masqué et retiré de la séance (ses séries restent, terminé)
      hideLive: function(i){ return typeof hideLive === 'function' ? hideLive(i) : dropEx(i, true); },
      painAgree: function(){ return typeof painAgree === 'function' ? painAgree() : false; },
      painAdd: function(zone, level, source){ return typeof painAdd === 'function' ? painAdd(zone, level || 2, source || 'seance') : null; },
      painRemove: function(zone){ return typeof painRemove === 'function' ? painRemove(zone) : null; },
      // décharge : 'Start' | 'Stop' | 'Snooze' (mêmes actions que la carte du web) ; exercices écartés : la liste, et « Remettre »
      deload: function(k){ var f = ACT['deload' + k], t0 = toast; if (!f) return false; toast = function(){}; try { f(); } finally { toast = t0; } return true; }, // message du web coupé : il dépassait de la barre d'onglets
      banned: function(){ return Array.from(banned()).map(function(id){ return { id: id, name: getEx(id).name }; }); },
      unban: function(id){ unbanEx(id); return true; },
      painLater: function(zone){ return typeof painAskLater === 'function' ? painAskLater(zone) : null; },
      // Profil › Mes douleurs (page web) : « Modifier », « Autre… »
      painsPage: function(add){ S.pn = add ? { add: true, zone: null, level: 2 } : {}; S.sheet = null; S.tab = typeof viewDouleurs === 'function' ? 'douleurs' : 'profile'; render(); return true; },
      dropEx: function(i, ban){ return dropEx(i, !!ban); },
      // « Modifier la séance » (livraison 4) : nouvel ordre complet, « − » confirmé
      order: function(order){ return setLiveOrder(order); },
      // « Annuler » 5 s après le retrait d'un exercice (décision 7, 18/12) : l'exercice retiré est gardé ici, unremoveEx le remet à sa place
      removeEx: function(i){ var w = liveWorkout(), x = w && w.ex[i] ? clone(w.ex[i]) : null, r = removeExLive(i); window.__mbRmEx = r && x ? { wid: w._id, i: i, ex: x, kind: r.kind } : null; return r; },
      unremoveEx: function(){ var u = window.__mbRmEx, w = liveWorkout(); window.__mbRmEx = null; if (!u || !w || w._id !== u.wid) return false;
        updW(function(o){ if (u.kind === 'hide') { var x = o.ex[u.i]; if (x && x.id === u.ex.id) delete x.hidden; } else o.ex.splice(Math.min(u.i, o.ex.length), 0, u.ex); });
        if (typeof livePlacesChanged === 'function') livePlacesChanged(); return true; },
      // Profil › Mes données (décision 3, 18/12) : texte du fichier choisi dans le sélecteur de l'iPhone → même résumé que sur le web
      restoreText: function(t){ return typeof donRestoreText === 'function' ? donRestoreText(String(t || '')) : false; },
      // « Récupérer mon historique » (23/12) : texte du fichier choisi dans le sélecteur de l'iPhone (décodé par data/import-file.ts) → même assistant que sur le web
      importText: function(t, n){ return typeof recupText === 'function' ? recupText(String(t || ''), String(n || '')) : false; },
      // « Terminer la séance ? » (livraison 5) : durée, séries, kcal et ce qui a changé ; puis terminer (garder ou non)
      endInfo: function(){ var w = liveWorkout(); if (!w) return null; var r = liveChanges(), n = 0;
        (w.ex || []).forEach(function(e){ (e.sets || []).forEach(function(s){ if (!s.wu) n++; }); });
        return { name: w.name, start: w.start, sets: n, kcal: typeof workoutKcal === 'function' ? Math.round(workoutKcal(w)) : null, lines: r ? r.lines : null,
          dur: typeof wDurMs === 'function' ? wDurMs(w) : null, unchecked: typeof uncheckedInfo === 'function' ? uncheckedInfo() : null }; },
      finishLive: function(keep, opt){ var w0 = liveWorkout(), id = w0 && w0._id, ok = finishLive(Array.isArray(keep) && typeof applyChanges === 'function' ? keep : !!keep && keep.length !== 0, opt), f = id ? Store.get(id) : null; // keep : cases cochées (liste de clés), sinon oui / non ; kcal après « Marquer faites »
        return { ok: !!ok, kcal: f && typeof workoutKcal === 'function' ? Math.round(workoutKcal(f)) : null, id: f && !f.live ? id : null, past: !!(w0 && w0.past) }; },
      // la fin de la séance (étape 2, 28/12) : le moteur est dans l'app web (FSX, dev/src/finseance.js). App web publiée plus ancienne : fsAsk rend
      // null et l'écran « Terminer la séance ? » d'avant reste. Une fenêtre au plus, enregistrée tout de suite, « Annuler », « Ce qu'il restait ».
      // pendant la séance (lot 4, 30/12) : tout le moteur est dans l'app web (PDX, dev/src/pendant.js) ; null avec une app web plus ancienne
      wu: function(name){ return typeof WUX === 'object' && typeof WUX[name] === 'function' ? (function(r){ if (/^(go|hold|next)$/.test(name)) setTimeout(function(){ window.__mb.send(); }, 0); /* le minuteur n'est qu'en mémoire : prévenir l'écran */ return r; })(WUX[name].apply(WUX, [].slice.call(arguments, 1))) : null; },
      sl: function(name){ return typeof SLX === 'object' && typeof SLX[name] === 'function' ? SLX[name].apply(SLX, [].slice.call(arguments, 1)) : null; },
      mt: function(name){ return typeof MTX === 'object' && typeof MTX[name] === 'function' ? MTX[name].apply(MTX, [].slice.call(arguments, 1)) : null; }, // la montée en charge (mode expert, lot 6)
      cd: function(name){ return typeof CDX === 'object' && typeof CDX[name] === 'function' ? CDX[name].apply(CDX, [].slice.call(arguments, 1)) : null; }, // le conseil de charge (lot 7)
      pd: function(name){ return typeof PDX === 'object' && typeof PDX[name] === 'function' ? PDX[name].apply(PDX, [].slice.call(arguments, 1)) : null; },
      fsOn: function(){ return typeof FSX === 'object'; },
      fsAsk: function(){ return typeof FSX === 'object' ? FSX.ask() : null; },
      fsGo: function(at){ return typeof FSX === 'object' ? FSX.go(at || 0) : null; },
      fsRetry: function(){ return typeof FSX === 'object' ? !!FSX.retry() : false; },
      fsTog: function(key, ok){ return typeof FSX === 'object' ? FSX.tog(String(key), !!ok) : null; },
      fsUndo: function(){ return typeof FSX === 'object' ? FSX.undo() : false; },
      fsLock: function(){ return typeof FSX === 'object' ? FSX.lock() : false; },
      fsClose: function(){ return typeof FSX === 'object' ? FSX.close() : false; },
      fsDrop: function(){ return typeof FSX === 'object' ? FSX.drop() : false; },
      fsBack: function(){ return typeof FSX === 'object' ? FSX.back() : false; },
      fsForgot: function(){ return typeof FSX === 'object' ? FSX.forgot() : null; },
      fsStill: function(){ return typeof FSX === 'object' ? FSX.still() : false; },
      fsMiss: function(i){ return typeof FSX === 'object' ? FSX.miss(+i) : null; },
      fsAgain: function(c){ return typeof FSX === 'object' && c ? FSX.again(c) : null; },
      fsTick: function(i, id, ok, T){ return typeof FSX === 'object' ? FSX.tick(+i, String(id), !!ok, T) : false; },
      // « Bien joué ! » et cartes à partager (24/12, data/cartes.ts) : la séance enregistrée et les meilleures séries d'avant, relues par son
      // identifiant ; ne change rien. Marche avec l'app web en ligne, même plus ancienne (mêmes données que crData, dev/src/finvue.js)
      finData: function(id){ var w = id ? Store.get(id) : null; if (!w || w.live) return null;
        var sts = function(e){ return typeof statSets === 'function' ? statSets(e) : (e.sets || []).filter(function(s){ return !s.wu; }); };
        var old = workouts().filter(function(x){ return !x.live && x._id !== id && x.start < w.start; }), P = {}, mon = function(t){ var x = new Date(t); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x.getTime(); };
        (w.ex || []).forEach(function(e){ P[e.id] = []; });
        old.forEach(function(x){ (x.ex || []).forEach(function(e){ if (P[e.id]) recVs(sts(e)).forEach(function(s){ P[e.id].push({ w: s.w, r: s.r, sec: s.sec, km: s.km, d: x.start }); }); }); });
        var cks = Store.ids('card-').map(function(k){ return { c: Store.get(k), w: Store.get(k.slice(5)) }; }).filter(function(x){ return x.w && !x.w.live && x.w.start < w.start && (x.w.ex || []).some(function(e){ return sts(e).length; }); }).sort(function(a, b){ return a.w.start - b.w.start; }); // cartes déjà gagnées
        var mus = function(k){ var x = getEx(k); return (x.focus || x.prim || []).map(function(m){ return (MUSCLES[m] || [])[1]; }).filter(Boolean); };
        var ms = !(w.end > w.start) ? null : typeof sxDurMs === 'function' ? sxDurMs(w, w.end) : w.end - w.start, nx = typeof progNext === 'function' ? progNext() : null, C = profile().card || {};
        return { id: id, name: w.name || 'Séance', day: fmtDay(dateKey(new Date(w.start))), now: Date.now(), lb: typeof uW === 'function' && uW() === 'lb', durMs: ms != null && ms >= 30000 ? ms : null, n: old.length + 1,
          first: old.reduce(function(a, x){ return Math.min(a, x.start); }, w.start), last: old.reduce(function(a, x){ return Math.max(a, x.start); }, 0) || null, start: w.start, won: Store.get('card-' + id) || null, prev: cks.map(function(x){ return x.c; }), week: old.filter(function(x){ return mon(x.start) === mon(w.start); }).length + 1,
          next: nx ? { name: nx.name, rest: nx.rest == null ? null : nx.rest } : null, opts: { sq: !!C.sq, tr: !!C.tr, bw: !!C.bw, hide: !!C.hide, show: !!C.show, who: String(C.who || ''), m: String(C.m || ''), np: !!C.np },
          ex: (w.ex || []).map(function(e){ var L = P[e.id]; return { id: e.id, name: getEx(e.id).name, mt: typeof mtOf === 'function' ? mtOf(e.id) : 'wr', mus: mus(e.id), all: L.length ? bestsF(L) : null, year: L.length ? bestsF(L, w.start - 365 * 864e5) : null,
            sets: sts(e).map(function(s){ var o = { w: +s.w || 0, r: +s.r || 0 }; if (s.sec) o.sec = +s.sec; if (s.km) o.km = +s.km; if (s.wu) o.wu = true; if (s.k) o.k = s.k; if (s.rp) o.rp = s.rp; return o; }) }; }) }; },
      // la carte gagnée, rangée à part (card-<séance>, comme ckWin et ckOpen de dev/src/finvue.js) ; déjà gagnée : la même. La séance n'est pas touchée
      cardWin: function(id, c){ var k = 'card-' + id, w = Store.get(id); if (!Store.get(k) && c && w && !w.live) Store.set(k, Object.assign({}, c, { at: Date.now() })); return Store.get(k) || null; },
      cardOpen: function(id){ var k = 'card-' + id, c = Store.get(k); if (c && !c.o) Store.set(k, Object.assign({}, c, { o: Date.now() })); return Store.get(k) || null; },
      // copie réduite de la photo de couverture pour « Mes cartes » (page web, même téléphone, rien n'est envoyé) ; null = retirée
      // photos et petit mot d'une séance (lot C, 31/12, dev/src/souvenirs.js) : gardés par la page web, sur ce téléphone ; null avec une page plus ancienne
      souvGet: function(id){ return typeof SVX === 'object' ? SVX.get(id) : null; },
      souvAdd: function(id, src){ return typeof SVX === 'object' ? SVX.add(id, src) : null; },
      souvDel: function(id, k){ return typeof SVX === 'object' ? SVX.del(id, k) : null; },
      souvUndo: function(id){ return typeof SVX === 'object' ? SVX.undo(id) : null; },
      souvMot: function(id, v){ return typeof SVX === 'object' ? SVX.mot(id, v) : false; },
      cardPhoto: function(id, p){ if (typeof cpRecu !== 'function') return false; cpRecu(id, p); return true; },
      // choix des cartes (fond, format, charges, nom) : gardés dans le profil, comme sur le web
      cardOpts: function(o){ var p = JSON.parse(JSON.stringify(Store.get('profile', {}) || {})); p.card = Object.assign({}, p.card || {}, o || {}); Store.set('profile', p); return true; },
      // livraison C : pause, durée, proposition de pause, note, réglages de cette séance, supersets, séance fermée toute seule
      pause: function(since){ return typeof wPauseNow === 'function' ? wPauseNow(since) : false; },
      resume: function(){ return typeof wResume === 'function' ? wResume() : false; },
      widgetsDonnees: function(){ return window.widgetsDonnees ? window.widgetsDonnees() : null; },
      carteGestes: function(L){ return window.carteGestes ? window.carteGestes(L) : []; },
      askOff: function(){ if (typeof wAskOff === 'function') wAskOff(); return true; },
      // date de la séance et « Noter une séance passée » (parité web, lot 3, 17/12) : mêmes règles que la page web (sxMoveDay, pastGo)
      moveDay: function(k){ if (typeof sxMoveDay !== 'function' || !liveWorkout() || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(k || '') || k > todayKey()) return false;
        updW(function(o){ sxMoveDay(o, k, Date.now()); }); return true; },
      pastInfo: function(){ var nx = typeof progNext === 'function' ? progNext() : null; return { today: todayKey(), next: nx ? nx.name : null, names: Object.keys(program()), live: !!liveWorkout() }; },
      pastGo: function(n, k){ return typeof pastGo === 'function' ? !!pastGo(n, k) : false; },
      setDur: function(min){ if (typeof wSetDur === 'function') wSetDur(min); return true; },
      note: function(v){ updW(function(o){ o.notes = String(v || ''); }); return true; },
      todaySet: function(k, v){ if (k === 'light' && typeof SLX === 'object') { if (typeof isDeload === 'function' && isDeload() !== !!v) SLX.today(); return true; } if (k === 'rir' || k === 'light') updW(function(o){ o[k === 'rir' ? 'rirOn' : k] = !!v; }); return true; }, // « today » existe déjà (la date du jour)
      ssLink: function(i, j){ if (typeof ssLinkLive === 'function') ssLinkLive(i, j); return true; },
      ssUnlink: function(i){ if (typeof ssUnlinkLive === 'function') ssUnlinkLive(i); return true; },
      autoUndo: function(id){ return typeof autoReopen === 'function' ? autoReopen(id) : false; },
      autoOk: function(id){ if (typeof autoSeen === 'function') autoSeen(id); return true; },
      // la cloche de la pilule de repos et Profil › Réglages muscu : le même réglage (livraison D)
      // Profil › Sons et vibrations et Notifications (19/12, dev/src/sons.js) ; null avec une app web publiée plus ancienne
      sndGet: function(){ return typeof sndCfg === 'function' ? sndCfg() : null; },
      notifGet: function(){ return typeof notifData === 'function' ? notifData() : null; },
      relanceOff: function(){ if (typeof relanceOff !== 'function') return false; relanceOff(); return true; },
      notifPerm: function(v){ window.MUSCU_NOTIF_PERM = v; if (typeof S !== 'undefined' && (S.tab === 'notifs' || S.tab === 'reglages') && !S.sheet) render(); return true; },
      // voix du coach : proposée une seule fois, à la fin d'une séance (écran natif « voix ») ; réponse enregistrée dans le profil
      voiceDue: function(){ return typeof voiceDue === 'function' ? !!voiceDue() : false; },
      voiceAnswer: function(yes){ if (typeof setProfileKeys !== 'function') return false; setProfileKeys(yes ? { voice: true, voiceAsked: true } : { voiceAsked: true }); return true; },
      restAlertGet: function(){ var v = (Store.get('profile', {}) || {}).restAlert; return v === 'vibr' || v === 'son' ? v : null; },
      setRestAlert: function(v){ Store.set('profile', Object.assign(clone(Store.get('profile', {}) || {}), { restAlert: v === 'vibr' ? 'vibr' : 'son' })); return true; },
      // explication des calories (mêmes chiffres que energyExplainSheet du web)
      energy: function(){ var p = profile(); return { height: p.height || 0, weight: Math.round(latestWeight() * 10) / 10,
        ex1: Math.round(3 * setKcal('squat', 100, 10, 80, 175)), ex2: Math.round(3 * setKcal('squat', 130, 6, 75, 175)) }; },
      // Nutrition : journal d'une journée (mêmes calculs que l'écran Aujourd'hui du web)
      day: function(k){
        k = k || todayKey(); var d = day(k), t = dayTotals(k), T = Object.assign(targets(), dayTargets(k)), ti = dayTypeInfo(k), lab = DAY_TYPES[ti.type] || ['', ti.type];
        return { k: k, today: todayKey(), totals: { kcal: t.kcal, p: t.p, c: t.c, f: t.f }, targets: { kcal: T.kcal, p: T.p, c: T.c, f: T.f },
          type: { emoji: lab[0], label: lab[1], src: typeof daySrcLabel === 'function' ? daySrcLabel(ti.src) : ti.src }, meals: MEALS,
          // lot L5 : veille notée (« Même chose qu'hier »), poids du jour ; « l5 » = l'app web connaît le type « Auto » (choix du type du jour)
          prev: { n: (day(addDays(k, -1)).entries || []).length, kcal: dayTotals(addDays(k, -1)).kcal }, weight: d.weight || null, l5: typeof dayTypeAuto === 'function', uB: typeof uB === 'function' ? uB() : 'kg', // livres : poids du corps
          // lisser un écart (19/12) : carte du lendemain, plan en cours, ligne sous l'anneau ; absent avec une app web plus ancienne
          ec: typeof ecState === 'function' ? ecState(k) : null,
          // compléments (19/12, Pro essai) : ligne « Mes compléments » ; null si éteint, jour à venir, liste vide ou app web plus ancienne
          su: typeof suDay === 'function' ? suDay(k) : null,
          // bande des jours (19/12) : la semaine du lundi au dimanche du jour ouvert, nombre d'aliments et kcal de chaque jour, objectif de base
          // (repères ✓ • ○ du web, weekStripHTML) ; null avec une app web plus ancienne (bande sans repères)
          wk: typeof weekStart === 'function' ? { tk: targets().kcal, days: [0, 1, 2, 3, 4, 5, 6].map(function(i){ var dk = addDays(weekStart(k), i), es = day(dk).entries || [];
            return { k: dk, n: es.length, kcal: es.length ? dayTotals(dk).kcal : 0 }; }) } : null,
          // huile de cuisson (19/12) : « under » = l'aliment au-dessus duquel elle s'affiche, « oilTxt » = « Huile d'olive · Moyen »
          entries: (function(){ var P = typeof oilPairs === 'function' ? oilPairs(d.entries || []) : { kids: {} }, up = {};
            Object.keys(P.kids).forEach(function(pid){ P.kids[pid].forEach(function(o){ up[o.id] = pid; }); });
            return (d.entries || []).map(function(e){ var n = e.n || {}; var o = { id: e.id, meal: e.meal || '', name: e.name, brand: e.brand || '', g: e.g, kcal: n.kcal || 0, p: n.p || 0, c: n.c || 0, f: n.f || 0, t: e.t || 0, quick: e.src === 'rapide' || e.src === 'estim' };
              if (e.src === 'huile' && typeof oilEntryLabel === 'function') { o.oilTxt = oilEntryLabel(e); o.ico = oilIco(e); if (up[e.id]) o.under = up[e.id]; } return o; }); })() };
      },
      // bilan du lundi (lot L4, 18/12) : mêmes données que la carte du web ; null avec une app web plus ancienne (pas de carte)
      // réponse : 'ok' (Accepter), 'keep' (Garder), 'close' (✕) ; rien ne change sans 'ok'
      review: function(){ return typeof weekReviewData === 'function' ? weekReviewData() : null; },
      reviewAnswer: function(a){ return typeof weekReviewAnswer === 'function' ? weekReviewAnswer(a === 'ok' || a === 'keep' ? a : 'close') : false; },
      // profil nutrition (lot L3, 18/12) : état et enregistrement du web (profilnut.js) ; null avec une app web plus ancienne
      pnState: function(){ return typeof pnState === 'function' ? pnState() : null; },
      pnSave: function(o){ return typeof pnSave === 'function' ? pnSave(o) : false; },
      search: function(q){ return searchFoods(q).map(food); },
      // base d'aliments (lot L2, 18/12) : pays des aliments et sources (aliments.js) ; null avec une app web plus ancienne
      alState: function(){ return typeof alState === 'function' ? alState() : null; },
      alSet: function(c){ return typeof alSet === 'function' ? alSet(c) : false; },
      off: function(q){ return offSearch(q).then(function(r){ return r.map(food); }); },
      barcode: function(code){ var mine = myFoods()['bc' + code]; if (mine) return food(mine); return offBarcode(code).then(function(f){ return f ? food(f) : null; }); },
      // produit inconnu : « Saisir l'étiquette » (lot L0) — vérifié par labelCheck (label.ts), enregistré comme le web
      // (saveMyFood, clé « bc » + code) : retrouvé au prochain scan et dans « Mes aliments », synchronisé
      label: function(code, name, per100){ var c = String(code || '').replace(/\D/g, '');
        return food(saveMyFood({ name: String(name || 'Produit'), brand: '', barcode: c || null, per100: per100, unit: null })); },
      // oil : réglage de la ligne « Huile » (huile.js) ; la ligne d'huile est liée à l'aliment, l'habitude retenue par famille
      add: function(k, f, g, meal, oil){
        var W = typeof fgSee === 'function' ? fgSee(k) : null, d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || [];
        if (f.src === 'off' && f.barcode && !myFoods()['bc' + f.barcode]) saveMyFood(f);
        var e = makeEntry(f, g, meal || ''); d.entries.push(e);
        var oe = oil && typeof oilAttach === 'function' ? oilAttach(d, e, f, g, oil) : null; saveDay(k, d);
        if (oil && typeof oilCommit === 'function') oilCommit(f, oil);
        var fx = typeof fridgeConsume === 'function' ? fridgeConsume(f.name, g) : null; return Object.assign({ fridge: !!fx, oil: oe ? Math.round(oe.n.kcal) : 0 }, W ? W() : {}); // dup : « Déjà noté depuis le frigo ? »
      },
      // effacer un aliment efface aussi son huile de cuisson
      del: function(k, id){ var d = clone(day(k)), ids = typeof oilDropIds === 'function' ? oilDropIds(d.entries || [], id) : [id];
        d.entries = (d.entries || []).filter(function(e){ return ids.indexOf(e.id) < 0; }); saveDay(k, d); return true; },
      // huile de cuisson (19/12) : modifier une ligne d'huile du journal, « Ne plus proposer », « Garder »
      oilEdit: function(k, id){ return typeof oilEditInfo === 'function' ? oilEditInfo(k, id) : null; },
      oilSave: function(k, id, set){ return typeof oilSaveEdit === 'function' ? oilSaveEdit(k, id, set) : false; },
      oilStop: function(){ if (typeof oilStop !== 'function') return false; oilStop(true); return true; },
      oilKeep: function(){ if (typeof oilKeep !== 'function') return false; oilKeep(); return true; },
      // lisser un écart (19/12) : « Répartir » ('ok') ou « Non merci » ('no'), « Arrêter » ; calculs et écriture du web (ecart.js)
      ecAnswer: function(a){ return typeof ecAnswer === 'function' ? ecAnswer(a === 'ok' ? 'ok' : 'no') : false; },
      ecStop: function(){ return typeof ecStop === 'function' ? ecStop() : false; },
      // compléments (19/12, Pro essai) : cocher un complément (whey : ½, 1 ou 2 doses), « Tout pris ✓ », réglages (Profil nutrition),
      // carte créatine de la page Séance ('ok' = Oui, sinon Plus tard) ; calculs et écriture du web (complements.js)
      suTick: function(k, id, on, m){ return typeof suTick === 'function' ? suTick(k, id, !!on, +m || 1) : false; },
      suAll: function(k){ return typeof suAll === 'function' ? suAll(k) : false; },
      suState: function(){ return typeof suState === 'function' ? suState() : null; },
      suSave: function(o){ return typeof suSave === 'function' ? suSave(o) : false; },
      suCreat: function(a){ return typeof suCreatAnswer === 'function' ? suCreatAnswer(a === 'ok' ? 'ok' : 'later') : false; },
      grams: function(k, id, g){
        var d = clone(day(k)), e = (d.entries || []).find(function(x){ return x.id === id; }); if (!e) return false;
        e.g = Math.round(g); e.n = scaleNutr(e.per100 || {}, g);
        if (e.micro100) { e.micro = {}; Object.keys(e.micro100).forEach(function(m){ e.micro[m] = (+e.micro100[m] || 0) * g / 100; }); }
        saveDay(k, d); return true;
      },
      // Journal complet en natif (lot L5, 18/12) : type de jour, copier un jour, favoris, ajout rapide, poids.
      // Mêmes données et mêmes calculs que le web (nutri2.js, recipes.js, actions.js) ; null avec une app web plus ancienne.
      dayTypes: function(k){ k = k || todayKey(); if (typeof dayTypeAuto !== 'function') return null;
        var a = dayTypeAuto(k), C = typeof nutCfg === 'function' ? nutCfg() : { on: false, pct: 0 };
        return { k: k, today: todayKey(), cur: day(k).dayType && DAY_TYPES[day(k).dayType] ? day(k).dayType : '', cycle: !!(C.on && C.pct), pct: C.pct || 0,
          auto: { v: a.type, emoji: DAY_TYPES[a.type][0], label: DAY_TYPES[a.type][1], src: daySrcLabel(a.src) },
          opts: Object.keys(DAY_TYPES).map(function(v){ return { v: v, emoji: DAY_TYPES[v][0], label: DAY_TYPES[v][1] }; }) };
      },
      dtSet: function(k, v){ var d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || []; if (v && DAY_TYPES[v]) d.dayType = v; else delete d.dayType; saveDay(k, d); return true; },
      copyInfo: function(from, to){ var es = day(from).entries || [];
        return { from: from, to: to, today: todayKey(), entries: es.map(function(e, i){ var n = e.n || {}; return { i: i, supp: !!e.suppOf, name: e.name, brand: e.brand || '', g: e.g, meal: e.meal || '', kcal: n.kcal || 0, quick: e.src === 'rapide' || e.src === 'estim' }; })
          .filter(function(x){ return !x.supp; }) }; // compléments cochés (whey) : pas copiés
      },
      // copie (nouveaux id, heure de maintenant, comme « Copier hier » du web) puis retire du frigo ce qui y est (entriesConsume)
      copyGo: function(from, to, idx){ var all = day(from).entries || [], es = all.filter(function(e, i){ return (idx || []).indexOf(i) >= 0 && !e.suppOf; }); if (!es.length) return { n: 0, fridge: 0 };
        var W = typeof fgSee === 'function' ? fgSee(to) : null, d = clone(day(to)); d.entries = d.entries || []; d.acts = d.acts || [];
        es.forEach(function(e){ d.entries.push(Object.assign(clone(e), { id: uid(), t: Date.now() })); }); saveDay(to, d);
        var out = typeof entriesConsume === 'function' ? entriesConsume(es) : 0; return Object.assign({ n: es.length, fridge: out }, W ? W() : {});
      },
      favs: function(){ return ((Store.get('favs', { items: [] }) || {}).items || []).map(function(f){ var es = f.entries || [];
        return { id: f.id, name: f.name, n: es.length, kcal: es.reduce(function(t, e){ return t + (scaleNutr(e.per100 || {}, e.g).kcal || 0); }, 0), names: es.map(function(e){ return e.name; }).slice(0, 4) }; }); },
      favAdd: function(k, id, meal){ var f = ((Store.get('favs', { items: [] }) || {}).items || []).find(function(x){ return x.id === id; }); if (!f) return null;
        var W = typeof fgSee === 'function' ? fgSee(k) : null, d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || [];
        f.entries.forEach(function(e){ d.entries.push(makeEntry(e, e.g, meal || '')); }); saveDay(k, d);
        var out = 0; f.entries.forEach(function(e){ if (typeof fridgeConsume === 'function' && fridgeConsume(e.name, e.g)) out++; }); return Object.assign({ n: f.entries.length, fridge: out }, W ? W() : {});
      },
      // réponse à « Déjà noté depuis le frigo ? » (frigo.js) : le même repas = compté une seule fois
      fgDup: function(i, same){ var q = (window.MUSCU_FGDUP || [])[i]; if (!q) return false; window.MUSCU_FGDUP[i] = null; fgDupAnswer(q, !!same); return true; },
      favDel: function(id){ var doc = clone(Store.get('favs', { items: [] })) || {}; doc.items = (doc.items || []).filter(function(x){ return x.id !== id; }); Store.set('favs', doc); return true; },
      // enregistrer en favori : toute la journée (meal null) ou un repas ; mêmes champs que favSave du web
      favSave: function(k, name, meal){ var es = (day(k).entries || []).filter(function(e){ return !e.suppOf && (meal == null || (e.meal || '') === meal); }); if (!es.length) return false;
        var doc = clone(Store.get('favs', { items: [] })) || {}; doc.items = doc.items || [];
        doc.items.unshift({ id: uid(), name: String(name || '').trim() || 'Favori', entries: es.map(function(e){ var o = { fid: e.fid, name: e.name, brand: e.brand, g: e.g, per100: e.per100, micro100: e.micro100, unit: e.unit }; if (e.src === 'huile' || e.gDec) o.gDec = 1; return Object.assign(o, typeof foodAl === 'function' ? foodAl(e) : {}); }) });
        Store.set('favs', doc); return true;
      },
      // ajout rapide : kcal, ou seulement les macros (kcal = P×4 + G×4 + L×9), comme qaSave du web
      quick: function(k, name, kcal, p, c, f, meal){ p = +p || 0; c = +c || 0; f = +f || 0; kcal = +kcal || 0; if (!kcal) kcal = p * 4 + c * 4 + f * 9; if (!(kcal > 0) || typeof quickEntry !== 'function') return null;
        var nm = String(name || '').trim() || 'Ajout rapide', d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || [];
        d.entries.push(quickEntry(nm, Math.round(kcal), p, c, f, meal || '')); saveDay(k, d); return { name: nm, kcal: Math.round(kcal) };
      },
      // poids du jour (pesée brute) et poids tendance lissé (weightTrendAt, nutri2.js) ; w vide = effacer la pesée du jour
      weight: function(k){ k = k || todayKey(); var W = typeof weightTrendAt === 'function' ? weightTrendAt(k) : { trend: null, raw: null, rawK: null }; return { k: k, today: todayKey(), w: day(k).weight || null, trend: W.trend, raw: W.raw, rawK: W.rawK, u: typeof uB === 'function' ? uB() : 'kg' }; },
      setWeight: function(k, w, exact){ w = +w || 0; if (w && (w < 30 || w > 300)) return false; if (k > todayKey()) return false; // exact : tapé en livres, kg gardé en précision pleine (pas de dérive 180 lb → 179,9)
        var d = clone(day(k)); d.entries = d.entries || []; d.acts = d.acts || []; d.weight = w > 0 ? (exact ? w : Math.round(w * 10) / 10) : null; saveDay(k, d); return true; },
      // livres : la proposition du voyage au début d'une séance (unites.js) ; rien avec une app web plus ancienne
      uTrip: function(){ return typeof uTripAsk === 'function' ? uTripAsk() : null; },
      uTripAnswer: function(yes, to, back){ return typeof uTripAnswer === 'function' ? uTripAnswer(!!yes, to, !!back) : false; },
      // ouvrir un onglet de l'app complète (fonctions pas encore refaites en natif)
      // haut des onglets (rangement lot A, 31/12) : cloche (nombre de choses à voir), et les pages ouvertes par la cloche, la roue,
      // la photo et « Progrès » ; le ‹ de ces pages ramène à l'onglet d'où l'on vient (S.tab de l'app web : workout ou today)
      // bell : choses dans la cloche (elle n'est là que s'il y en a) ; n : celles pas encore vues (le chiffre rouge) ; amis : partie Amis ouverte
      topInfo: function(){ var b = 0, n = 0, a = false; try { b = typeof homeBellItems === 'function' ? homeBellItems().length : 0; n = typeof homeBellNew === 'function' ? homeBellNew() : b; a = typeof amisOn === 'function' && !!amisOn(); } catch (e) {} return { bell: b, n: n, amis: a }; },
      go: function(w, sec){ S.sheet = null;
        if (w === 'profil' && typeof openProfil === 'function') { openProfil(); return true; }
        if (w === 'progres' && typeof openProgres === 'function') { openProgres(sec || undefined); return true; }
        if (w === 'reglages' && ACT.rglOpen) { ACT.rglOpen(); return true; }
        if (w === 'bell') { S.tab = 'home'; render(); if (ACT.homeBell) ACT.homeBell(); return true; }
        S.tab = w === 'progres' ? 'progress' : 'profile'; render(); return true; },
      tab: function(v, k, sub){ if (k) S.day = k; S.tab = v; S.sheet = null; if (sub && typeof czGoTab === 'function') { czGoTab(sub); return true; } render(); return true; },
      vmNow: function(){ var v = window.__mb.vm(); return { live: v.live ? { id: v.live.id } : null, programs: (v.programs || []).map(function(p){ return { name: p.name }; }) }; }, // une séance en cours ? (liens)
      // liens des widgets (24/12) : recettes qui finissent le frigo, feuille « Ajouter » sur la photo ou la description
      lien: function(v){ S.sheet = null;
        if (v === 'recettes') { S.tab = 'fridge'; S.kTab = 'recettes'; S.czUrgent = true; render(); return true; }
        if (typeof resetAdd !== 'function' || typeof addSheet !== 'function') return false;
        S.day = todayKey(); S.tab = 'today'; render(); resetAdd(''); S.add.tab = v === 'photo' ? 'photo' : 'ia'; openSheet(addSheet); return true; },
      // pastille « séance en cours » de l'app iPhone (06/12) : place en bas de la page pour ne pas cacher la fin
      pill: function(on){ document.documentElement.style.setProperty('--mb-pill', on ? '72px' : '0px'); return true; },
      // séance ouverte par-dessus une page : « Séance » allumé dans la barre (null : la barre telle que la page la dessine)
      mark: function(v){ mark = v || null; if (mark) markNav(); else { var n = document.getElementById('nav'); if (n && typeof navHTML === 'function') n.innerHTML = navHTML(); if (typeof raFit === 'function') raFit(); } return true; },
      today: function(){ return todayKey(); },
      // fiche exercice (feuille du bas de l'app iPhone). « at » = place dans la séance en cours (nombre)
      // ou identifiant de l'exercice (texte) quand la fiche est ouverte hors séance, depuis l'aperçu (29/11).
      exSheet: function(at){ var w = liveWorkout(), e = exAt(at); if (!e) return null; var x = getEx(e.id), root = varRoot(e.id), im = exImgOf(e.id);
        var mn = function(m){ return (MUSCLES[m] || [m])[0]; }, also = x.prim.filter(function(m){ return x.focus.indexOf(m) < 0; }).concat(x.sec);
        return { i: typeof at === 'number' ? at : -1, live: typeof at === 'number', id: e.id, name: x.name, desc: x.desc || '', sets: (e.sets || []).length, cible: x.focus.map(mn), aussi: also.map(mn),
          prim: x.prim, sec: x.sec, focus: x.focus, pat: patOf(e.id), view: bodyBestView(x.prim), primN: x.prim.map(mn), secN: x.sec.map(mn), eqx: eqOf(e.id),
          imgs: im ? [exImg(im, 0), exImg(im, 1)] : [], cues: (EX_CUES[e.id] || EX_CUES[root] || x.cues || []), variants: exVariants(e.id), eq: EQ_LABEL, rest: restDefault(e.id), rr: repRange(e.id),
          custom: /^c_/.test(e.id) && !!customEx()[e.id] && !customEx()[e.id].deleted, note: customEx()[e.id] ? (x.note || '') : '', likeName: x.like ? getEx(x.like).name : '', mt: mtOf(e.id),
          // maquette B (09/12) : textes de la fiche du catalogue, vignettes en adresse ; null sans fiche (exercice perso…)
          fiche: (function(){ var f = typeof exInstrInfo === 'function' ? exInstrInfo(e.id) : null; if (!f) return null;
            var m = function(r){ return { id: r.id, name: r.name, short: r.short || r.name, sub: r.sub || '', img: r.img ? exImg(r.img, 0) : null }; };
            return { desc: f.desc, tips: f.tips, errs: f.errs, syn: f.syn, vars: f.vars.map(m), alts: f.alts.map(m) }; })(),
          // « Articulations sollicitées » (09/12, cahier § 4.9) : zones chargées 1 à 3, douleur touchée et remplaçant conseillé plus doux
          art: (function(){ if (typeof artOf !== 'function' || typeof PAIN_ZONES === 'undefined') return null; var a = artOf(e.id), P = pains();
            var rows = PAIN_ZONES.filter(function(z){ return a[z.k] > 0; }).map(function(z){ return { zone: z.k, name: painCap(z.one), n: a[z.k] }; }); if (!rows.length) return null;
            var hz = riskZones(a, P)[0] || null, ids = typeof at === 'number' && w ? w.ex.map(function(q){ return q.id; }) : [], b = hz ? rankFor(e.id, ids).best : null;
            var le = hz ? painZone(hz).le : ''; rows.forEach(function(r){ r.hurt = r.zone === hz; });
            return { rows: rows, hurt: hz ? (le.indexOf('le ') === 0 ? 'au ' + le.slice(3) : 'à ' + le) : null, best: b ? { id: b.id, name: getEx(b.id).name } : null }; })() }; },
      setRest: function(at, sec){ var e = exAt(at); return e ? setRest(e.id, sec) : null; },
      setRange: function(at, lo, hi){ var e = exAt(at); return e ? setRange(e.id, lo, hi) : null; },
      // onglet « Historique » de la fiche : séances passées de cet exercice (séries de travail), plus récente d'abord ;
      // la séance en cours n'y est pas. Les calculs (record, courbe, ▲＝▼) sont faits dans src/data/history.ts.
      // types de mesure (livraison 3b) : avec les séries en durée / distance, le type et le poids du corps
      // bloc 3, livraison C : comme la fiche web (exHistInfo), l'échauffement compte quand « Échauffement dans les stats » est activé
      exHist: function(at){ var w = liveWorkout(), e = exAt(at); if (!e) return null;
        var hs = typeof exerciseHistory === 'function' && typeof statSets === 'function' ? exerciseHistory(e.id, w ? w._id : null, undefined, true) : histOf(workouts(), e.id, w ? w._id : null, null);
        // une ligne par passage de l'exercice (wid = la séance : regroupées par hcMerge, src/data/history.ts) ; wu = échauffement
        return { mt: mtOf(e.id), bw: bwNow(), rows: hs.map(function(h){ var r = { date: h.date, sets: h.sets.map(function(s){
          var o = { w: +s.w || 0, r: +s.r || 0 }; if (s.sec) o.sec = +s.sec; if (s.km) o.km = +s.km; if (s.wu) o.wu = true; if (s.k) o.k = s.k; if (s.rp) o.rp = s.rp; return o; }) }; if (h.wid) { r.wid = String(h.wid); var W = Store.get(h.wid); if (W && W.imp) r.imp = true; } return r; }) }; }, // imp : séance importée d'une autre appli (23/12, étiquette « importée ») // k, rp : record sans négatives ni total « 6+3+2 » (relecture du 20/12, comme dayOther)
      // aperçu d'une séance du programme (idée d'une autre appli, choix A de Vuthy le 29/11) : ses exercices, sans la commencer
      preview: function(name){ var P = program()[name]; if (!P) return null;
        return { name: name, ex: (P.ex || []).map(function(id){ var x = getEx(id);
          return { id: id, name: x.name, img: thumb(id), focus: (x.focus || []).map(function(m){ return (MUSCLES[m] || [m])[0]; }), rr: repRange(id), rest: restDefault(id) }; }) }; },
      // « Ajouter un exercice » : tout ce qu'on peut trouver (photo de départ en adresse) + l'usage ; ajout à la fin de la séance
      // popularité, catégorie, lieux et matériel précis (copie de exPickMeta, dev/src/program.js, 09/12) : ajoutés ici même si l'app web publiée ne les a pas encore
      exPick: function(){ var F = typeof exFicheOf === 'function' ? exFicheOf : function(){ return null; }, C = typeof EX_CAT !== 'undefined' ? EX_CAT : {};
        var nn = function(v){ return v === undefined ? null : v; };
        return { items: exPickItems().map(function(x){ var e = EX[x.id] || {}, f = F(x.id) || {}, c = C[x.id] || [], t = x.name + ' ' + (x.en || []).join(' ');
          return Object.assign({}, x, { img: x.img ? exImg(x.img, 0) : null,
            pop: x.pop != null ? x.pop : e.pop != null ? e.pop : nn(f.pop), popNiv: x.popNiv != null ? x.popNiv : e.popNiv != null ? e.popNiv : nn(f.popNiv), rub: x.rub || e.rub || f.rub || e.cat2 || c[3] || null, lieux: x.lieux || e.lieux || c[2] || null,
            eqx: (x.eq === 'halteres' && /kettlebell/i.test(x.name)) || (x.eq === 'autre' && /kettlebell/i.test(t)) ? 'kettlebell'
              : x.eq === 'autre' && /[ée]lastique|\\bbands?\\b/i.test(t) ? 'elastique' : null }); }), stats: exUseStats() }; },
      addEx: function(id){ return addExToLive(id); },
      // exercice perso : enregistrer (créer / modifier), supprimer (caché, l'historique reste), champs pour « Modifier »
      saveEx: function(d){ return saveCustomEx(d); },
      delEx: function(id){ return deleteCustomEx(id); },
      exForm: function(id){ return customExForm(id); },
      // « Ma salle », § 18 (11/12) : le matériel ajouté par la personne, pour « Nouvel exercice » (« Matériel · mes ajouts », avant la liste).
      // mats : ses ajouts et ceux déjà reliés à cet exercice ; matCherche : ce que l'app connaît déjà sous ce nom ; matAjout : créer
      // (coché dans le lieu du jour, décoché ailleurs) ; matLier : relier l'exercice enregistré. App web publiée plus ancienne : rien (null).
      mats: function(exId){ if (typeof sallePerso !== 'function') return null;
        return { items: sallePerso().map(function(l){ return { id: l.id, nom: l.nom }; }), sel: exId ? (salleLiens()[exId] || []) : [] }; },
      matCherche: function(q){ if (typeof salleChercheMateriel !== 'function') return null; var r = salleChercheMateriel(q);
        return { connus: r.connus.map(function(c){ return { id: c.id, nom: c.nom, n: c.n }; }), deja: r.liste.filter(function(l){ return salleNomCle(l.nom) === salleNomCle(q); }).map(function(l){ return { id: l.id, nom: l.nom, perso: !!l.perso }; }) }; },
      matAjout: function(d){ if (typeof salleMatSave !== 'function') return { error: "Mets l'app à jour pour ajouter un matériel." };
        var r = salleMatSave(d && d.k ? { k: d.k } : { nom: d && d.nom, onglet: d && d.onglet, ex: [] }, lieuDuJour()); if (r.error) return r;
        var l = salleLigne(r.id); return { id: r.id, nom: l.nom, n: salleExNoms(l.ex).length, lieu: lieuNom(lieuDuJour(), 2) }; },
      matLier: function(exId, mats){ return typeof salleLier === 'function' ? salleLier(exId, mats || []) : false; },
      takeVar: function(i, key, keep){ return takeVar(i, key, !!keep); }
    }
  };
  // warn (lot L3) : « contient : lait » (allergie) ou « tu ne manges pas : porc » d'après le profil nutrition ; null sinon
  // etat / source (lot L2) : pastille CRU / CUIT et « Source : Anses, Table Ciqual 2025 » ; absents avec une app web plus ancienne
  // oil (19/12) : ligne « Huile » de la fiche d'ajout (huile.js) ; null quand elle n'est pas proposée ou avec une app web plus ancienne
  function food(f){ var o = JSON.parse(JSON.stringify(f)); o.portions = portionsFor(f); o.warn = typeof pnWarn === 'function' ? pnWarn(f) : null;
    o.oil = typeof oilInfo === 'function' ? oilInfo(f) : null;
    if (typeof alInfo === 'function') { var a = alInfo(f); o.etat = a.etat; o.source = a.source; } return o; }
  // « Ma salle » : pendant la question du lieu (une feuille de l'app web, ouverte aussi par le générateur de programme), la pastille
  // « séance en cours » de l'iPhone se cache : elle couvrait le bouton « Continuer »
  // pq : la question du lieu est ouverte ; pm : la feuille « Ajouter un matériel » (§ 18) l'est — la pastille couvrait son champ « Nom »
  var back = null; // 'gen' ou 'salle' : ouvert depuis l'onglet Séance natif
  // md : une séance terminée est ouverte avec « Modifier » (23/12) : la pastille couvrait son pavé de chiffres
  var pq = false, pm = false, md = false, pillOff = function(){ send({ type: 'pill', off: pq || pm || md }); };
  if (typeof msaOuvert === 'function' && typeof renderSheet === 'function') { var rs0 = renderSheet;
    renderSheet = function(){ var x = rs0.apply(this, arguments), on = !!msaOuvert(); if (on !== pm) { pm = on; pillOff(); } return x; }; }
  if (typeof salleQuestionOuvrir === 'function') { var sq0 = salleQuestionOuvrir;
    salleQuestionOuvrir = function(suite){ pq = true; pillOff(); return sq0(function(r){ pq = false; pillOff();
      // « Il manque quelque chose ? Chercher › » : la recherche d'exercices de la séance de l'iPhone (sans séance en cours : l'onglet Séance)
      if (r === 'chercher') { send({ type: 'open', screen: typeof liveWorkout === 'function' && liveWorkout() ? 'ajout-exercice' : 'seance' }); return true; }
      return suite ? suite(r) : undefined; }); }; }
  Store.on(function(){ send({ type: 'changed', live: lite() }); });
  // hauteur de la barre d'onglets du web (les écrans natifs s'affichent au-dessus, la barre reste visible). La barre est fixée en bas :
  // sa propre hauteur (06/12 ; avant : hauteur de la fenêtre − haut de la barre, faux au démarrage → −66, pastille et repos hors de l'écran)
  var navH = function(){ var n = document.getElementById('nav'); return n ? Math.round(n.getBoundingClientRect().height) : 90; };
  var cur = function(){ return typeof S !== 'undefined' ? S.tab : 'home'; };
  // dans l'app iPhone : bouton Scanner aplati dans la barre (sinon l'écran natif couperait le rond qui dépasse)
  var st = document.createElement('style');
  st.textContent = '#app::after{content:"";display:block;height:var(--mb-pill,0px)}html.mb-natif #app{overflow-x:clip}nav.tabs button.scanbtn{margin-top:0!important}nav.tabs button.scanbtn span{width:30px!important;height:30px!important;border:0!important;box-shadow:none!important;border-radius:9px!important}nav.tabs button.scanbtn svg{width:19px!important;height:19px!important}';
  document.head.appendChild(st);
  // retour à l'onglet Séance après le générateur ou Ma salle (seanceWeb) : feuille vraiment fermée (pas l'instant entre deux étapes),
  // avec le message de l'app web (« Programme créé… »), caché sinon par l'écran natif
  var goSeance = function(){ back = null; var m = document.querySelector('.toast'), x = m ? m.textContent : ''; S.tab = 'workout'; lastTab = 'workout'; render(); sendTab('nav'); if (x) send({ type: 'toast', text: x }); };
  if (typeof renderSheet === 'function') { var rs1 = renderSheet;
    renderSheet = function(){ var x = rs1.apply(this, arguments); if (back === 'gen' && !S.sheet) setTimeout(function(){ if (back === 'gen' && !S.sheet) { if (cur() === 'workout') goSeance(); else back = null; } }, 60); return x; }; }
  // changement d'onglet → l'app iPhone : un écran natif (Séance, Nutrition) tout de suite, il recouvre la page ; une page web seulement
  // une fois dessinée (06/12 : sinon l'ancienne page, la séance web, se voyait un instant en revenant sur l'Accueil)
  // écran natif affiché (Séance, Nutrition) : la page web restée dessous ne doit pas déborder sur le côté. L'en-tête de la séance web
  // dépasse de 4 points ; sur Android la page grandissait alors de 9 points et la barre d'onglets descendait d'autant : une bande de
  // la page web se voyait entre l'écran natif et la barre (28/12).
  var natif = function(){ var v = cur(); document.documentElement.classList.toggle('mb-natif', v === 'workout' || v === 'today'); };
  // ‹ d'une page ouverte depuis un onglet (profil, Mes progrès, Réglages ; rangement lot A) : « back », la séance réduite le reste (shell.ts)
  var BACKP = ['profile', 'progress', 'reglages', 'sons', 'notifs', 'rappel', 'unites'], sentV = cur(), backV = null;
  var sendTab = function(via){ natif(); var v = cur();
    if (via === 'act' && (v === backV || (v !== sentV && BACKP.indexOf(sentV) >= 0 && BACKP.indexOf(v) < 0))) { via = 'back'; backV = v; } else if (v !== backV) backV = null;
    sentV = v; var m = { type: 'tab', v: v, nav: navH(), via: via, live: lite() };
    if (v === 'workout' || v === 'today') send(m); else requestAnimationFrame(function(){ setTimeout(function(){ send(m); if (md) pillOff(); /* après « tab », qui remet la pastille */ }, 90); }); };
  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest;
    var sc = t && e.target.closest('[data-act=scanHub]');
    if (sc) { e.preventDefault(); e.stopPropagation(); send({ type: 'open', screen: 'scanner' }); return; }
    var pn = t && e.target.closest('[data-act=tab][data-v=profilnut]'); // Profil › « Mon profil nutrition » : écran natif (lot L3)
    if (pn) { e.preventDefault(); e.stopPropagation(); send({ type: 'open', screen: 'profil-nutrition' }); return; }
    var ad = t && e.target.closest('[data-act=openAdd][data-home]'); // « ＋ Noter » de l'Accueil (bloc 2) : écran natif « Ajouter »
    if (ad) { e.preventDefault(); e.stopPropagation(); send({ type: 'open', screen: 'ajout', meal: ad.dataset.v || '' }); return; }
    // « Reprendre » de la séance en cours (carte de l'Accueil…) : la séance de l'app iPhone s'ouvre par-dessus la page, comme la
    // pastille (06/12 ; la page web mettait plusieurs secondes à dessiner sa page Séance, et la réduire renvoyait ailleurs)
    var rs = t && e.target.closest('[data-act=tab][data-v=workout]');
    if (rs && !rs.closest('#nav') && !rs.getAttribute('data-start') && typeof liveWorkout === 'function' && liveWorkout()) { e.preventDefault(); e.stopPropagation(); send({ type: 'open', screen: 'seance' }); return; }
    var b = t && e.target.closest('[data-act=tab]');
    if (b && back === 'salle') { if (!b.closest('#nav') && b.getAttribute('data-v') === 'profile') { e.preventDefault(); e.stopPropagation(); goSeance(); return; } back = null; } // ‹ de Ma salle
    // le web change d'onglet, le natif suit ; « via » : barre d'onglets ou bouton d'une page (« La faire maintenant »…) : séance réduite (shell.ts)
    var via = b && e.target.closest('#nav') ? 'nav' : 'act';
    if (b) setTimeout(function(){ sendTab(via); }, 0);
  }, true);
  addEventListener('resize', function(){ send({ type: 'tab', v: cur(), nav: navH(), via: 'resize' }); });
  // la barre change de hauteur après le chargement (marge du bas de l'iPhone ajoutée ensuite : 67 puis 101) : la suivre, sinon la
  // pastille et la barre de repos chevauchaient les onglets (06/12)
  var nv = document.getElementById('nav');
  if (nv && typeof ResizeObserver === 'function') new ResizeObserver(function(){ send({ type: 'tab', v: cur(), nav: navH(), via: 'resize' }); }).observe(nv);
  // glisser entre onglets ou action qui change d'onglet (bloc 2) : le natif suit aussi (sinon l'écran natif restait caché)
  var lastTab = cur(), r0 = window.render;
  if (typeof r0 === 'function') window.render = function(){ var x = r0.apply(this, arguments), v = cur(); if (v !== lastTab) { lastTab = v; sendTab('act'); } markNav();
    if ((v === 'modif') !== md) { md = v === 'modif'; if (!md) pillOff(); }
    if (back === 'salle' && v !== 'masalle') back = null;
    if (back === 'salle') { var bk = document.querySelector('.amback'); if (bk && !/^msEns/.test(bk.getAttribute('data-act') || '')) bk.setAttribute('aria-label', 'Retour à la séance'); } return x; };
  natif(); send({ type: 'tab', v: cur(), nav: navH(), via: 'init', live: lite() });
  send({ type: 'ready' });
  } catch (err) { send({ type: 'ready', error: 'pont : ' + String(err) }); }
  return true;
})(); true;`;

function pull() {
  if (!web || !ready) return;
  const id = ++reqN;
  web.injectJavaScript(`window.__mb && window.__mb.send(${id}); true;`);
}

// Messages venant de la page web
const pending = new Map<number, { ok: (v: unknown) => void; ko: (e: Error) => void; to: ReturnType<typeof setTimeout> }>();
// Appeler une fonction de l'app web et attendre sa réponse
export function call<T>(name: string, ...args: unknown[]): Promise<T> {
  return new Promise((ok, ko) => {
    if (!web || !ready) { ko(new Error('L’app n’est pas encore prête')); return; }
    const id = ++reqN;
    const to = setTimeout(() => { pending.delete(id); ko(new Error('Pas de réponse (réseau ?)')); }, 20000);
    pending.set(id, { ok: v => ok(v as T), ko, to });
    web.injectJavaScript(`window.__mb && window.__mb.call(${id}, ${JSON.stringify(name)}, ${JSON.stringify(args)}); true;`);
  });
}
// Onglet natif affiché par-dessus l'app web (la barre d'onglets du web reste visible en dessous) et séance réduite en pastille :
// règles dans shell.ts (testées)
export type { NativeTab } from './shell';
let shell: Shell = SHELL0;
const sListeners = new Set<() => void>();
const sSub = (f: () => void) => { sListeners.add(f); return () => { sListeners.delete(f); }; };
const sGet = () => shell;
const setShell = (o: Partial<Shell>) => { shell = { ...shell, ...o }; sListeners.forEach(f => f()); };
export function useShell() { return useSyncExternalStore(sSub, sGet, sGet); }
// « Version complète » : montrer l'onglet web tel quel (jusqu'au prochain toucher dans la barre)
export function showWebTab(v: string, k?: string | null, sub?: string) { setShell({ tab: null }); call('tab', v, k, sub).catch(() => {}); } // sub : partie à ouvrir (« besoins » dans le Journal, 25/12)
// la page web telle qu'elle est (une feuille de l'app web va s'ouvrir dessus : la question du lieu de « Ma salle »)
// haut des onglets natifs (rangement lot A) : cloche, roue, photo, « Progrès » → la page web ; son ‹ rouvre l'onglet natif
export type TopInfo = { bell: number; n?: number; amis?: boolean };
export function topInfo() { return call<TopInfo>('topInfo'); }
export function goWeb(w: 'profil' | 'progres' | 'reglages' | 'bell', sec?: string) { call('go', w, sec ?? null).catch(() => {}); }
export function showWeb() { setPillOff(true); setShell({ tab: null }); }
// générateur de programme ou Ma salle, ouverts depuis l'onglet Séance : l'écran web ; le fermer ramène à l'onglet Séance
export function openSeanceWeb(v: 'gen' | 'salle') { if (v === 'gen') showWeb(); call<boolean>('seanceWeb', v).then(ok => { if (!ok && v === 'gen') setShell({ tab: 'seance' }); }, () => setShell({ tab: 'seance' })); }
// séance en cours : la rouvrir (pastille, « Reprendre ») ou la réduire en pastille (⌄, glissé vers le bas) sans changer d'onglet tout seul
export function openLive() { setShell(openSeance(shell)); }
export function reduceLive() { const r = reduceSeance(shell); setShell(r.sh); if (r.go) call('tab', r.go).catch(() => {}); }
// séance ouverte par-dessus une autre page : « Séance » allumé dans la barre du web
export function useNavMark() { return navMark(useShell()); }
// « Commencer » : la nouvelle séance s'affiche en grand (même si la précédente avait été réduite)
export function showLive() { setShell({ open: true, rise: false }); }
// « C'est bon » de « Moins de temps » (lot 4) : la séance part avec ce qui est gardé, le reste est reporté ; L null = tout
export function startSeancePd(name: string, L: { id: string; n: number }[] | null) { showLive(); const lieu = StartLieu.take(vm?.today); call('pd', 'start', name, L).then(ok => { if (ok && lieu) return call('lieuSet', lieu); }).catch(() => {}); tripAsk(); }
// « Commencer » une séance, avec le lieu choisi juste avant s'il y en a un
export function startSeance(name: string) { showLive(); const lieu = StartLieu.take(vm?.today); act('start', lieu ? { name, lieu } : { name }); tripAsk(); }
// livres (décision Séance 10 du 18/12) : en voyage, une seule proposition au début d'une séance (« Passer en lb ? », puis au retour
// « Revenir en kg ? ») ; la règle et l'état sont dans l'app web (unites.js : uTripAsk, uTripAnswer), d'après le fuseau horaire
type TripAsk = { to: 'kg' | 'lb'; from: 'kg' | 'lb'; back: boolean; title: string; msg: string };
function tripAsk() {
  setTimeout(() => { call<TripAsk | null>('uTrip').then(a => { if (!a || !a.to) return;
    Alert.alert(a.title, a.msg, [{ text: 'Non merci', style: 'cancel' }, { text: `Oui, en ${a.to}`, onPress: () => { call('uTripAnswer', true, a.to, a.back).catch(() => {}); } }]);
  }).catch(() => {}); }, 700);
}

// séance en cours en très court (nom, durée, pause) : la pastille au-dessus des onglets la suit sur tous les onglets,
// sans demander toute la séance au moteur web à chaque changement (06/12)
export type LiveLite = { id: string; name: string; durBase: number; paused: number | null } | null;
let liveLite: LiveLite = null;
const lListeners = new Set<() => void>();
const lSub = (f: () => void) => { lListeners.add(f); return () => { lListeners.delete(f); }; };
const lGet = () => liveLite;
const setLite = (x: LiveLite) => { if (JSON.stringify(x) === JSON.stringify(liveLite)) return; liveLite = x; lListeners.forEach(f => f());
  // séance terminée ou abandonnée alors qu'elle était ouverte par-dessus une autre page : on revient sur cette page
  if (!x && shell.tab === 'seance' && shell.web !== 'workout') setShell(reduceSeance(shell).sh); };
// pastille cachée le temps d'une feuille de l'app web ouverte par l'iPhone (la question du lieu de « Ma salle » : la pastille couvrait « Continuer »)
let pillOff = false;
const lGetShown = () => (pillOff ? null : lGet());
const setPillOff = (v: boolean) => { if (pillOff === v) return; pillOff = v; lListeners.forEach(f => f()); };
export function useLiveLite() { return useSyncExternalStore(lSub, lGetShown, lGetShown); }

// « version » des données : augmente à chaque changement dans l'app web → les écrans natifs se rechargent
let version = 0;
const vListeners = new Set<() => void>();
const vSub = (f: () => void) => { vListeners.add(f); return () => { vListeners.delete(f); }; };
const vGet = () => version;
const bump = () => { version++; vListeners.forEach(f => f()); };
export const suivreDonnees = (f: () => void) => vSub(f); // widgets-run : prévenu à chaque changement, hors des écrans
export function useWebVersion() { return useSyncExternalStore(vSub, vGet, vGet); }

// Carte de l'écran verrouillé (carte-run.ts) : elle suit la séance même quand aucun écran natif n'est ouvert. pret : la page vient
// d'être chargée ; vm : la séance en cours, null = aucune. La séance entière n'est demandée au moteur que s'il y en a une en cours.
type Suivi = { pret: () => void; vm: (vm: SeanceVM | null) => void };
let suivi: Suivi | null = null;
export function suivreSeance(s: Suivi) { suivi = s; if (ready) { s.pret(); pull(); } }

export function onWebMessage(m: { type: string; vm?: SeanceVM; error?: string; screen?: string; id?: number; value?: unknown; live?: LiveLite }) {
  if ('live' in m && (m.type === 'changed' || m.type === 'tab')) setLite(m.live ?? null);
  if (m.type === 'vm' && m.vm) { const L = m.vm.live; setLite(L ? { id: L.id, name: L.name, durBase: L.durBase ?? L.start, paused: L.paused ?? null } : null); }
  if (m.type === 'tab' && (m as { via?: Via }).via !== 'resize') setPillOff(false); // on a changé de page : la pastille revient
  const lg = (m as { lang?: unknown }).lang; if (m.type === 'lang' && typeof lg === 'string') { setLang(lg); return; } // langue choisie dans l'app web (18/12)
  if (m.type === 'pill') { setPillOff(!!(m as { off?: boolean }).off); return; }
  if (m.type === 'res' && m.id != null) { const p = pending.get(m.id); if (p) { clearTimeout(p.to); pending.delete(m.id); if (m.error) p.ko(new Error(m.error)); else p.ok(m.value); } return; }
  if (__DEV__ && m.type !== 'vm' && m.type !== 'changed') console.log('[pont]', m.type, m.error || m.screen || '');
  if (m.type === 'ready') { ready = true; snap = { vm, ready }; emit(); pull(); bump(); suivi?.pret(); }
  else if (m.type === 'changed') { if (listeners.size || (suivi && m.live)) pull(); else if (suivi && 'live' in m) suivi.vm(null); bump(); }
  else if (m.type === 'vm' && m.vm) { vm = m.vm; setUnits(vm.uW, vm.uB); snap = { vm, ready }; emit(); suivi?.vm(vm.live ? vm : null); } // livres : l'unité suit le profil sur tous les écrans (fiche, records, fin)
  else if (m.type === 'vm' && m.error && __DEV__) console.log('[pont] vm', m.error); // résumé impossible à calculer : le dire (sinon l'écran reste figé)
  else if (m.type === 'tab') {
    const v = String((m as { v?: string }).v || ''), nav = Number((m as { nav?: number }).nav), via = (m as { via?: Via }).via || 'act';
    setShell(onTab(shell, v, via, nav)); // toucher un onglet : natif s'il existe, sinon la page web ; la séance se réduit ou s'ouvre
  }
  else if (m.type === 'sndTest') Feel.test(String((m as { v?: string }).v || ''), (m as { cfg?: unknown }).cfg); // « ▶ » de Sons et vibrations
  else if (m.type === 'notifAsk') Notifs.ask().then(v => call('notifPerm', v)).catch(() => {}); // on règle ses notifications : le bon moment pour demander
  else if (m.type === 'openSettings') Notifs.openSettings();
  else if (m.type === 'toast') { const x = String((m as { text?: string }).text || ''); if (x) Ended.show(x); } // message de l'app web caché par l'écran natif
  else if (m.type === 'open' && m.screen === 'seance') openLive();
  // « Ma salle » : la question du lieu est finie, on rouvre la séance et la fenêtre Remplacer d'où l'on venait
  // (« Il manque quelque chose ? Chercher › » de l'étape « Ton matériel » : la recherche d'exercices de la séance à la place)
  else if (m.type === 'open' && (m.screen === 'remplacer' || m.screen === 'ajout-exercice')) {
    const i = Number((m as { i?: number }).i), find = m.screen === 'ajout-exercice'; setPillOff(false); openLive();
    setTimeout(() => { if (find) router.push('/ajout-exercice'); else if (i >= 0) router.push({ pathname: '/remplacer', params: { i: String(i) } }); }, 250);
  }
  else if (m.type === 'open' && m.screen === 'scanner') call<string>('today').then(k => router.push({ pathname: '/scanner', params: { k } })).catch(() => {});
  else if (m.type === 'open' && m.screen === 'profil-nutrition') router.push('/profil-nutrition');
  else if (m.type === 'open' && m.screen === 'ajout') { const meal = String((m as { meal?: string }).meal || ''); call<string>('today').then(k => router.push({ pathname: '/ajout', params: { k, meal } })).catch(() => {}); }
}

export function act(k: 'start' | 'log' | 'del' | 'ins' | 'pend' | 'edit' | 'note' | 'warm' | 'done' | 'reopen' | 'finish' | 'cancel' | 'bar', a: Record<string, unknown> = {}) {
  web?.injectJavaScript(`try { window.__mb && window.__mb.act(${JSON.stringify(k)}, ${JSON.stringify(a)}); } catch (e) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'act-error', error: ${JSON.stringify(k)} + ' : ' + String(e) })); } true;`);
}

// Abonnement « magasin externe » standard de React : un nouvel objet « snap » à chaque changement,
// sinon le React Compiler (activé dans ce projet) garderait d'anciennes valeurs en mémoire.
let snap: { vm: SeanceVM | null; ready: boolean } = { vm: null, ready: false };
function subscribe(f: () => void) { listeners.add(f); pull(); return () => { listeners.delete(f); }; }
const getSnap = () => snap;
export function useSeance() {
  return useSyncExternalStore(subscribe, getSnap, getSnap);
}
