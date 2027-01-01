// Dessin des 8 widgets (écran d'accueil et écran verrouillé), d'après les planches 7 à 10 du 24/12 (« parfait pour l'instant »).
// Une seule fonction pour les huit : même marge, mêmes boutons, mêmes états vides. Comme pour la carte (carte-activite.tsx), elle part
// en TEXTE vers l'iPhone : rien de l'extérieur à l'intérieur, et tous les textes arrivent prêts (src/data/widgets-donnees.ts).
// Petit widget : iOS n'accepte qu'UN lien pour tout le widget ; son « bouton » est donc un dessin, et seuls les gestes sur place
// (+ 250 ml) y sont de vrais boutons. La flèche n'est que sur « Commencer ». En mode teinté ou transparent, l'iPhone peint tout d'une
// couleur : les fonds deviennent des voiles, et chaque information a aussi son texte.
import { AccessoryWidgetBackground, Button, Capsule, Gauge, HStack, Image, Link, Overlay, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  accessibilityElement, accessibilityHidden, accessibilityLabel, background, buttonStyle, containerBackground, font, foregroundStyle, frame, gaugeStyle, kerning, lineLimit, minimumScaleFactor,
  monospacedDigit, opacity, padding, privacySensitive, scaleEffect, shapes, tint, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type Widget, type WidgetEnvironment } from 'expo-widgets';

import { NOMS, type Props, type W } from '../data/widgets-donnees.ts';

