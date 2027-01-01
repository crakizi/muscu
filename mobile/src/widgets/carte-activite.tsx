// Dessin de la carte de la séance (écran verrouillé) et de l'île dynamique, d'après les planches 1 à 4 et 6 du 24/12.
// Attention : la fonction marquée 'widget' est envoyée en TEXTE à l'iPhone, qui la dessine hors de l'app. Elle ne peut donc utiliser
// aucune constante ni fonction de ce fichier ou d'un autre : seulement ses propres variables, les composants de @expo/ui et ses deux
// paramètres. Aucune règle ici : tous les textes et tous les gestes arrivent prêts dans « props » (src/data/carte.ts). Vérifié par
// src/data/carte-dessin.test.ts, qui dessine tous les états avec le même outil que l'iPhone.
// Les tailles de texte sont fixes : l'iPhone coupe la carte au-delà de 160 points de haut. VoiceOver lit les phrases complètes.
import { Button, HStack, Image, Link, Overlay, ProgressView, Text, VStack } from '@expo/ui/swift-ui';
import {
  accessibilityElement, accessibilityHidden, accessibilityLabel, activityBackgroundTint, background, buttonStyle, clipShape, clipped, fixedSize, font, foregroundStyle, frame, hidden,
  kerning, labelsHidden, lineLimit, minimumScaleFactor, monospacedDigit, multilineTextAlignment, padding, progressViewStyle, resizable, scaleEffect, shapes, strokeBorder, tint,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';

import type { Bouton, Carte, Vue } from '../data/carte.ts';

function CarteSeance(props: Carte, env: LiveActivityEnvironment) {
  'widget';
  // repos fini ou objectif atteint pendant que l'app dort : l'iPhone passe seul à la suite (heure « fin » de la carte)
  const v: Vue = env.isStale && props.s ? props.s : props.v;
  type Pal = { fond: string; txt: string; gris: string; vert: string; surVert: string; bt: string; btGris: string; chip: string; sel: string; piste: string; or: string; ico: string; surIco: string };
  const SOMBRE: Pal = { fond: '#1C1C1E', txt: '#FFFFFF', gris: '#B4B4BA', vert: '#7ED98F', surVert: '#0B2A14', bt: '#3A3A3C', btGris: '#D0D0D5', chip: '#2C2C2E', sel: '#24382A', piste: '#3A3A3C', or: '#E8C15A', ico: '#DFC0CE', surIco: '#361923' };
  const CLAIR: Pal = { fond: '#FFFFFF', txt: '#1F2329', gris: '#5A6069', vert: '#2E7D4F', surVert: '#FFFFFF', bt: '#ECEEF1', btGris: '#4A5059', chip: '#F3F4F6', sel: '#E7F3EB', piste: '#E3E5E9', or: '#8A5F08', ico: '#DFC0CE', surIco: '#361923' };
  const serre = !!v.ens && v.m === 'serie'; // superset : une ligne de plus, tout se resserre un peu
  const JOUR = 864e5, x = (s: string) => props.mots?.[s] ?? s; // x : les mots du dessin, dans la langue de l'app (src/data/hors-app.ts)

  const t = (s: string, size: number, color: string, weight: 'regular' | 'medium' | 'semibold' | 'bold' = 'regular') => (
    <Text modifiers={[font({ size, weight }), foregroundStyle(color), monospacedDigit(), lineLimit(1), minimumScaleFactor(0.75)]}>{s}</Text>
  );
  // Temps qui défile tout seul. iOS 27 donne une largeur fausse à ces textes : on réserve la place avec le texte le plus large, caché,
  // et le temps se dessine par-dessus.
  const temps = (o: { a: number; b: number; up?: boolean; size: number; color: string; bold?: boolean; align?: 'leading' | 'center' | 'trailing' }) => {
    const f = [font({ size: o.size, weight: o.bold ? 'bold' : 'regular' }), foregroundStyle(o.color), monospacedDigit(), lineLimit(1)];
    const large = o.up ? '0:00:00' : o.b - o.a >= 6e5 ? '00:00' : '0:00';
    return (
      <Overlay alignment={o.align ?? 'trailing'}>
        <Text modifiers={[...f, hidden()]}>{large}</Text>
        <Overlay.Content>
          <Text timerInterval={{ lower: new Date(o.a), upper: new Date(o.up ? o.a + JOUR : o.b) }} countsDown={!o.up} modifiers={[...f, multilineTextAlignment(o.align ?? 'trailing'), fixedSize({ horizontal: true, vertical: false })]} />
        </Overlay.Content>
      </Overlay>
    );
  };
  const barre = (P: Pal) => (v.gros && !v.gros.up ? (
    <ProgressView timerInterval={{ lower: new Date(v.gros.a), upper: new Date(v.gros.b) }} countsDown={false}
      modifiers={[progressViewStyle('linear'), labelsHidden(), tint(P.vert), scaleEffect({ x: 1, y: 1.5 }), frame({ height: 6, alignment: 'top' }), background(P.piste), clipped(), clipShape('capsule'), accessibilityHidden()]} />
  ) : null);
  const vignette = (P: Pal) => {
    if (v.img) return <Image uiImage={v.img} modifiers={[resizable(), frame({ width: 38, height: 38 }), background('#F3F4F6'), clipShape('roundedRectangle', 10), accessibilityHidden()]} />;
    const n = v.ico === 'chrono' ? 'timer' : v.ico === 'pause' ? 'pause.fill' : v.ico === 'fini' ? 'checkmark' : 'dumbbell.fill';
    return <HStack modifiers={[frame({ width: 38, height: 38 }), background(P.ico, shapes.roundedRectangle({ cornerRadius: 10 })), accessibilityHidden()]}><Image systemName={n} modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(P.surIco)]} /></HStack>;
  };
  const titre = (P: Pal) => (
    <VStack alignment="leading" spacing={1} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
      {v.em ? <Text modifiers={[font({ size: 10.5, weight: 'bold' }), kerning(0.4), foregroundStyle(P.gris), lineLimit(1)]}>{v.em.toUpperCase()}</Text> : null}
      {t(v.nom, 15.5, P.txt, 'bold')}
      <HStack spacing={3}>
        {t(v.sous, 12, v.fort ? P.txt : P.gris, v.fort ? 'bold' : 'regular')}
        {v.rec ? <Image systemName="trophy.fill" modifiers={[font({ size: 11, weight: 'bold' }), foregroundStyle(P.or), accessibilityLabel(x('record'))]} /> : null}
      </HStack>
    </VStack>
  );
  // à droite : le compte à rebours, sinon la durée de la séance
  const droite = (P: Pal) => {
    if (v.gros) return (
      <VStack alignment="trailing" spacing={0}>
        <Text modifiers={[font({ size: 10.5, weight: 'semibold' }), kerning(0.4), foregroundStyle(P.gris), lineLimit(1)]}>{v.gros.l.toUpperCase()}</Text>
        {temps({ a: v.gros.a, b: v.gros.b, up: !!v.gros.up, size: v.gros.up ? 24 : 29, color: P.vert, bold: true })}
      </VStack>
    );
    if (v.t0) return temps({ a: v.t0, b: 0, up: true, size: 13, color: P.gris });
    return v.dur ? t(v.dur, 13, P.gris) : null;
  };
  const face = (b: Bouton, P: Pal, h: number, large: boolean) => {
    const c = b.ok ? P.surVert : P.txt;
    return (
      <HStack spacing={6} modifiers={[b.ok || large ? frame({ maxWidth: Infinity, minHeight: h, maxHeight: h }) : frame({ width: 76, height: h }), background(b.ok ? P.vert : P.bt, shapes.roundedRectangle({ cornerRadius: 12 }))]}>
        {b.ok ? <Image systemName={b.play ? 'play.fill' : 'checkmark'} modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(c)]} /> : null}
        <VStack spacing={0}>
          {t(b.l, 15.5, c, 'bold')}
          {b.s ? t(b.s, 11, P.btGris, 'medium') : null}
        </VStack>
      </HStack>
    );
  };
  // un bouton fait un geste sans ouvrir l'app (c), ou l'ouvre au bon endroit (u)
  const bouton = (b: Bouton, k: number, P: Pal, h: number, large: boolean) => (b.u
    ? <Link key={`l${k}`} destination={b.u} modifiers={[accessibilityLabel(b.a)]}>{face(b, P, h, large)}</Link>
    : <Button key={`b${k}`} target={b.c} modifiers={[buttonStyle('plain'), accessibilityLabel(b.a)]}>{face(b, P, h, large)}</Button>);
  const boutons = (P: Pal, h: number) => <HStack spacing={8}>{v.b.map((b, k) => bouton(b, k, P, h, v.m === 'repos' || k === 1))}</HStack>;
  const pastille = (txt: string, geste: string | undefined, on: boolean, P: Pal, size: number, dit: string) => {
    const f = <Text modifiers={[font({ size, weight: 'bold' }), foregroundStyle(P.txt), monospacedDigit(), lineLimit(1), minimumScaleFactor(0.6), padding({ horizontal: 12, vertical: 5 }), background(on ? P.sel : P.chip, shapes.roundedRectangle({ cornerRadius: 9 })),
      strokeBorder({ content: on ? P.vert : P.chip, shape: 'roundedRectangle', cornerRadius: 9, style: { lineWidth: 2 } })]}>{txt}</Text>;
    return geste ? <Button target={geste} modifiers={[buttonStyle('plain'), accessibilityLabel(dit)]}>{f}</Button> : f;
  };
  const chiffres = (P: Pal, size: number) => {
    if (v.tenir) return <HStack spacing={0} modifiers={[frame({ maxWidth: Infinity })]}>{t(v.tenir, size, P.txt, 'bold')}</HStack>;
    if (v.m !== 'serie') return null;
    return (
      <HStack spacing={8} modifiers={[frame({ maxWidth: Infinity })]}>
        {v.w ? pastille(v.w, v.cw, v.sel === 'w', P, size, `${x('Charge')} ${v.w}. ${x('Toucher pour changer avec moins et plus')}`) : null}
        {v.w ? t('×', 18, P.gris, 'semibold') : null}
        {v.r ? pastille(v.w ? v.r : `${v.r} ${x('reps')}`, v.cr, v.sel === 'r' && !!v.w, P, size, `${v.r} ${x('reps')}. ${x('Toucher pour changer avec moins et plus')}`) : null}
      </HStack>
    );
  };
  const ensuite = (P: Pal, size: number, centre: boolean) => (v.ens ? (
    <HStack spacing={5} modifiers={[frame({ maxWidth: Infinity, alignment: centre ? 'center' : 'leading' })]}>
      <Text modifiers={[font({ size: 10.5, weight: 'bold' }), kerning(0.4), foregroundStyle(P.gris), lineLimit(1)]}>{x(v.m === 'pause' ? 'Reprise' : 'Ensuite').toUpperCase()}</Text>
      {t(v.ens, size, P.txt, 'semibold')}
    </HStack>
  ) : null);
  // le bas de la carte, le même sur l'écran verrouillé et dans l'île ouverte ; p : île (un peu moins haute)
  const bas = (P: Pal, p: boolean) => {
    if (v.m === 'repos') return <VStack spacing={8}>{barre(P)}{ensuite(P, 14, false)}{boutons(P, 38)}</VStack>;
    if (v.m === 'serie' || v.m === 'duree') return <VStack spacing={serre || p ? 5 : 7}>{chiffres(P, serre || p ? 22 : 24)}{boutons(P, serre || p ? 38 : 44)}{serre && !p ? ensuite(P, 12, true) : null}</VStack>;
    return <VStack spacing={8}>{v.ens ? ensuite(P, 13, false) : null}{barre(P)}{boutons(P, p ? 38 : 44)}</VStack>;
  };

  const P = env.colorScheme === 'light' ? CLAIR : SOMBRE, N = SOMBRE; // l'île est toujours noire
  const petitAnneau = v.gros && !v.gros.up
    ? <ProgressView timerInterval={{ lower: new Date(v.gros.a), upper: new Date(v.gros.b) }} modifiers={[progressViewStyle('circular'), labelsHidden(), tint(N.vert), frame({ width: 22, height: 22 }), accessibilityHidden()]} />
    : <Image systemName={v.m === 'pause' ? 'pause.fill' : v.m === 'fini' ? 'checkmark' : v.m === 'chrono' || v.m === 'duree' ? 'timer' : 'dumbbell.fill'} modifiers={[font({ size: 14, weight: 'bold' }), foregroundStyle(N.vert)]} />;
  return {
    banner: (
      <VStack spacing={serre ? 4 : v.m === 'repos' ? 8 : 7} modifiers={[padding({ horizontal: 14, top: serre ? 9 : 12, bottom: serre ? 8 : 12 }), activityBackgroundTint(P.fond)]}>
        <HStack spacing={10} alignment="center">{vignette(P)}{titre(P)}{droite(P)}</HStack>
        {bas(P, false)}
      </VStack>
    ),
    // montre et voiture : deux lignes à lire, sans bouton (la carte de la montre reste à faire)
    bannerSmall: (
      <HStack spacing={8} modifiers={[padding({ all: 8 }), activityBackgroundTint(SOMBRE.fond), accessibilityElement('combine')]}>
        <VStack alignment="leading" spacing={1} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>{t(v.nom, 15, N.txt, 'bold')}{t(v.w && v.r ? `${v.w} × ${v.r}` : v.ens ?? v.sous, 13, N.gris)}</VStack>
        {v.gros ? temps({ a: v.gros.a, b: v.gros.b, up: !!v.gros.up, size: 19, color: N.vert, bold: true }) : t(v.ile, 16, N.vert, 'bold')}
      </HStack>
    ),
    compactLeading: (v.gros ? petitAnneau : <HStack spacing={5}><Image systemName={v.m === 'pause' ? 'pause.fill' : v.m === 'fini' ? 'checkmark' : 'dumbbell.fill'} modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(N.vert)]} />{v.m === 'serie' || v.m === 'duree' ? t(v.ile, 14, N.txt, 'semibold') : null}</HStack>),
    compactTrailing: (v.gros ? temps({ a: v.gros.a, b: v.gros.b, up: !!v.gros.up, size: 14, color: N.vert, bold: true }) : v.t0 ? temps({ a: v.t0, b: 0, up: true, size: 14, color: N.btGris }) : t(v.dur ?? '', 14, N.btGris, 'semibold')),
    minimal: petitAnneau,
    expandedLeading: <HStack modifiers={[padding({ leading: 4, top: 4 })]}>{vignette(N)}</HStack>,
    expandedTrailing: <HStack modifiers={[padding({ trailing: 4, top: 4 })]}>{droite(N)}</HStack>,
    expandedCenter: titre(N),
    expandedBottom: <VStack spacing={0} modifiers={[padding({ horizontal: 4, top: 4 })]}>{bas(N, true)}</VStack>,
  };
}

// Le nom sert aussi au module natif (modules/gestes-seance, GestesFile.carte) : ne pas le changer d'un seul côté.
export const CarteActivite = createLiveActivity<Carte>('CarteSeance', CarteSeance);
