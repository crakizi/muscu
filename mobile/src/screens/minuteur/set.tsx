import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Haptics } from '@/data/feel';
import { type Cfg, clean, clock, durTxt, LIM, nudge, type NumKey, parse, type Sport, SPORTS, totalSec, valTxt } from '@/data/minuteur';
import { Mn, useMn } from '@/data/minuteur-run';
import { Head, Main, type MnColors, mnColors, Round, Sym } from '@/screens/minuteur/ui';
import { type Tokens, useTokens } from '@/theme';

const ROWS: [NumKey, string][] = [['work', 'Effort'], ['rest', 'Repos'], ['laps', 'Tours'], ['prep', 'Préparation']];

// Réglage (planche 2, validé tel quel par Vuthy le 24/12) : le sport, 4 lignes − / +, les exercices (facultatif), Démarrer.
// Toucher une valeur permet de l'écrire (« 45 », « 1:30 »). Le dernier réglage de chaque sport est gardé.
export function MinuteurSet() {
  const t = useTokens('muscu'), dark = useColorScheme() === 'dark', ins = useSafeAreaInsets(), c = mnColors(t, dark, null), { doc } = useMn();
  const [mine, setMine] = useState<Cfg | null>(null), cfg = mine ?? Mn.cfgOf(doc.last); // rien touché : suit les réglages gardés, même s'ils arrivent après
  const [edit, setEdit] = useState<{ k: NumKey; txt: string } | null>(null), [list, setList] = useState(false), live = useRef<NumKey | null>(null); // live : champ ouvert ; sa valeur n'est prise qu'une fois (OK, puis perte du clavier)
  const done = (): Cfg => { if (!edit || live.current !== edit.k) return cfg; live.current = null; const n = edit.k === 'laps' ? parseInt(edit.txt, 10) : parse(edit.txt); setEdit(null); if (n == null || isNaN(n)) return cfg; const o = clean({ ...cfg, [edit.k]: n }); setMine(o); return o; };
  const step = (k: NumKey, d: 1 | -1) => { Haptics.selectionAsync(); const o = done(); setMine({ ...o, [k]: nudge(k, o[k], d) }); };
  if (list) return <Exercises t={t} c={c} ex={cfg.ex} set={ex => setMine(clean({ ...cfg, ex }))} close={() => setList(false)} />;
  return (
    <View style={[e.page, { backgroundColor: t.page, paddingTop: ins.top + 8, paddingBottom: Math.max(16, ins.bottom + 8) }]}>
      <Head c={c} title="Minuteur" left={<Round c={c} name="xmark" alt="✕" label="Fermer" onPress={() => { if (router.canGoBack()) router.back(); }} />} />
      <ScrollView contentContainerStyle={e.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={e.grid} accessibilityRole="radiogroup">
          {(Object.keys(SPORTS) as Sport[]).map(k => { const on = k === cfg.sport; return (
            <Pressable key={k} onPress={() => { Haptics.selectionAsync(); live.current = null; setEdit(null); setMine(Mn.cfgOf(k)); }} style={[e.sport, { backgroundColor: on ? c.ac : t.card }]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
              <Text style={[e.sportT, { color: on ? c.onAc : t.text }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{SPORTS[k].label}</Text>
            </Pressable>); })}
        </View>
        <View style={[e.card, { backgroundColor: t.card }]}>
          {ROWS.map(([k, l], i) => { const v = cfg[k], txt = k === 'laps' ? String(v) : valTxt(v); return (
            <View key={k} style={[e.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }]}>
              <Text style={[e.rowT, { color: t.text }]} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{l}</Text>
              <Round c={c} name="minus" alt="−" label={`${l} : moins`} disabled={v <= LIM[k][0]} onPress={() => step(k, -1)} />
              {edit?.k === k
                ? <TextInput style={[e.val, e.input, { color: t.text, borderColor: c.ac }]} value={edit.txt} onChangeText={x => setEdit({ k, txt: x })} onSubmitEditing={done} onBlur={done} autoFocus selectTextOnFocus keyboardType="numbers-and-punctuation" returnKeyType="done" maxLength={6} accessibilityLabel={l} maxFontSizeMultiplier={1.1} />
                : <Pressable onPress={() => { done(); live.current = k; setEdit({ k, txt: k === 'laps' || v < 60 ? String(v) : clock(v) }); }} style={e.valBox} accessibilityRole="button" accessibilityLabel={`${l} : ${txt}. Toucher pour écrire`}><Text style={[e.val, { color: t.text }]} maxFontSizeMultiplier={1.1}>{txt}</Text></Pressable>}
              <Round c={c} name="plus" alt="+" label={`${l} : plus`} disabled={v >= LIM[k][1]} onPress={() => step(k, 1)} />
            </View>); })}
        </View>
        <Pressable onPress={() => { Haptics.selectionAsync(); done(); setList(true); }} style={[e.card, e.exl, { backgroundColor: t.card }]} accessibilityRole="button">
          <View style={e.grow}><Text style={[e.rowT, { color: t.text }]}>Exercices</Text><Text style={[e.sub, { color: t.muted }]} numberOfLines={1}>{cfg.ex.length ? cfg.ex.join(', ') : 'facultatif : la voix les annonce'}</Text></View>
          <Text style={[e.count, { color: t.muted }]}>{cfg.ex.length || ''} ›</Text>
        </Pressable>
      </ScrollView>
      <View style={e.foot}>
        <Text style={[e.dur, { color: t.muted }]}>Durée : <Text style={{ color: t.text, fontWeight: '700' }}>{durTxt(totalSec(cfg))}</Text></Text>
        <Main c={c} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); Mn.start(done()); }}>Démarrer</Main>
      </View>
    </View>
  );
}