function DessinWidget(p: Props, env: WidgetEnvironment<{ montrer?: boolean }>) {
  'widget';
  const x = (s: string) => p.mots?.[s] ?? s, dec = p.mots?.dec ?? ','; // x : les mots du dessin, dans la langue de l'app (src/data/hors-app.ts)
  const fam = env.widgetFamily ?? 'systemSmall', moyen = fam === 'systemMedium', ecran = fam.startsWith('accessory'), nuit = env.colorScheme === 'dark', plat = ecran || (!!env.widgetRenderingMode && env.widgetRenderingMode !== 'fullColor');
  type Pal = { fond: string; txt: string; bt: string; surBt: string; vif: string };
  const PAL: Record<string, Pal> = {
    A: { fond: '#361923', txt: '#FFFFFF', bt: '#DFC0CE', surBt: '#361923', vif: '#DFC0CE' }, B: { fond: '#702D44', txt: '#FFFFFF', bt: '#F2BE7E', surBt: '#4A1D2C', vif: '#F2BE7E' }, C: { fond: '#303E5C', txt: '#FFFFFF', bt: '#C6D2E4', surBt: '#303E5C', vif: '#C6D2E4' },
    D: nuit ? { fond: '#181B20', txt: '#E6F0F1', bt: '#6EB2B7', surBt: '#0F2A2E', vif: '#6EB2B7' } : { fond: '#FFFFFF', txt: '#103B49', bt: '#1A6F75', surBt: '#FFFFFF', vif: '#208A91' },
    F: { fond: '#5E3A28', txt: '#FFFFFF', bt: '#EBD6C1', surBt: '#5E3A28', vif: '#EBD6C1' }, G: { fond: nuit ? '#20242A' : '#1F2329', txt: '#FFFFFF', bt: '#DADDE2', surBt: '#1F2329', vif: '#DADDE2' }, H: { fond: '#81543D', txt: '#FFFFFF', bt: '#EBD6C1', surBt: '#5E3A28', vif: '#EBD6C1' },
  };
  const base = PAL[p.w === 'E' ? 'D' : p.w], P: Pal = plat ? { fond: '#00000000', txt: '#FFFFFF', bt: '#FFFFFF', surBt: '#FFFFFF', vif: '#FFFFFF' } : base, prive = p.w === 'D' ? [privacySensitive()] : [];

  // ---------- petites pièces ----------
  const t = (s: string, size: number, o: { gras?: boolean; op?: number; lignes?: number; c?: string; min?: number } = {}) => (
    <Text modifiers={[font({ size, weight: o.gras ? 'bold' : 'regular' }), foregroundStyle(o.c ?? P.txt), monospacedDigit(), lineLimit(o.lignes ?? 1), minimumScaleFactor(o.min ?? 0.7), opacity(o.op ?? 1)]}>{s}</Text>
  );
  const haut = (s: string) => <Text modifiers={[font({ size: 10.5, weight: 'bold' }), kerning(0.5), foregroundStyle(P.txt), lineLimit(1), minimumScaleFactor(0.8), opacity(0.85)]}>{s.toUpperCase()}</Text>;
  const symb = (n: string, size: number, c = P.txt) => <Image systemName={n as never} modifiers={[font({ size, weight: 'semibold' }), foregroundStyle(c), accessibilityHidden()]} />;
  const pilule = (s: string, o: { fleche?: boolean; doux?: boolean } = {}) => {
    const c = o.doux ? P.txt : P.surBt; // le voile du second bouton : blanc à 18 %
    return (
      <HStack spacing={5} modifiers={[padding({ horizontal: 11 }), frame({ height: 28 }), background(o.doux || plat ? '#FFFFFF2E' : P.bt, shapes.capsule())]}>
        {t(s, 12.5, { gras: true, c })}{o.fleche ? symb('arrow.up.right', 10, c) : null}
      </HStack>
    );
  };
  const lien = (u: string, enfant: React.ReactElement, phrase: string) => <Link destination={u} modifiers={[accessibilityLabel(phrase)]}>{enfant}</Link>;
  const geste = (target: string, f: () => Partial<Props>, enfant: React.ReactElement, phrase: string) => <Button target={target} onPress={f as never} modifiers={[buttonStyle('plain'), accessibilityLabel(phrase)]}>{enfant}</Button>;
  const barre = (v: number, c: string, large: number) => (
    <ZStack alignment="leading" modifiers={[frame({ width: large, height: 5 }), accessibilityHidden()]}>
      <Capsule modifiers={[foregroundStyle(P.txt), opacity(0.17), frame({ width: large, height: 5 })]} />
      {v > 0 ? <Capsule modifiers={[foregroundStyle(plat ? P.txt : c), frame({ width: Math.max(5, large * Math.min(1, v)), height: 5 })]} /> : null}
    </ZStack>
  );
  const MAC: Record<string, string> = nuit ? { P: '#8297F5', G: '#DDA24A', L: '#BC9AEC' } : { P: '#4F6BED', G: '#B87512', L: '#9B6BDF' };
  const macro = (l: string) => x(l === 'P' ? 'Protéines' : l === 'G' ? 'Glucides' : 'Lipides'); // son initiale change avec la langue : P G L, P C F…
  const macros = (large: number) => (
    <VStack spacing={2} modifiers={[...prive, accessibilityElement('ignore'), accessibilityLabel((p.mac ?? []).map(m => `${macro(m.l)} ${m.t.replace('/', ' / ')} g`).join(', '))]}>
      {(p.mac ?? []).map(m => <HStack key={m.l} spacing={4}><HStack modifiers={[frame({ width: 12, alignment: 'leading' })]}>{t(macro(m.l).slice(0, 1), 11, { gras: true })}</HStack>{barre(m.v, MAC[m.l], large)}<Spacer minLength={2} />{t(m.t, 11, { gras: true })}</HStack>)}
    </VStack>
  );
  const plein = (corps: React.ReactNode, o: { marge?: number } = {}) => (
    <VStack alignment="leading" spacing={0} modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }), padding({ all: o.marge ?? 13 }), containerBackground(plat ? '#00000000' : P.fond, 'widget'), widgetURL(p.u)]}>{corps}</VStack>
  );
  const anneau = (v: number, taille: number, c: string) => ( // l'anneau de l'iPhone fait 58 points : agrandi à la taille voulue
    <Gauge value={v} modifiers={[gaugeStyle('circularCapacity'), tint(c), frame({ width: 58, height: 58 }), scaleEffect(taille / 58), frame({ width: taille, height: taille }), accessibilityHidden()]} />
  );

  // ---------- écran verrouillé (une seule couleur, dessinée par l'iPhone) ----------
  if (fam === 'accessoryCircular') {
    const rond = (dedans: React.ReactNode, phrase: string, v?: number) => (
      <ZStack modifiers={[containerBackground('#00000000', 'widget'), widgetURL(p.u), accessibilityElement('ignore'), accessibilityLabel(phrase)]}>
        {v == null ? <AccessoryWidgetBackground /> : anneau(v, 58, '#FFFFFF')}<VStack spacing={-1} modifiers={[padding({ horizontal: 9 })]}>{dedans}</VStack>
      </ZStack>
    );
    if (p.vide) return rond(symb(p.vide.ico, 20), p.vide.t);
    if (p.w === 'D' && !env.configuration?.montrer) return rond(<>{t('– –', 15, { gras: true })}{t('kcal', 10)}</>, x('Calories cachées sur l’écran verrouillé'), 0);
    if (p.w === 'D') return rond(<VStack spacing={-1} modifiers={prive}>{t(p.n ?? '', 15, { gras: true, min: 0.6 })}{t('kcal', 10)}</VStack>, `${p.n} ${p.s}`, p.part ?? 0);
    if (p.w === 'E') return rond(<>{t(String(Math.round((p.eau ?? 0) / 10) / 100).replace('.', dec), 15, { gras: true })}{t('L', 10)}</>, `${p.eau ?? 0} ml ${x('d’eau aujourd’hui')}`);
    return rond(<>{t(p.n ?? '0', 16, { gras: true })}{t(x('sem.'), 10)}</>, `${p.n} ${p.s}, ${p.bas}`, p.part ?? 0);
  }
  if (ecran) {
    const s = p.seances?.[p.i ?? 0], L = s ? [x('Aujourd’hui'), s.n, s.s] : [x('Aujourd’hui'), p.vide?.t ?? '', p.vide?.s ?? ''];
    return <VStack alignment="leading" spacing={0} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' }), containerBackground('#00000000', 'widget'), widgetURL(p.u)]}>{t(L[0], 12)}{t(L[1], 16, { gras: true })}{t(L[2], 12)}</VStack>;
  }

  // ---------- rien à montrer : un mot utile, au plus un bouton ----------
  if (p.vide) {
    return plein(<>
      {symb(p.vide.ico, 19)}<Spacer minLength={6} />{t(p.vide.t, 15, { gras: true, lignes: 2, min: 0.8 })}{t(p.vide.s, 11.5, { op: 0.85, lignes: 2, min: 0.8 })}
      <Spacer minLength={6} />{p.vide.b ? pilule(p.vide.b) : <Spacer minLength={12} />}
    </>);
  }

  // ---------- A · Aujourd'hui ----------
  if (p.w === 'A') {
    const S = p.seances ?? [], i = (p.i ?? 0) % Math.max(1, S.length), s = S[i]; if (!s) return plein(t(x('Aujourd’hui'), 15, { gras: true }));
    const go = pilule(x('Commencer'), { fleche: true }), tete = <>{haut(x('Aujourd’hui'))}{t(s.n, 21, { gras: true, lignes: moyen ? 1 : 2, min: 0.65 })}{t(s.s, 11.5, { op: 0.85 })}</>;
    if (!moyen) return plein(<>{tete}<Spacer minLength={4} />{go}</>);
    return plein(
      <HStack alignment="top" spacing={14} modifiers={[frame({ maxHeight: Infinity })]}>
        <VStack alignment="leading" spacing={0} modifiers={[frame({ width: 124, alignment: 'leading' })]}>{tete}<Spacer minLength={4} />{lien(s.u, go, `${x('Commencer')} ${s.n}`)}</VStack>
        <VStack alignment="leading" spacing={3} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
          {s.ex.map((e, k) => <HStack key={k} spacing={6}>{t(e[0], 12.5, { min: 0.85 })}<Spacer minLength={4} />{e[1] ? t(e[1], 12.5, { gras: true }) : null}</HStack>)}
          {s.plus ? t(s.plus, 11.5, { op: 0.8 }) : null}<Spacer minLength={4} />
          {S.length > 1 ? geste('changer', () => ({ i: (i + 1) % S.length }), pilule(x('Changer'), { doux: true }), x('Changer de séance')) : null}
        </VStack>
      </HStack>,
    );
  }
  // ---------- B · Ma série ----------
  if (p.w === 'B') {
    const zero = p.n === '0', on = p.on ?? [];
    return plein(<>
      <HStack spacing={9}>{symb(zero ? 'flame' : 'flame.fill', 25, P.vif)}{t(p.n ?? '0', 33, { gras: true })}</HStack>{t(p.s ?? '', 11.5, { op: 0.9 })}<Spacer minLength={4} />
      <HStack spacing={3} modifiers={[accessibilityHidden()]}>
        {(p.mots?.jours ?? 'L M M J V S D').split(' ').map((j, k) => <HStack key={k} modifiers={[frame({ width: 15.8, height: 16 }), background(on[k] ? (plat ? '#FFFFFF66' : P.bt) : '#FFFFFF2E', shapes.roundedRectangle({ cornerRadius: 5 }))]}>{t(j, 9, { gras: true, c: on[k] ? P.surBt : P.txt })}</HStack>)}
      </HStack>
      <HStack modifiers={[padding({ top: 4 })]}>{t(p.bas ?? '', 11.5, { op: 0.9 })}</HStack>
    </>);
  }
  // ---------- C · Course ----------
  if (p.w === 'C') return plein(<>{haut(x('Course'))}{t(p.n ?? '0', 33, { gras: true })}{t(p.s ?? '', 11.5, { op: 0.9 })}<Spacer minLength={4} />{t(x('Dernière fois'), 11, { op: 0.8 })}{t(p.der ?? '', 11.5, { gras: true })}<Spacer minLength={4} />{pilule(x('Courir'))}</>);
  // ---------- D · Calories ----------
  if (p.w === 'D') {
    const phrase = `${p.n} ${p.s}`;
    if (!moyen) return plein(<>{haut(x('Calories'))}<VStack alignment="leading" spacing={0} modifiers={[...prive, accessibilityElement('ignore'), accessibilityLabel(phrase)]}>{t(p.n ?? '', 33, { gras: true })}{t(p.s ?? '', 11.5, { op: 0.85 })}</VStack><Spacer minLength={4} />{p.bouton ? pilule(p.bouton) : macros(52)}</>);
    return plein(
      <HStack spacing={18} modifiers={[frame({ maxHeight: Infinity })]}>
        <Overlay alignment="center">
          {anneau(p.part ?? 0, 116, P.vif)}
          <Overlay.Content><VStack spacing={0} modifiers={[...prive, frame({ width: 78 }), accessibilityElement('ignore'), accessibilityLabel(phrase)]}>{t(p.n ?? '', 24, { gras: true })}{t((p.s ?? '').replace('kcal ', ''), 11, { op: 0.85 })}</VStack></Overlay.Content>
        </Overlay>
        <VStack alignment="leading" spacing={4} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
          <HStack modifiers={prive}>{t(p.haut ?? '', 12.5)}</HStack>{macros(84)}{p.type ? t(p.type, 11.5, { op: 0.85 }) : null}<Spacer minLength={2} />{lien('muscu://ajout', pilule(x('+ Repas')), x('Ajouter un repas'))}
        </VStack>
      </HStack>,
    );
  }
  // ---------- E · Ajout rapide ----------
  if (p.w === 'E') {
    const eau = p.eau ?? 0, L = eau ? `${String(eau / 1000).replace('.', dec)} L` : '';
    const tuile = (ico: string, s: string, d?: string) => (
      <VStack spacing={3} modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity }), background(plat ? '#FFFFFF2E' : nuit ? '#262B32' : '#EDF4F5', shapes.roundedRectangle({ cornerRadius: 14 }))]}>
        {symb(ico, 18, plat ? P.txt : P.bt)}{t(s, 12, { gras: true })}{d ? t(d, 10.5, { op: 0.8 }) : null}
      </VStack>
    );
    const verre = geste('eau', () => ({ eau: eau + 250, q: [...(p.q ?? []), { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, at: Date.now() }] }), tuile('drop', '+ 250 ml', L), `${x('Ajouter un verre d’eau')}, 250 ml${eau ? ` (${L})` : ''}`);
    if (!moyen) return plein(<VStack spacing={7}>{tuile('fork.knife', x('Repas'))}{verre}</VStack>);
    return plein(<HStack spacing={7}>{lien('muscu://ajout/photo', tuile('camera', x('Photo')), x('Ajouter un repas en photo'))}{lien('muscu://scanner', tuile('barcode', x('Code')), x('Scanner un code-barres'))}{lien('muscu://ajout/voix', tuile('mic', x('Dire')), x('Dire ce que tu as mangé'))}{verre}</HStack>);
  }
  // ---------- F · Repas conseillé ----------
  if (p.w === 'F') {
    const R = p.repas ?? [], i = (p.i ?? 0) % Math.max(1, R.length), r = R[i]; if (!r) return plein(t(x('Repas conseillé'), 15, { gras: true }));
    return plein(<>
      {haut(p.quand ?? '')}{t(r.n, 17, { gras: true, lignes: 2, min: 0.8 })}{t(r.s, 11.5, { op: 0.85 })}
      {r.ok ? <HStack spacing={4} modifiers={[padding({ top: 3 })]}>{symb('checkmark', 10)}{t(x('Rentre dans ce qu’il te reste'), 11.5, { op: 0.9 })}</HStack> : null}<Spacer minLength={4} />
      <HStack spacing={6}>{lien('muscu://recettes', pilule(x('Voir'), { doux: true }), x('Voir les recettes'))}{R.length > 1 ? geste('autre', () => ({ i: (i + 1) % R.length }), pilule(x('Une autre'), { doux: true }), x('Une autre idée')) : null}</HStack>
    </>);
  }
  // ---------- G · Mes amis ----------
  if (p.w === 'G') {
    const L = p.l ?? [], C = ['#1A6F75', '#81543D', '#526889'];
    const rond = (n: string, k: number, d: number) => <HStack key={k} modifiers={[frame({ width: d, height: d }), background(plat ? '#FFFFFF2E' : C[k % 3], shapes.circle()), accessibilityHidden()]}>{t(n.slice(0, 1).toUpperCase(), d / 2.2, { gras: true })}</HStack>;
    if (!moyen) return plein(<><HStack spacing={3}>{L.map((x, k) => rond(x.a, k, 26))}</HStack><Spacer minLength={4} />{t(p.n ?? '', 14.5, { gras: true, lignes: 2, min: 0.8 })}{t(x('aujourd’hui'), 11.5, { op: 0.85 })}<Spacer minLength={4} />{pilule(x('Voir'))}</>);
    return plein(<>{haut(x('Mes amis'))}<VStack alignment="leading" spacing={8} modifiers={[padding({ top: 8 })]}>{L.map((x, k) => <HStack key={k} spacing={8}>{rond(x.a, k, 25)}{t(x.a, 13, { gras: true, min: 1 })}{t(x.b, 13, { op: 0.9, min: 1 })}<Spacer minLength={2} /></HStack>)}</VStack></>);
  }
  // ---------- H · Mon frigo ----------
  return plein(<>{haut(x('À finir vite'))}<VStack spacing={4} modifiers={[padding({ top: 5 })]}>{(p.l ?? []).map((x, k) => <HStack key={k} spacing={6}>{t(x.a, 12.5, { min: 0.85 })}<Spacer minLength={4} />{t(x.b, 12.5, { gras: true })}</HStack>)}</VStack><Spacer minLength={4} />{pilule(x('Idée de recette'))}</>);
}

// Avant la première ouverture de l'app, ou dans la galerie : un mot, jamais un faux chiffre
const debut = (w: W): Props => ({ w, u: 'muscu://accueil', vide: { ico: 'iphone', t: 'Ouvre l’app une fois', s: 'pour remplir ce widget' } });
const creer = (w: W) => createWidget(NOMS[w], DessinWidget as never, debut(w)) as unknown as Widget<Props>;
export const WIDGETS: Record<W, Widget<Props>> = { A: creer('A'), B: creer('B'), C: creer('C'), D: creer('D'), E: creer('E'), F: creer('F'), G: creer('G'), H: creer('H') };
