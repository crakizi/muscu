// Langues (18/12) : textes des écrans natifs de l'app iPhone. Même moteur et mêmes dictionnaires que le web
// (i18n-core.ts et i18n-dicts.json, recopiés par dev/tools/i18n_sync.py). La langue vient de l'app web
// (message { type: "lang" } à chaque chargement et à chaque changement dans le Profil), gardée sur l'appareil.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import * as core from './i18n-core';
import dicts from './i18n-dicts.json';

(globalThis as { I18N_DICTS?: unknown }).I18N_DICTS = dicts;
const KEY = 'muscu_lang';
let lang = 'fr-FR';
let chain: object[] = [];
const subs = new Set<() => void>();

export function setLang(code: string) {
  if (!code || code === lang) return;
  lang = code; chain = core.i18nChain(code, dicts);
  AsyncStorage.setItem(KEY, code).catch(() => {});
  subs.forEach(f => f());
}
AsyncStorage.getItem(KEY).then(v => { if (v) setLang(v); }).catch(() => {});

/** Traduit un texte français (« Série 2 · 80 kg ») dans la langue de l'app ; en français, le renvoie tel quel. */
export function tr(s: string): string {
  if (!chain.length || !s) return s;
  const r = core.i18nTr0(s.trim(), chain, lang, 0);
  return r == null ? s : r;
}
/** Dans un écran : const t = useT(); <Text>{t('Commencer')}</Text> — l'écran se redessine quand la langue change. */
export function useT(): (s: string) => string {
  useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => lang);
  return tr;
}
export const curLang = () => lang;
/** Carte de séance et widgets, dessinés hors de l'app (hors-app.ts) : null en français ; un nombre seul (« −2,5 ») prend la virgule de la langue. */
export const trHors = (): ((s: string) => string) | null => (!chain.length ? null : s => { if (!s) return s;
  if (!/[A-Za-zÀ-ÿ]/.test(s)) return s.replace(/\d+(?:[  ]\d{3})*(?:,\d+)?/g, m => core.i18nNum(m, core.langInfo(lang).dec, core.langInfo(lang).th)); return tr(s); });
export const motsLangue = () => ({ dec: core.langInfo(lang).dec as string, jours: [1, 2, 3, 4, 5, 6, 0].map(d => new Date(2023, 0, 1 + d).toLocaleDateString(lang, { weekday: 'narrow' })).join(' ') });
export const suivreLangue = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
