// Horloge du chrono (gainage…) : elle tourne pour toute l'app, l'objectif sonne aussi quand la séance est réduite ou derrière la fiche.
// Règles testées dans chrono.ts ; le son et la vibration sont ceux de la fin du repos (rest.ts).
import { AppState } from 'react-native';

import { Chrono } from './chrono';
import { ring } from './rest';

let iv: ReturnType<typeof setInterval> | null = null;
const tick = () => { const hit = Chrono.tick(); if (hit && !hit.late) ring(); };
Chrono.subscribe(() => {
  const on = !!Chrono.snap().run;
  if (on && !iv) iv = setInterval(tick, 250);
  else if (!on && iv) { clearInterval(iv); iv = null; }
});
AppState.addEventListener('change', s => { if (s === 'active') tick(); });
