// Design system de l'app (même source que l'app web : docs/design-system.md, dev/src/theme.css).
// Choix de Vuthy : Nutrition Deep Ocean, Cuisine Warm Earth, Musculation Black Cherry, Progression Slate Blue,
// écrans communs neutres + accents par univers, couleurs affirmées (style C), formes façon Liftin'.
import { useColorScheme } from 'react-native';

export type Univers = 'commun' | 'nutrition' | 'cuisine' | 'muscu' | 'progression';

// 1. Primitives (valeurs d'origine des palettes, ne pas modifier)
export const palette = {
  ocean: { 900: '#103B49', 600: '#208A91', 200: '#BBD9DD', 50: '#EDF4F5', ink: '#172B36' },
  earth: { 900: '#81543D', 600: '#B77C55', 400: '#D4AB86', 200: '#EBD6C1', 50: '#F6EFE6' },
  slate: { 900: '#303E5C', 600: '#526889', 400: '#8296B5', 200: '#C6D2E4', 50: '#EDF0F6' },
  cherry: { 900: '#361923', 600: '#702D44', 400: '#A65C75', 200: '#DFC0CE', 50: '#F6EAF0' },
} as const;

// 2. Rôles par univers (deep = actions, accent = texte accentué ≥ 4,5:1, pastel = surfaces douces, wash = fond, hero = carte profonde)
type Roles = { deep: string; accent: string; mid: string; soft: string; pastel: string; wash: string; hero: string; onDeep: string;
  accentDk: string; actionDk: string; onActionDk: string; tintDk: string };
export const roles: Record<Univers, Roles> = {
  commun: { deep: '#1F2329', accent: '#1F2329', mid: '#4A515C', soft: '#8A919C', pastel: '#DADDE2', wash: '#F3F4F6', hero: '#1F2329', onDeep: '#FFFFFF',
    accentDk: '#E6E8EB', actionDk: '#E6E8EB', onActionDk: '#15181C', tintDk: '#16191E' },
  nutrition: { deep: palette.ocean[900], accent: '#1A6F75', mid: palette.ocean[600], soft: '#6EB2B7', pastel: palette.ocean[200], wash: palette.ocean[50], hero: palette.ocean[900], onDeep: '#FFFFFF',
    accentDk: '#6EB2B7', actionDk: palette.ocean[200], onActionDk: palette.ocean[900], tintDk: palette.ocean.ink },
  cuisine: { deep: palette.earth[900], accent: palette.earth[900], mid: palette.earth[600], soft: palette.earth[400], pastel: palette.earth[200], wash: palette.earth[50], hero: palette.earth[900], onDeep: '#FFFFFF',
    accentDk: palette.earth[400], actionDk: palette.earth[400], onActionDk: '#2B1A10', tintDk: '#2A1E17' },
  muscu: { deep: palette.cherry[600], accent: palette.cherry[600], mid: palette.cherry[600], soft: palette.cherry[400], pastel: palette.cherry[200], wash: palette.cherry[50], hero: palette.cherry[900], onDeep: '#FFFFFF',
    accentDk: palette.cherry[200], actionDk: palette.cherry[200], onActionDk: palette.cherry[900], tintDk: '#1F1216' },
  progression: { deep: palette.slate[900], accent: palette.slate[600], mid: palette.slate[600], soft: palette.slate[400], pastel: palette.slate[200], wash: palette.slate[50], hero: palette.slate[900], onDeep: '#FFFFFF',
    accentDk: palette.slate[400], actionDk: palette.slate[200], onActionDk: palette.slate[900], tintDk: '#1B2233' },
};

// warnInk : petit texte sur fond teinté ou ligne verte (« W » de l'échauffement), même mélange que le web (style.css, .svnum.k-w)
// Couleurs fonctionnelles (identiques dans tous les univers ; jamais l'info par la couleur seule)
export const fn = {
  light: { ok: '#2E7D4F', err: '#C8372D', warn: '#9A5B00', warnFill: '#E9A23B', warnInk: '#794A07', info: '#2F5FB3', record: '#A0710A', p: '#4F6BED', c: '#B87512', f: '#9B6BDF', fib: '#3F8A5D', musc: '#C8553D' },
  dark: { ok: '#6CC495', err: '#F2867C', warn: '#F0B44C', warnFill: '#F0B44C', warnInk: '#EFC275', info: '#8DB2F0', record: '#E8C15A', p: '#8EA2F5', c: '#E9A23B', f: '#B99AEE', fib: '#6CC495', musc: '#EE8A70' },
} as const;

// Fondations communes (formes façon Liftin')
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const font = { xs: 12, sm: 13, md: 16, lg: 17, xl: 22, xxl: 28 } as const;

// 3. Jetons sémantiques pour un univers et un mode
export function tokens(u: Univers, dark: boolean) {
  const r = roles[u];
  return dark
    ? { page: '#0F1114', card: '#181B20', sunken: '#262A31', line: '#2C313A', text: '#ECEEF1', muted: '#9AA1AC',
        action: r.actionDk, onAction: r.onActionDk, accent: r.accentDk, soft: r.tintDk, hero: '#2A2F38', onHero: '#ECEEF1', fn: fn.dark, roles: r }
    : { page: r.wash, card: '#FFFFFF', sunken: '#EEEFF1', line: '#E2E4E8', text: '#16181D', muted: '#5F6670',
        action: r.deep, onAction: r.onDeep, accent: r.accent, soft: r.pastel, hero: r.hero, onHero: '#FFFFFF', fn: fn.light, roles: r };
}
export type Tokens = ReturnType<typeof tokens>;

export function useTokens(u: Univers = 'commun') {
  const dark = useColorScheme() === 'dark';
  return tokens(u, dark);
}
