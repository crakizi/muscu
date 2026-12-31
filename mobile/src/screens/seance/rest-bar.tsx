import { useEffect, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Chrono } from '@/data/chrono';
import { Feel } from '@/data/feel';
import { tr } from '@/data/i18n';
import { Rest, useRest } from '@/data/rest';
import { countShown } from '@/data/sons';
import { type Look, relief } from '@/screens/seance/look';
import { font, space } from '@/theme';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Barre de repos EN GRAND (lot 1 du 28/12, maquettes 4 et 10), seulement dans l'écran de la séance : « Repos », le chrono en très
// gros, −15 s, +15 s, Passer, et dessous « Ensuite : <l'exercice de la prochaine ligne à faire> ». Le fond se vide avec le temps.
// À la fin : « C'est reparti ! » et OK, comme la pastille. Sur les autres onglets et séance réduite : la pastille (rest-pill.tsx),
// inchangée. Jamais en même temps que le chrono d'une série (chrono-pill.tsx prend la place). Lot 4 (30/12) : les trois points ouvrent
// « C'est pris ? » pour l'exercice d'après ; après « Faire plus tard », « … passe après » et « Annuler » sont ici, et le repos continue.
export function RestBar({ L, bottom, next, onHeight, onMenu, undo }: { L: Look; bottom: number; next: string | null; onHeight: (h: number) => void; onMenu?: () => void; undo?: { name: string; run: () => void } | null }) {
  const r = useRest(), ch = useSyncExternalStore(Chrono.subscribe, Chrono.snap, Chrono.snap);
  const shown = r.on && !ch.run && !ch.held;
  useEffect(() => { if (!shown) onHeight(0); }, [shown, onHeight]); // barre fermée : la liste et le message « Annuler » redescendent
  if (!shown) return null;
  const left = r.total ? Math.max(0, Math.min(1, r.left / r.total)) : 0;
  const fg = r.over ? L.surFait : L.reposTexte;
  // décompte 5-4-3-2-1 (Profil › Sons et vibrations, 19/12) : le chiffre grossit un instant à chaque seconde
  const cd = countShown(r.left, r.over, Feel.get());
  // la lueur du chrono (couleur « chronoLueur » : rose en sombre, rien en clair)
  const lueur = { textShadowColor: L.chronoLueur, textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 } };
  return (
    <View onLayout={e => onHeight(Math.round(e.nativeEvent.layout.height))} style={[s.wrap, r.over ? relief.reposFini(L) : relief.repos(L), { bottom }]} accessibilityLiveRegion="polite">
      <View style={s.clip} pointerEvents="none">{!r.over && <View style={[s.fill, { width: `${left * 100}%`, backgroundColor: L.reposPlein }]} />}</View>
      <View style={s.top}>
        <View style={s.clock}>
          <Text style={[s.lab, { color: fg }]}>{r.over ? 'C’est reparti !' : 'Repos'}</Text>
          {cd
            ? <Animated.Text key={r.left} entering={ZoomIn.duration(220)} style={[s.time, { color: fg }, !r.over && lueur]} accessibilityLabel={`Repos, ${r.left} secondes`}>{r.left}</Animated.Text>
            : <Text style={[s.time, { color: fg }, !r.over && lueur]} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="timer" accessibilityLabel={`Repos, ${r.left} secondes`}>{mmss(r.left)}</Text>}
        </View>
        {!r.over && <Pressable style={[s.btn, { backgroundColor: L.reposTouche }]} onPress={() => Rest.add(-15)} accessibilityRole="button" accessibilityLabel="Moins 15 secondes"><Text style={[s.btnTxt, { color: L.reposTexte }]} numberOfLines={1}>{'−15\u00a0s'}</Text></Pressable>}
        {!r.over && <Pressable style={[s.btn, { backgroundColor: L.reposTouche }]} onPress={() => Rest.add(15)} accessibilityRole="button" accessibilityLabel="Plus 15 secondes"><Text style={[s.btnTxt, { color: L.reposTexte }]} numberOfLines={1}>{'+15\u00a0s'}</Text></Pressable>}
        <Pressable style={[s.btn, r.over ? { backgroundColor: L.reposBoutonBas } : relief.reposBouton(L)]} onPress={() => Rest.stop()} accessibilityRole="button" accessibilityLabel={r.over ? 'Fermer' : 'Passer le repos'}>
          <Text style={[s.btnTxt, s.skipTxt, { color: L.surReposBouton }]} numberOfLines={1}>{r.over ? 'OK' : 'Passer'}</Text>
        </Pressable>
      </View>
      {!!next && (
        <View style={[s.next, { borderTopColor: L.reposTrait }]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[s.nextTxt, { color: fg }]} numberOfLines={1}>{tr('Ensuite :')} <Text style={s.nextName}>{next}</Text></Text>
            {!!undo && !r.over && <Text style={[s.pass, { color: fg }]} numberOfLines={1}>{tr(`${undo.name} passe après`)}</Text>}
          </View>
          {!r.over && (undo ? <Pressable onPress={undo.run} style={s.dots} hitSlop={6} accessibilityRole="button"><Text style={[s.nextTxt, s.nextName, { color: fg }]}>{tr('Annuler')}</Text></Pressable>
            : onMenu ? <Pressable onPress={onMenu} style={s.dots} hitSlop={6} accessibilityRole="button" accessibilityLabel={tr("C'est pris ?")}><Text style={[s.dotsT, { color: fg }]}>⋯</Text></Pressable> : null)}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space[3], right: space[3], borderRadius: 26, paddingHorizontal: space[4], paddingTop: space[3], paddingBottom: space[3] },
  clip: { ...StyleSheet.absoluteFill, borderRadius: 25, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  clock: { flex: 1, minWidth: 0 },
  lab: { fontSize: font.md, opacity: 0.85 },
  time: { fontSize: 56, fontWeight: '900', fontVariant: ['tabular-nums'], lineHeight: 60, letterSpacing: -1 },
  // boutons serrés : « −15 s » et « +15 s » tiennent sur une ligne, même sur un écran de 360 points de large
  btn: { borderRadius: 14, paddingHorizontal: space[2], minHeight: 52, minWidth: 52, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontSize: 15, fontWeight: '700' },
  skipTxt: { fontWeight: '800' },
  next: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: space[3], paddingTop: space[2], flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 44 },
  pass: { fontSize: font.sm, opacity: 0.85 }, dots: { minWidth: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, dotsT: { fontSize: 24, fontWeight: '800', lineHeight: 26 },
  nextTxt: { fontSize: font.md },
  nextName: { fontWeight: '800' },
});
