// Remplit les widgets avec les données de l'app (24/12). L'app web est lue, jamais modifiée. Règles : widgets-donnees.ts (testées).
// Quand : à l'ouverture, après un changement (au calme, 4 s) et quand on quitte l'app. Rien de neuf : rien n'est envoyé (iOS limite les
// mises à jour). Les verres d'eau touchés sur le widget sont d'abord ENREGISTRÉS, puis retirés du widget ; chacun a un numéro.
// Sans le module natif (Expo Go, ancienne version installée), demarrerWidgets ne fait rien.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { AppState } from 'react-native';

import { call, suivreDonnees } from './bridge';
import { nomPropre, widgetDans } from './hors-app';
import { motsLangue, suivreLangue, trHors } from './i18n';
import { boire, type Brut, type Eau, EAU0, garderChoix, lireEau, moments, type Props, type W } from './widgets-donnees';

const CLE_EAU = 'muscu_eau', CLE = 'muscu_widgets', TOUS: W[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
type Ws = typeof import('../widgets/tous').WIDGETS;
let ws: Ws | null = null, eau: Eau = EAU0, B: Brut | null = null, minuteur: ReturnType<typeof setTimeout> | null = null;
const dernier: Partial<Record<W, string>> = {};
const dire = (quoi: string, e: unknown) => { if (__DEV__) console.log('[widgets]', quoi, String(e)); };
let chaine: Promise<void> = Promise.resolve();
const enFile = (f: () => Promise<void>) => { chaine = chaine.then(f).catch(e => dire('étape', e)); return chaine; };

async function poser(w: W) {
  const W_ = ws![w], avant = (await W_.getTimeline().catch(() => [])) as { date: Date; props: Props }[], now = Date.now();
  if (w === 'E') { const n = boire(eau, avant, now); if (n !== eau) { await AsyncStorage.setItem(CLE_EAU, JSON.stringify(n)); eau = n; delete dernier.E; } } // pas enregistré : le widget garde ses verres
  if (!B) return; const tr = trHors(), M = garderChoix(moments(w, B, now, eau.jours, nomPropre).map(m => ({ ...m, props: widgetDans(m.props, tr, tr ? motsLangue() : {}) })), avant, now), txt = JSON.stringify([M[0].props, M.slice(1)]);
  if (txt === dernier[w] && avant.length) return; W_.updateTimeline(M.map(m => ({ date: new Date(m.at), props: m.props }))); dernier[w] = txt;
}
const poserTous = async () => { for (const w of TOUS) await poser(w).catch(e => dire(w, e)); };
async function lire() {
  try { const d = await call<Brut | null>('widgetsDonnees'); if (d?.jour) { B = d; await AsyncStorage.setItem(CLE, JSON.stringify(d)); } } catch (e) { dire('moteur', e); } // pas de réponse : les dernières données restent
}
const maj = () => { if (minuteur) { clearTimeout(minuteur); minuteur = null; } return enFile(async () => { await lire(); await poserTous(); }); };
const bientot = () => { if (minuteur) clearTimeout(minuteur); minuteur = setTimeout(maj, 4000); };

let lance = false;
export function demarrerWidgets(): void {
  if (lance || !requireOptionalNativeModule('ExpoWidgets')) return; lance = true;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  try { ws = (require('../widgets/tous') as typeof import('../widgets/tous')).WIDGETS; } catch (e) { dire('pas de widgets', e); return; }
  enFile(async () => {
    const [e, b] = await Promise.all([AsyncStorage.getItem(CLE_EAU), AsyncStorage.getItem(CLE)]); eau = lireEau(e);
    try { B = b ? (JSON.parse(b) as Brut) : null; } catch { B = null; }
    await poser('E'); // les verres touchés pendant que l'app était fermée
  });
  suivreDonnees(bientot); suivreLangue(bientot);
  AppState.addEventListener('change', s => { if (s === 'active') enFile(() => poser('E')).then(bientot); else if (s === 'inactive') maj(); });
}
