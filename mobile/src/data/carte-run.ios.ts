// Branche la carte de l'écran verrouillé sur l'app (24/12) : la file des appuis du téléphone, la copie de la séance, le repos, le chrono,
// le moteur (page web) et l'activité en direct. Toutes les règles sont dans carte.ts et carte-gestes.ts (testées) ; ici, l'ordre :
//   appui → rejoué sur la copie → ENREGISTRÉ → effacé de la file du téléphone → carte redessinée → envoyé au moteur (numéroté).
// Une étape coupée par iOS reprend à la suivante ; aucune ne compte une série deux fois.
// Sans le module natif (Expo Go, ancienne version installée), demarrerCarte ne fait rien et l'app marche comme avant.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { AppState } from 'react-native';

import { GestesNatif } from '../../modules/gestes-seance';
import { call, type SeanceVM, suivreSeance } from './bridge';
import { carte, type CarteChrono, carteOf, courant, type Etat, LIEN_SEANCE } from './carte';
import { accuser, aEnvoyer, depuisApp, type Fichier, FICHIER0, lireFichier, recevoir, type Reponse } from './carte-gestes';
import { Chrono } from './chrono';
import { THUMBS } from './exthumbs';
import { carteDans, nomPropre } from './hors-app';
import { suivreLangue, trHors } from './i18n';
import { Rest, restPret } from './rest';
import { nextLabel } from './rest-logic';
import { restSpeech } from './sons';
import { thumbId } from './thumb-id';

const CLE = 'muscu_carte', CLE_IMG = 'muscu_carte_img';
type Dessin = typeof import('../widgets/carte-activite').CarteActivite;

let F: Fichier = FICHIER0, imgs: Record<string, string> = {}, dossier = '', act: Dessin | null = null;
let vm: SeanceVM | null | undefined; // undefined : le moteur n'a encore rien dit depuis l'ouverture de l'app
let nVm = 0, perime = -1, pret = false, montre = '';
const dire = (quoi: string, e: unknown) => { if (__DEV__) console.log('[carte]', quoi, String(e)); };

// une seule chose à la fois, dans l'ordre ; une étape ratée n'arrête pas les suivantes
let chaine: Promise<void> = Promise.resolve();
const enFile = (f: () => Promise<void> | void) => { chaine = chaine.then(f).catch(e => dire('étape', e)); return chaine; };
const garder = () => AsyncStorage.setItem(CLE, JSON.stringify(F));

// ---------- la carte ----------
async function dessiner() {
  if (!act) return; const now = Date.now(), c0 = carte(F.etat, { now, imgs, nom: nomPropre }), c = c0 && carteDans(c0, trHors()), id = F.etat.live?.id, L = act.getInstances();
  if (!c || !id) { montre = ''; for (const x of L) await x.end('immediate');
    if (L.length && F.lance) { F = { ...F, lance: null }; await garder(); } return; } // enlevée par nous (« Terminer ») : « Annuler » dans le bilan la fait revenir
  const txt = JSON.stringify(c), fin = c.fin ? new Date(c.fin) : undefined; if (txt === montre && L.length) return;
  if (L.length) { await L[0].update(c, fin); for (const x of L.slice(1)) await x.end('immediate'); montre = txt; return; }
  // pas de carte : iOS ne la laisse naître que si l'app est à l'écran. Enlevée à la main pendant cette séance : elle ne revient pas
  if (AppState.currentState !== 'active' || F.lance === id) return;
  try { act.start(c, LIEN_SEANCE, fin); montre = txt; F = { ...F, lance: id }; await garder(); } catch (e) { dire('activités coupées dans les Réglages ?', e); }
}

// ---------- les appuis ----------
const pareil = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function effets(avant: Etat, apres: Etat) {
  if (!pareil(avant.rest, apres.rest)) {
    const c = apres.live && courant(apres.live), e = c && apres.live!.ex[c.i];
    if (!apres.rest) Rest.stop();
    else { const n = e ? e.sets.filter(s => !s.wu).length + 1 : 1; Rest.poser(apres.rest, e?.id ?? '', e ? nextLabel(e.name, n) : '', e ? restSpeech(e.name, n, c!.row.vals.w ?? null, c!.row.vals.r ?? null) : ''); }
  }
  if (avant.chrono && !apres.chrono) Chrono.clear();
}
async function lireAppuis() {
  const L = GestesNatif!.lire(); if (!L.length) return;
  const avant = F.etat; F = recevoir(F, L);
  try { await garder(); GestesNatif!.effacer(L.map(x => x.id)); } catch (e) { dire('mémoire pleine', e); } // jamais effacé avant d'être enregistré ; la carte et le repos avancent quand même
  effets(avant, F.etat); await dessiner(); envoyer(false);
}

