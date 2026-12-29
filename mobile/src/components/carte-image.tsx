// Affiche une carte à partager (modèles : data/carte-modeles.ts) et la change en image PNG (24/12/2026).
// Aucun paquet ajouté : react-native-svg sait sortir une image (toDataURL), expo-file-system l'écrit, le partage iOS l'envoie.
import { File, Paths } from 'expo-file-system';
import type { Ref } from 'react';
import { PixelRatio, Platform, Share } from 'react-native';
import Svg, { Circle, Defs, FeColorMatrix, Filter, G, Image as SvgImage, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import type { Col, Draw, Item } from '@/data/carte-dessin';

// ombre du texte sur fond transparent : trois contours légers (même rendu que le web, sans filtre)
const HALO: [number, number][] = [[0.3, 0.1], [0.18, 0.16], [0.08, 0.3]];

type Paint = (c?: Col | null) => string | undefined; // couleur, ou renvoi vers un dégradé
function One({ i, col, onPhoto }: { i: Item; col: Paint; onPhoto?: () => void }) {
  if (i.t === 'i') return <SvgImage href={{ uri: i.src }} x={i.x} y={i.y} width={i.w} height={i.h} preserveAspectRatio="none" filter={i.bw ? 'url(#nb)' : undefined} onLoad={onPhoto} />;
  if (i.o != null || i.rot) return <G opacity={i.o ?? 1} transform={i.rot ? `rotate(${i.rot.join(' ')})` : undefined}><One i={{ ...i, o: undefined, rot: undefined }} col={col} /></G>;
  if (i.t === 'c') return <Circle cx={i.x} cy={i.y} r={i.r} fill={col(i.fill)} stroke={col(i.stroke)} strokeWidth={i.sw} strokeOpacity={i.so} />;
  if (i.t === 'p') return <Path d={i.d} fill={col(i.fill) ?? 'none'} stroke={col(i.stroke)} strokeWidth={i.sw} strokeLinecap={i.cap} strokeLinejoin="round" />;
  const p = { x: i.x, y: i.y, fontSize: i.fs, fontWeight: String(i.fw) as '700', textAnchor: i.a ?? 'middle', ...(i.ff ? { fontFamily: Platform.OS === 'android' ? 'serif' : 'Didot' } : {}) } as const; // Didot : police de l'iPhone ; « serif » : celle d'Android. Rien à charger
  return (
    <G>
      {!!i.halo && HALO.map(([k, o]) => <SvgText key={k} {...p} fill="none" stroke="#000000" strokeOpacity={o} strokeWidth={i.fs * k} strokeLinejoin="round">{i.s}</SvgText>)}
      <SvgText {...p} fill={col(i.fill)}>{i.s}</SvgText>
    </G>
  );
}
export function CarteSvg({ g, width, ref, onPhoto }: { g: Draw; width: number; ref?: Ref<Svg>; onPhoto?: () => void }) {
  const defs: Exclude<Col, string>[] = [], key = (c: Exclude<Col, string>) => { const k = JSON.stringify(c), n = defs.findIndex(x => JSON.stringify(x) === k); return n >= 0 ? n : defs.push(c) - 1; };
  const col: Paint = c => (c == null ? undefined : typeof c === 'string' ? c : `url(#g${key(c)})`);
  const nb = g.items.some(i => i.t === 'i' && i.bw);
  [g.bg, ...g.items.flatMap(i => i.t === 'i' ? [] : [i.fill, i.t === 't' ? null : i.stroke])].forEach(c => { if (c && typeof c !== 'string') key(c); });
  return (
    <Svg ref={ref} width={width} height={width * g.h / g.w} viewBox={`0 0 ${g.w} ${g.h}`}>
      {(!!defs.length || nb) && (
        <Defs>{nb && <Filter id="nb"><FeColorMatrix type="saturate" values={0} /></Filter>}{defs.map((d, n) => <LinearGradient key={n} id={`g${n}`} gradientUnits="userSpaceOnUse" x1={d.g[0]} y1={d.g[1]} x2={d.g[2]} y2={d.g[3]}>{d.c.map(([at, c, op], k) => <Stop key={k} offset={at} stopColor={c} stopOpacity={op ?? 1} />)}</LinearGradient>)}</Defs>
      )}
      {!!g.bg && <Rect width={g.w} height={g.h} fill={col(g.bg)} />}
      {g.items.map((i, k) => <One key={k} i={i} col={col} onPhoto={onPhoto} />)}
    </Svg>
  );
}

// taille à l'écran d'une carte qui sort en 1080 de large : toDataURL dessine la vue à sa taille, multipliée par la densité de l'écran
export const exportWidth = () => 1080 / PixelRatio.get();
const toPng = (svg: Svg, g: Draw) => new Promise<string>((ok, ko) => {
  const to = setTimeout(() => ko(new Error('image')), 6000), w = Math.round(exportWidth());
  svg.toDataURL(b => { clearTimeout(to); if (b) ok(b.replace(/\s/g, '')); else ko(new Error('image')); }, { width: w, height: Math.round(w * g.h / g.w) });
});
// l'image dans le dossier temporaire de l'app, puis la feuille de partage de l'iPhone (Instagram, Messages, « Enregistrer l'image »…)
export async function shareCard(svg: Svg, g: Draw, kind: string) {
  const f = new File(Paths.cache, `muscu-${kind}.png`), b64 = await toPng(svg, g);
  if (f.exists) f.delete();
  f.create(); await f.write(b64, { encoding: 'base64' });
  // Android : le partage intégré n'envoie qu'un texte ; l'image passe par le paquet officiel d'Expo, chargé seulement ici
  // (l'iPhone garde son partage, sans ce paquet : une app iPhone déjà installée continue de marcher).
  if (Platform.OS === 'android') { const S = require('expo-sharing') as typeof import('expo-sharing'); await S.shareAsync(f.uri, { mimeType: 'image/png' }); return; }
  await Share.share({ url: f.uri });
}
