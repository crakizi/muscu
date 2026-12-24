// MODÈLE DE CARTE « LE DISQUE » : PROVISOIRE (24/12/2026). Refusé par Vuthy (trop simple) : il ne sert qu'à essayer les écrans en attendant les
// vrais modèles. Même dessin que l'app web, dev/src/cartedisque.js. Unité u = 1 % de la largeur (10,8 px sur 1080).
import { cdName, cdR, cdW, type Draw, type DrawOpt, type Item, type Modele, type Txt } from './carte-dessin.ts';
import type { Card } from './cartes.ts';

type Line = { s: string; fs: number; fw: number; fill: string; mt: number; h: number };
const CD = { bg: '#361923', plum: '#702D44', rose: '#DFC0CE', gold: '#E8C15A', in: '#4A1B2B', inGold: '#241017', dip: '#8A6A17', white: '#FFFFFF' };
// le disque : doré (ou prune) à trois prises pour un record ; un trait par série (ou par séance) sinon. x, y = centre, z = diamètre
export function cdDisc(c: Pick<Card, 'segs' | 'gold' | 'big' | 'unit'>, x: number, y: number, z: number): Item[] {
  const k = z / 202, out: Item[] = [], P = (r: number, a: number) => `${cdR(x + r * k * Math.cos(a))} ${cdR(y + r * k * Math.sin(a))}`, rad = (a: number) => a * Math.PI / 180;
  const arc = (r: number, a0: number, a1: number, col: string, w: number, cap: 'round' | 'butt') => out.push({ t: 'p', d: `M${P(r, a0)}A${cdR(r * k)} ${cdR(r * k)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${P(r, a1)}`, stroke: col, sw: cdR(w * k), cap });
  const circ = (r: number, fill: string, stroke?: string, sw = 0, so = 1) => out.push({ t: 'c', x: cdR(x), y: cdR(y), r: cdR(r * k), fill, ...(stroke ? { stroke, sw: cdR(sw * k), so } : {}) });
  if (c.segs == null) {
    circ(97, c.gold ? CD.gold : CD.plum, CD.white, 1.6, 0.28);
    [30, 150, 270].forEach(a => arc(83.5, rad(a - 17), rad(a + 17), c.gold ? CD.dip : CD.in, 9.5, 'round'));
    circ(70, c.gold ? CD.inGold : CD.in); circ(66, 'none', c.gold ? CD.gold : CD.rose, 1.2, 0.55);
  } else {
    const n = c.segs.length, gap = Math.min(5, 90 / n); circ(74, CD.in);
    if (n === 1) circ(87, 'none', c.segs === 'r' ? CD.gold : CD.rose, 16, 1);
    else for (let i = 0; i < n; i++) { const g = c.segs[i] === 'r'; arc(g ? 88.5 : 87, rad(-90 + i * 360 / n + gap / 2), rad(-90 + (i + 1) * 360 / n - gap / 2), g ? CD.gold : CD.rose, g ? 21 : 16, 'butt'); }
  }
  const L = String(c.big).length, room = z * 0.6; let fs = z * (L <= 3 ? 0.31 : L <= 4 ? 0.245 : L <= 5 ? 0.22 : 0.18), us = z * 0.085;
  fs = Math.min(fs, room / Math.max(1, cdW(c.big))); us = Math.min(us, room / Math.max(1, cdW(c.unit)));
  const h = fs + z * 0.012 + us * 1.19, top = y - h / 2;
  out.push({ t: 't', x: cdR(x), y: cdR(top + fs * 0.856), fs: cdR(fs), fw: 900, fill: CD.white, s: String(c.big) });
  out.push({ t: 't', x: cdR(x), y: cdR(top + fs + z * 0.012 + us * 0.951), fs: cdR(us), fw: 700, fill: c.segs == null && c.gold ? CD.gold : CD.rose, s: c.unit });
  return out;
}
const CD_STAR = [12, 1.8, 15.1, 8.4, 22.2, 9.3, 17, 14.3, 18.3, 21.5, 12, 18, 5.7, 21.5, 7, 14.3, 1.8, 9.3, 8.9, 8.4]; // étoile (24 × 24)
const cdStar = (x: number, y: number, z: number, fill: string): Item => { let d = ''; for (let i = 0; i < CD_STAR.length; i += 2) d += `${i ? 'L' : 'M'}${cdR(x + CD_STAR[i] * z / 24)} ${cdR(y + CD_STAR[i + 1] * z / 24)}`; return { t: 'p', d: d + 'Z', fill }; };
const CD_BAR = [[1, 8.5, 2.6, 7], [4.4, 5.5, 3.4, 13], [7, 10.8, 10, 2.4], [16.2, 5.5, 3.4, 13], [20.4, 8.5, 2.6, 7]]; // haltère de la signature (24 × 24)
function discCard(c: Card, o: DrawOpt): Draw {
  const u = 10.8, w = 1080, h = o.sq ? 1080 : 1920, sq = !!o.sq, tr = !!o.tr, items: Item[] = [], max = (sq ? 88 : 86) * u;
  const top = (sq ? 5 : 20) * u, bot = h - (sq ? 14 : 24) * u, soft = tr ? CD.white : CD.rose, line = (s: string, fs: number, fw: number, fill: string, mt: number): Line => { const f = Math.min(fs * u, max / Math.max(1, cdW(s))); return { s, fs: f, fw, fill, mt: mt * u, h: f * 1.19 }; };
  const A: Line[] = [], B: Line[] = []; // lignes au-dessus et au-dessous du disque
  if (c.top) A.push(line(c.top, c.k === 'record' ? (sq ? 5.2 : 6.2) : sq ? 5 : 6, c.k === 'record' ? 800 : 700, c.star ? (c.gold ? CD.gold : CD.rose) : soft, 0));
  const nm = cdName(c.name, (c.k === 'record' ? (sq ? 6.2 : 7.6) : c.k === 'seance' ? (sq ? 7 : 8.6) : sq ? 7 : 9) * u, max);
  nm.L.forEach(s => B.push({ s, fs: nm.fs, fw: 800, fill: CD.white, mt: 0, h: nm.fs * 1.14 }));
  if (c.l1) B.push(line(c.l1, c.k === 'record' ? (sq ? 4.7 : 5.6) : sq ? 4.4 : 5.1, c.k === 'record' ? 700 : 600, c.k === 'record' ? (c.gold ? CD.gold : CD.rose) : soft, 2));
  if (c.l2) B.push(line(c.l2, sq ? 4.4 : 5.1, 600, soft, 0.6));
  if (c.old && !sq && !tr) B.push(line(c.old, 4.6, 400, soft, 1)); // « Avant : … » : pas de place en carré, illisible sur une photo
  const sum = (L: Line[]) => L.reduce((a, x) => a + x.mt + x.h, 0), gA = A.length ? (sq ? 2 : 5) * u : 0, gB = (sq ? 2.5 : 6) * u;
  const z = Math.min((sq ? 54 : 78) * u, Math.max(30 * u, bot - top - sum(A) - sum(B) - gA - gB)); // nom très long : c'est le disque qui rétrécit
  let y = top + (bot - top - (sum(A) + gA + z + gB + sum(B))) / 2;
  const put = (x: Line) => { y += x.mt; const it: Txt = { t: 't', x: w / 2, y: cdR(y + x.h / 2 + x.fs * 0.356), fs: cdR(x.fs), fw: x.fw, fill: x.fill, s: x.s }; if (tr) it.halo = 1; items.push(it); y += x.h; return it; };
  A.forEach(x => { const it = put(x); if (c.star) { const s = x.fs * 0.95, tw = cdW(x.s) * x.fs * 0.93; it.x = cdR(w / 2 + s * 0.62); items.push(cdStar(it.x - tw / 2 - s * 1.24, it.y - s * 0.86, s, x.fill)); } });
  y += gA; items.push(...cdDisc(c, w / 2, y + z / 2, z)); y += z + gB; B.forEach(put);
  // signature : haltère + « Muscu », et le nom à droite si la personne l'a voulu
  const sy = h - ((sq ? 5 : 15) + 3.5) * u, fs = 4.6 * u, who = String(o.who || '').trim(), mw = 7 * u + 1.6 * u + cdW('Muscu') * fs * 0.93, x0 = who ? 7 * u : (w - mw) / 2, m = 7 * u / 24;
  CD_BAR.forEach(b => items.push({ t: 'p', d: `M${cdR(x0 + b[0] * m)} ${cdR(sy - 3.5 * u + b[1] * m)}h${cdR(b[2] * m)}v${cdR(b[3] * m)}h${cdR(-b[2] * m)}Z`, fill: CD.white, stroke: CD.white, sw: cdR(0.8 * m), cap: 'round' }));
  const sg = (s: string, x: number, a: 'start' | 'end', f: number, wg: number) => { const it: Txt = { t: 't', x: cdR(x), y: cdR(sy + f * 0.356), fs: cdR(f), fw: wg, fill: CD.white, s, a }; if (tr) it.halo = 1; items.push(it); };
  sg('Muscu', x0 + 8.6 * u, 'start', fs, 700); if (who) sg(who, w - 7 * u, 'end', Math.min(fs, 46 * u / Math.max(1, cdW(who))), 500);
  return { w, h, bg: tr ? null : CD.bg, items };
}
export const DISQUE: Modele = { id: 'disque', name: 'Disque', draw: discCard, hero: c => ({ w: 202, h: 202, bg: null, items: cdDisc(c, 101, 101, 202) }) };
