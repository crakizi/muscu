import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { call, openMnWeb } from '@/data/bridge';
import { Haptics } from '@/data/feel';
import { type Cfg, clean, clock, durTxt, LIM, nudge, type NumKey, parse, type Sport, SPORTS, totalSec, valTxt } from '@/data/minuteur';
import type { MnSes } from '@/data/minuteur-inject';
import { Head, Main, mnColors, Round } from '@/screens/minuteur/ui';
import { useTokens } from '@/theme';

const ROWS: [NumKey, string][] = [['work', 'Effort'], ['rest', 'Repos'], ['laps', 'Tours'], ['prep', 'Préparation']];

const close = () => { if (router.canGoBack()) router.back(); };
const tmOf = (c: Cfg) => ({ sport: c.sport, work: c.work, rest: c.rest, laps: c.laps, prep: c.prep });

// Réglage d'une séance avec minuteur (planche 2, validée telle quelle par Vuthy le 24/12), ouvert par « Régler » dans l'aperçu : le type,
// 4 lignes − / +, les exercices. Toucher une valeur permet de l'écrire (« 45 », « 1:30 »). Enregistré dans le programme par l'app web ;
// le nom et la liste des exercices se changent dans la page web, comme pour les autres séances.
export function MinuteurSet({ name }: { name: string }) {
  const t = useTokens('muscu'), dark = useColorScheme() === 'dark', ins = useSafeAreaInsets(), c = mnColors(t, dark, null);
  const [base, setBase] = useState<Cfg | null>(null), [mine, setMine] = useState<Cfg | null>(null), [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<{ k: NumKey; txt: string } | null>(null), live = useRef<NumKey | null>(null); // live : champ ouvert ; sa valeur n'est prise qu'une fois (OK, puis perte du clavier)
  useEffect(() => { let on = true; call<MnSes | null>('mnSes', name).then(x => { if (!on) return; if (x) setBase(x.cfg); else close(); }).catch(close); return () => { on = false; }; }, [name]);
  const cfg = mine ?? base;
  if (!cfg) return <View style={[e.page, e.wait, { backgroundColor: t.page }]}><ActivityIndicator /></View>;
  const low = (k: NumKey) => (k === 'laps' ? Math.max(1, cfg.ex.length) : LIM[k][0]); // jamais moins de tours que d'exercices
  const fix = (o: Cfg): Cfg => { const x = clean({ ...o, name }); return { ...x, laps: Math.max(x.laps, x.ex.length) }; };
  const done = (): Cfg => { if (!edit || live.current !== edit.k) return cfg; live.current = null; const n = edit.k === 'laps' ? parseInt(edit.txt, 10) : parse(edit.txt); setEdit(null); if (n == null || isNaN(n)) return cfg; const o = fix({ ...cfg, [edit.k]: n }); setMine(o); return o; };
  const step = (k: NumKey, d: 1 | -1) => { Haptics.selectionAsync(); const o = done(); setMine(fix({ ...o, [k]: nudge(k, o[k], d) })); };
  // enregistrer, puis fermer ou passer à la liste des exercices ; si l'app web refuse, on reste ici avec ce qui est réglé
  const save = (then: () => void) => { const o = done(); if (busy) return; if (JSON.stringify(tmOf(o)) === JSON.stringify(base && tmOf(base))) { then(); return; } setBusy(true);
    const ko = () => { setBusy(false); Alert.alert('Réglage pas enregistré', 'Réessaie dans un instant.'); };
    call<boolean>('mnSave', name, tmOf(o)).then(ok => { if (ok) then(); else ko(); }).catch(ko); };
  return (
    <View style={[e.page, { backgroundColor: t.page, paddingTop: ins.top + 8, paddingBottom: Math.max(16, ins.bottom + 8) }]}>
      <Head c={c} title={name} left={<Round c={c} name="xmark" alt="✕" label="Annuler" onPress={close} />} />
      <ScrollView contentContainerStyle={e.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={e.grid} accessibilityRole="radiogroup">
          {(Object.keys(SPORTS) as Sport[]).map(k => { const on = k === cfg.sport; return (
            <Pressable key={k} onPress={() => { Haptics.selectionAsync(); live.current = null; setEdit(null); setMine(fix({ ...clean({ sport: k }), ex: cfg.ex })); }} style={[e.sport, { backgroundColor: on ? c.ac : t.card }]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
              <Text style={[e.sportT, { color: on ? c.onAc : t.text }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{SPORTS[k].label}</Text>
            </Pressable>); })}
        </View>
        <View style={[e.card, { backgroundColor: t.card }]}>
          {ROWS.map(([k, l], i) => { const v = cfg[k], txt = k === 'laps' ? String(v) : valTxt(v); return (
            <View key={k} style={[e.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }]}>
              <Text style={[e.rowT, { color: t.text }]} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{l}</Text>
              <Round c={c} name="minus" alt="−" label={`${l} : moins`} disabled={v <= low(k)} onPress={() => step(k, -1)} />
              {edit?.k === k
                ? <TextInput style={[e.val, e.input, { color: t.text, borderColor: c.ac }]} value={edit.txt} onChangeText={x => setEdit({ k, txt: x })} onSubmitEditing={done} onBlur={done} autoFocus selectTextOnFocus keyboardType="numbers-and-punctuation" returnKeyType="done" maxLength={6} accessibilityLabel={l} maxFontSizeMultiplier={1.1} />
                : <Pressable onPress={() => { done(); live.current = k; setEdit({ k, txt: k === 'laps' || v < 60 ? String(v) : clock(v) }); }} style={e.valBox} accessibilityRole="button" accessibilityLabel={`${l} : ${txt}. Toucher pour écrire`}><Text style={[e.val, { color: t.text }]} maxFontSizeMultiplier={1.1}>{txt}</Text></Pressable>}
              <Round c={c} name="plus" alt="+" label={`${l} : plus`} disabled={v >= LIM[k][1]} onPress={() => step(k, 1)} />
            </View>); })}
        </View>
        <Pressable onPress={() => { Haptics.selectionAsync(); save(() => { router.dismissAll(); openMnWeb(name, true); }); }} style={[e.card, e.exl, { backgroundColor: t.card }]} accessibilityRole="button">
          <View style={e.grow}><Text style={[e.rowT, { color: t.text }]}>Exercices</Text><Text style={[e.sub, { color: t.muted }]} numberOfLines={1}>{cfg.ex.length ? cfg.ex.join(', ') : 'à choisir, dans l’ordre'}</Text></View>
          <Text style={[e.count, { color: t.muted }]}>{cfg.ex.length || ''} ›</Text>
        </Pressable>
      </ScrollView>
      <View style={e.foot}>
        <Text style={[e.dur, { color: t.muted }]}>Durée : <Text style={{ color: t.text, fontWeight: '700' }}>{durTxt(totalSec(cfg))}</Text></Text>
        <Main c={c} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); save(close); }}>Enregistrer</Main>
      </View>
    </View>
  );
}

const e = StyleSheet.create({
  page: { flex: 1 }, body: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12, gap: 14 }, grow: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, sport: { flexBasis: '30%', flexGrow: 1, minHeight: 46, borderRadius: 16, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' }, sportT: { fontSize: 17, fontWeight: '700' },
  card: { borderRadius: 22, borderCurve: 'continuous', paddingHorizontal: 16 }, row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 8 }, rowT: { flex: 1, fontSize: 18, fontWeight: '700' },
  valBox: { minWidth: 82, minHeight: 46, justifyContent: 'center' }, val: { minWidth: 82, fontSize: 25, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] }, input: { minHeight: 46, borderWidth: 2, borderRadius: 12, padding: 0 },
  exl: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }, sub: { fontSize: 14, marginTop: 2 }, count: { fontSize: 18, fontWeight: '700' },
  foot: { paddingHorizontal: 18, paddingTop: 8 }, dur: { fontSize: 17, textAlign: 'center', marginBottom: 12 },
  wait: { alignItems: 'center', justifyContent: 'center' },
});
