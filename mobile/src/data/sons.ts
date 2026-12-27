// Sons et vibrations, notifications, voix du coach (Q62, décidé par Vuthy le 19/12) : règles sans dépendance à l'iPhone (testées : sons.test.ts).
// Les réglages vivent dans le profil (app web, dev/src/sons.js : sndCfg, notifData) ; l'iPhone les lit par le pont et joue ses propres sons.
import { isLb, wNum } from './unites.ts';
export type SoundId = 'classique' | 'gong' | 'cloche' | 'bip' | 'carillon';
export type SndCfg = {
  off: boolean; alert: 'son' | 'vibr'; sound: SoundId; vol: 'faible' | 'moyen' | 'fort'; count: boolean; voice: boolean; voiceAsked: boolean;
  setSnd: boolean; setVib: boolean; recSnd: boolean; recVib: boolean; btnVib: boolean;
};
export const SOUNDS: SoundId[] = ['classique', 'gong', 'cloche', 'bip', 'carillon'];
export const SND0: SndCfg = { off: false, alert: 'son', sound: 'classique', vol: 'moyen', count: false, voice: false, voiceAsked: false, setSnd: false, setVib: true, recSnd: true, recVib: true, btnVib: true };
// jamais au maximum : le son de l'app reste sous la musique (qui baisse un instant, « duck »)
export const VOL = { faible: 0.35, moyen: 0.6, fort: 0.9 } as const;

// ce que renvoie l'app web (sndCfg) ; une app web publiée plus ancienne ne l'a pas : on garde ce qu'on sait du résumé de séance
export function sndFrom(x: unknown, old?: { restAlert?: 'son' | 'vibr' | null; recSnd?: boolean; recVib?: boolean } | null): SndCfg {
  const o = (x && typeof x === 'object' ? x : {}) as Partial<SndCfg>, c = { ...SND0 };
  if (!x && old) { if (old.restAlert) c.alert = old.restAlert; if (old.recSnd === false) c.recSnd = false; if (old.recVib === false) c.recVib = false; return c; }
  const b = (k: keyof SndCfg) => { if (typeof o[k] === 'boolean') (c as Record<string, unknown>)[k] = o[k]; };
  (['off', 'count', 'voice', 'voiceAsked', 'setSnd', 'setVib', 'recSnd', 'recVib', 'btnVib'] as const).forEach(b);
  if (o.alert === 'vibr' || o.alert === 'son') c.alert = o.alert;
  if (o.sound && SOUNDS.includes(o.sound)) c.sound = o.sound;
  if (o.vol && o.vol in VOL) c.vol = o.vol;
  return c;
}

// décompte 5-4-3-2-1 : le chiffre à jouer maintenant (une seule fois par chiffre), sinon null
export function countBeat(left: number, last: number | null, c: Pick<SndCfg, 'off' | 'count'>): number | null {
  if (c.off || !c.count || left < 1 || left > 5 || left === last) return null;
  return left;
}
// la barre de repos montre le chiffre en grand pendant le décompte
export const countShown = (left: number, over: boolean, c: Pick<SndCfg, 'off' | 'count'>) => !over && !c.off && c.count && left >= 1 && left <= 5;

// « Repos fini. Développé couché, série 3 : 87,5 kilos, 8 répétitions. »
export function restSpeech(name: string, nextSet: number, w?: number | null, r?: number | null) {
  if (!name) return 'Repos fini.';
  const charge = w && w > 0 && r && r > 0 ? ` : ${isLb() ? `${wNum(w)} livres` : `${String(w).replace('.', ',')} kilos`}, ${r} répétitions` : ''; // livres : Profil › Unités
  return `Repos fini. ${name}, série ${nextSet}${charge}.`;
}