// Liste d'exercices : un par tour, dans l'ordre ; noms de la bibliothèque proposés pendant qu'on écrit
function Exercises({ t, c, ex, set, close }: { t: Tokens; c: MnColors; ex: string[]; set: (l: string[]) => void; close: () => void }) {
  const ins = useSafeAreaInsets(), [q, setQ] = useState(''), [sug, setSug] = useState<string[]>([]), input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const add = (n: string) => { if (n.trim()) { Haptics.selectionAsync(); set([...ex, n]); } setQ(''); setSug([]); input.current?.focus(); };
  useEffect(() => { let live = true; if (q.trim().length < 2) return; const to = setTimeout(() => { void Mn.sug(q, ex).then(l => { if (live) setSug(l); }); }, 150); return () => { live = false; clearTimeout(to); }; }, [q, ex]);
  const back = () => { if (q.trim()) set([...ex, q]); close(); };
  return (
    <View style={[e.page, { backgroundColor: t.page, paddingTop: ins.top + 8, paddingBottom: Math.max(16, ins.bottom + 8) }]}>
      <Head c={c} title="Exercices" left={<Round c={c} name="chevron.left" alt="‹" label="Retour au réglage" onPress={back} />} />
      <ScrollView contentContainerStyle={e.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Text style={[e.help, { color: t.muted }]}>Un exercice par tour, dans cet ordre. S’il y a plus de tours, la liste recommence.</Text>
        <View style={e.add}>
          <TextInput ref={input} style={[e.name, { backgroundColor: t.card, color: t.text }]} value={q} onChangeText={x => { setQ(x); if (x.trim().length < 2) setSug([]); }} onSubmitEditing={() => add(q)} submitBehavior="submit" maxLength={40} returnKeyType="done"
            placeholder="Burpees, gainage…" placeholderTextColor={t.muted} accessibilityLabel="Nom de l’exercice" maxFontSizeMultiplier={1.3} />
          <Pressable onPress={() => add(q)} style={[e.addB, { backgroundColor: c.ac }]} accessibilityRole="button"><Text style={[e.addT, { color: c.onAc }]} maxFontSizeMultiplier={1.2}>Ajouter</Text></Pressable>
        </View>
        {!!sug.length && <View style={e.sugs}>{sug.map(n => <Pressable key={n} onPress={() => add(n)} style={[e.sug, { backgroundColor: c.soft }]} accessibilityRole="button"><Text style={[e.sugT, { color: t.text }]}>+ {n}</Text></Pressable>)}</View>}
        {ex.length ? (
          <View style={[e.card, { backgroundColor: t.card }]}>
            {ex.map((n, i) => (
              <View key={`${i}-${n}`} style={[e.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }]}>
                <Text style={[e.rank, { color: t.muted }]}>{i + 1}</Text><Text style={[e.exT, { color: t.text }]}>{n}</Text>
                <Pressable onPress={() => { Haptics.selectionAsync(); set(ex.filter((_, j) => j !== i)); }} style={[e.del, { backgroundColor: c.soft }]} accessibilityRole="button" accessibilityLabel={`Retirer ${n}`}><Sym name="xmark" size={15} color={t.text} alt="✕" /></Pressable>
              </View>))}
          </View>
        ) : <Text style={[e.help, { color: t.muted }]}>Sans exercice, l’écran montre seulement « Effort » et « Repos ».</Text>}
      </ScrollView>
      <View style={e.foot}><Main c={c} onPress={back}>OK</Main></View>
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
  help: { fontSize: 14 }, add: { flexDirection: 'row', gap: 8 }, name: { flex: 1, minHeight: 50, borderRadius: 14, paddingHorizontal: 14, fontSize: 17 }, addB: { minHeight: 50, borderRadius: 14, paddingHorizontal: 16, justifyContent: 'center' }, addT: { fontSize: 17, fontWeight: '700' },
  sugs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, sug: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, justifyContent: 'center' }, sugT: { fontSize: 15, fontWeight: '600' },
  rank: { width: 24, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }, exT: { flex: 1, fontSize: 17, fontWeight: '600', paddingVertical: 8 }, del: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
