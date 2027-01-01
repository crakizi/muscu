// Ouvre l'écran demandé par un lien de la carte ou d'un widget (liens.ts), dès que la page web est prête.
import { router } from 'expo-router';
import { useEffect } from 'react';

import { call, openLive, openSeanceWeb, showWeb, startSeance, useWebVersion } from './bridge';
import { type Intention, Liens } from './liens';

async function ouvrir(i: Intention) {
  if (router.canDismiss()) router.dismissAll(); // une fenêtre restée ouverte cacherait l'écran demandé
  const go = (pathname: string, params?: Record<string, string>) => setTimeout(() => router.push({ pathname: pathname as never, params }), 350);
  if (i.k === 'onglet') { await call('tab', i.v); return; }
  if (i.k === 'programme') { openSeanceWeb('gen'); return; }
  if (i.k === 'recettes') { await call('lien', 'recettes'); return; }
  if (i.k === 'scanner' || (i.k === 'ajout' && !i.mode)) { const k = await call<string>('today'); go(i.k === 'scanner' ? '/scanner' : '/ajout', { k }); return; }
  if (i.k === 'ajout') { showWeb(); await call('lien', i.mode); return; }
  const vm = await call<{ live: { id: string } | null; programs: { name: string }[] }>('vmNow'), live = !!vm?.live;
  if (i.k === 'commencer' && !live && vm?.programs.some(p => p.name === i.nom)) { await call('tab', 'workout'); startSeance(i.nom); return; }
  if (!live) { await call('tab', 'workout'); return; } // séance déjà terminée : son onglet
  openLive(); if (i.k === 'terminer') go('/terminer');
}
export function useLiens() {
  const pret = useWebVersion() > 0;
  useEffect(() => {
    if (!pret) return; const f = () => { const i = Liens.prendre(); if (i) ouvrir(i).catch(() => {}); };
    f(); return Liens.subscribe(f);
  }, [pret]);
}