// ---- notifications programmées : relance après 1 semaine et rappels de séance ----
export type NotifData = {
  off: boolean; sel: { rest: boolean; relance: boolean; rappel: boolean };
  rappel: { mode: 'prog' | 'choix'; days: { on: boolean; h: string }[] }; prog: boolean[]; // 0 = lundi
  last: number; doneToday: boolean; next: string | null; today: string;
  // frigo (25/12, dev/src/frigo.js : fgNotifData) ; absent avec une app web publiée plus ancienne
  frigo?: { matin: { h: string; days: { day: string; names: string[] }[] } | null; sortir: { id: string; name: string; day: string }[] } | null;
};
export type Planned = { id: string; at: number; title: string; body: string; kind: 'relance' | 'rappel' | 'frigo' };
const N_SORTIR = 10; // au plus 10 « à sortir du congélateur » à la fois
// tous les identifiants qu'on programme : ceux qui ne sont plus dans le plan sont annulés (notifs.ts)
export const NOTIF_IDS = ['muscu-relance', ...[0, 1, 2, 3, 4, 5, 6].flatMap(k => [`muscu-rappel-${k}`, `muscu-frigo-${k}`]), ...Array.from({ length: N_SORTIR }, (_, k) => `muscu-sortir-${k}`)];
const DAY = 86400000;
const at = (base: Date, addDays: number, h: string) => { const [hh, mm] = h.split(':').map(Number); const d = new Date(base); d.setDate(d.getDate() + addDays); d.setHours(hh || 0, mm || 0, 0, 0); return d.getTime(); };
export const RELANCE_TXT = 'Ça fait une semaine. On reprend en douceur ?';
// Cahier du 10/12 § 4.2-4.3 et choix 3 : la relance une seule fois, 7 jours après la dernière séance, à 18 h ; les rappels sur les
// 7 prochains jours, jamais un jour où la séance est déjà faite, et plus aucun après une semaine sans séance (la relance suffit).
export function planNotifs(d: NotifData | null, now: number): Planned[] {
  if (!d || d.off) return [];
  const out: Planned[] = [], base = new Date(now);
  if (d.sel.relance && d.last > 0) {
    const t = at(new Date(d.last), 7, '18:00');
    if (t > now) out.push({ id: 'muscu-relance', at: t, title: 'Muscu', body: RELANCE_TXT, kind: 'relance' });
  }
  const quiet = d.last > 0 && now - d.last > 7 * DAY;
  if (d.sel.rappel && !quiet) {
    const wd0 = (base.getDay() + 6) % 7; // 0 = lundi
    for (let k = 0; k < 7; k++) {
      const wd = (wd0 + k) % 7, day = d.rappel.days[wd], on = d.rappel.mode === 'prog' ? !!d.prog[wd] : !!day?.on;
      if (!on || (k === 0 && d.doneToday)) continue;
      const t = at(base, k, day?.h || '18:00'); if (t <= now) continue;
      out.push({ id: `muscu-rappel-${k}`, at: t, title: k === 0 && d.next ? `${d.next} aujourd’hui ?` : 'Ta séance t’attend', body: k === 0 && d.next ? 'Ta séance t’attend 💪' : 'On s’y met ? 💪', kind: 'rappel' });
    }
  }
  // frigo : le matin des jours où un produit est à finir (si la personne l'a choisi), et la veille du repas pour un produit congelé
  const F = d.frigo, cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), day = (x: string) => { const [y, m, j] = x.split('-').map(Number); return new Date(y, m - 1, j); };
  (F?.matin?.days || []).slice(0, 7).forEach((x, k) => {
    const t = at(day(x.day), 0, F!.matin!.h); if (t <= now || !x.names.length) return;
    out.push({ id: `muscu-frigo-${k}`, at: t, title: 'À finir aujourd’hui', body: cap(x.names.slice(0, 3).join(', ')) + (x.names.length > 3 ? '…' : ''), kind: 'frigo' });
  });
  (F?.sortir || []).filter(x => at(day(x.day), -1, '18:00') > now).sort((a, b) => a.day.localeCompare(b.day)).slice(0, N_SORTIR).forEach((x, k) => {
    out.push({ id: `muscu-sortir-${k}`, at: at(day(x.day), -1, '18:00'), title: 'À sortir du congélateur', body: `${cap(x.name)}, pour demain`, kind: 'frigo' });
  });
  return out;
}
// la fin du repos : notification seulement si elle est allumée et que rien n'est coupé ; avec son seulement en « Son + vibration »
export const restNotif = (d: Pick<NotifData, 'off' | 'sel'> | null) => (d ? !d.off && d.sel.rest : true);