// ---------- le moteur ----------
let envoi = false, encore = false, relancer = false;
async function envoyer(relance: boolean) {
  relancer = relancer || relance; if (envoi) { encore = true; return; } if (!pret) return;
  envoi = true; const rl = relancer; relancer = false; const perdus = new Set<string>();
  try {
    const O = aEnvoyer(F, rl);
    if (O.length) {
      const rep = await call<Reponse[]>('carteGestes', O);
      if (Array.isArray(rep)) rep.forEach(r => { if (r.r === 'absent') perdus.add(r.g); }); // « absent » : séance supprimée, inutile de garder l'app éveillée
      if (Array.isArray(rep)) await enFile(async () => { if (rep.some(r => r.r === 'ok')) perime = nVm; F = accuser(F, rep, Date.now()); await garder(); }); // ce que le moteur a dit avant cette réponse ne contient pas encore la série
    }
    const calme = () => !envoi && F.ordres.every(o => perdus.has(o.g)); if (F.ordres.every(o => perdus.has(o.g))) setTimeout(() => { if (calme()) GestesNatif!.fini(); }, 1500); // le temps de programmer la notification du repos
  } catch (e) { dire('moteur', e); relancer = relancer || rl; } // pas de réponse : la file reste, elle repart au prochain passage
  finally { envoi = false; if (encore) { encore = false; envoyer(false); } }
}

// ---------- ce qui change dans l'app ----------
function chronoOf(): CarteChrono | null { const r = Chrono.snap().run; return r?.at ? { t0: r.t0, goal: r.goal, i: r.at.i, exId: r.at.exId, idx: r.at.idx } : null; }
async function suivre() {
  if (vm === undefined) return; // app rouverte par un appui : la copie enregistrée fait foi jusqu'à ce que le moteur parle
  const vu = nVm > perime, L = vm?.live && !vm.live.past ? (vu ? carteOf(vm.live, { inc: vm.inc, plateMin: vm.plateMin, u: vm.uW, auto: vm.restAuto, wu: vm.restWu }) : F.etat.live) : null;
  const av = JSON.stringify(F); F = depuisApp(F, { live: L, rest: Rest.now(), chrono: chronoOf() });
  if (JSON.stringify(F) !== av) await garder().catch(e => dire('mémoire pleine', e)); // la carte suit l'app quand même
  if (vm?.live) await vignettes(vm.live.ex);
  await dessiner();
}

// Photos des exercices : la carte est dessinée hors de l'app, elle ne lit que le dossier partagé. Un petit fichier de l'app y est copié
// une fois (≈ 10 Ko) ; sans photo dans l'app, la carte montre un haltère.
async function vignettes(ex: { id: string; img?: string | null }[]) {
  if (!dossier) return; let neuf = false;
  for (const e of ex) {
    const id = thumbId(e.img), m = id ? THUMBS[id] : undefined; if (!id || m == null || imgs[e.id]) continue;
    try { const a = await Asset.fromModule(m).downloadAsync(), f = new File(dossier, `ex-${id.replace(/[^\w-]/g, '_')}.jpg`); if (!a.localUri) continue; if (!f.exists) await new File(a.localUri).copy(f); imgs = { ...imgs, [e.id]: f.uri }; neuf = true; } catch (x) { dire('photo', x); }
  }
  if (neuf) await AsyncStorage.setItem(CLE_IMG, JSON.stringify(imgs));
}

let lance = false;
export function demarrerCarte(): void {
  if (lance || !GestesNatif || !requireOptionalNativeModule('ExpoWidgets')) return; lance = true;
  // chargés seulement ici : ces modules s'arrêtent net dans une app qui ne les contient pas
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    act = (require('../widgets/carte-activite') as typeof import('../widgets/carte-activite')).CarteActivite; dossier = (require('expo-widgets') as typeof import('expo-widgets')).widgetsDirectory || '';
  } catch (e) { dire('pas de carte', e); return; }
  enFile(async () => {
    const [f, i] = await Promise.all([AsyncStorage.getItem(CLE), AsyncStorage.getItem(CLE_IMG), restPret]); F = lireFichier(f);
    try { imgs = JSON.parse(i || '{}') || {}; } catch { imgs = {}; }
  });
  enFile(lireAppuis);
  GestesNatif.addListener('appui', () => { enFile(lireAppuis); });
  Rest.subscribe(() => { enFile(suivre); }); Chrono.subscribe(() => { enFile(suivre); }); suivreLangue(() => { enFile(dessiner); });
  suivreSeance({
    pret: () => { pret = true; enFile(() => { envoyer(true); }); },
    vm: x => { vm = x; nVm++; enFile(async () => { await suivre(); if (F.ordres.length) envoyer(false); }); },
  });
  AppState.addEventListener('change', s => { if (s === 'active') enFile(async () => { await lireAppuis(); await suivre(); envoyer(false); }); });
}
