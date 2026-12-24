import * as Notifications from 'expo-notifications';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useWebVersion } from '@/data/bridge';
import { clock, SPORTS } from '@/data/minuteur';
import { Mn, mnTap, useMn, useMnView } from '@/data/minuteur-run';
import { openMinuteur } from '@/screens/minuteur/entry';
import { Sym } from '@/screens/minuteur/ui';
import { usePadH } from '@/screens/seance/numpad';
import { font, radius, space, type Tokens } from '@/theme';

// Minuteur effort / repos réduit : même barre, même place que le repos et le chrono d'une série (un seul des trois à la fois), sur tous
// les onglets. En marche : le temps, Pause et « Voir ». Fini : « HIIT terminé », puis la barre part toute seule (minuteur-run.ts).
export const useMnPill = () => { const s = useMn(); return !!s.run && !s.shown; };
export function MnPill({ t, bottom }: { t: Tokens; bottom: number }) {
  const s = useMn(), v = useMnView(), ph = usePadH();
  if (!s.run) return null;
  const lab = SPORTS[s.run.cfg.sport].label, over = s.run.over, today = over != null && new Date(over).toDateString() === new Date(s.at).toDateString();
  const sub = v ? `${lab} · ${v.k === 'prep' ? 'prêt ?' : `${v.k === 'work' ? 'effort' : 'repos'} ${v.lap} sur ${v.laps}`}` : today ? 'Noté aujourd’hui' : 'Noté';
  return (
    <View style={[p.wrap, { bottom: bottom + (ph ? ph - space[1] : 0), backgroundColor: t.roles.hero }]}>
      <View style={p.grow}>
        <Text style={p.lab} numberOfLines={1}>{sub}</Text>
        {v ? <Text style={p.time} accessibilityRole="timer">{v.left < 60 ? `${v.left} s` : clock(v.left)}</Text> : <Text style={p.done} numberOfLines={1}>{lab} terminé</Text>}
      </View>
      {v && (
        <Pressable style={p.btn} onPress={() => { mnTap(); if (v.paused) Mn.resume(); else Mn.pause(); }} accessibilityRole="button" accessibilityLabel={v.paused ? 'Reprendre' : 'Pause'}>
          <Sym name={v.paused ? 'play.fill' : 'pause.fill'} size={20} color="#fff" alt={v.paused ? '▶' : '❙❙'} />
        </Pressable>
      )}
      <Pressable style={[p.btn, p.main]} onPress={openMinuteur} accessibilityRole="button" accessibilityLabel="Voir le minuteur"><Text style={[p.btnT, { color: t.roles.hero }]}>Voir</Text></Pressable>
    </View>
  );
}

// Posé une fois pour toute l'app (app/index.tsx) : réglages et activité échangés avec l'app web, écran allumé, notification touchée
export function MinuteurSync() {
  const ver = useWebVersion(), s = useMn(), awake = !!s.run && s.run.over == null && s.awake;
  useEffect(() => { if (ver) void Mn.sync(); }, [ver]);
  useEffect(() => { if (!awake) return; activateKeepAwakeAsync('minuteur').catch(() => {}); return () => { deactivateKeepAwake('minuteur').catch(() => {}); }; }, [awake]);
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(r => { if (r.notification.request.content.data?.kind === 'minuteur') Mn.see(openMinuteur); });
    return () => sub.remove();
  }, []);
  return null;
}

const p = StyleSheet.create({
  wrap: { position: 'absolute', left: space[3], right: space[3], borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[3],
    shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  grow: { flex: 1 }, lab: { color: '#ffffffcc', fontSize: font.sm },
  time: { color: '#fff', fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 38 }, done: { color: '#fff', fontSize: font.lg, fontWeight: '800', lineHeight: 26 },
  btn: { backgroundColor: '#ffffff26', borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: space[2], minHeight: 46, minWidth: 52, alignItems: 'center', justifyContent: 'center' },
  main: { backgroundColor: '#fff' }, btnT: { fontSize: font.md, fontWeight: '700' },
});
