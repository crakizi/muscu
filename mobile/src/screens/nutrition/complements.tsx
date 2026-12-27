import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { call, useWebVersion } from '@/data/bridge';
import { SU_MULTS, suDoseIn, suHeadSub, suMultOn, suSmall, type SuCreat, type SuDay, type SuPatch, type SuState } from '@/data/complements';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

// Compléments (Nutrition, nuit du 19/12, décision de Vuthy : Q56 A · Q57 B modifié · rappel créatine) : écrans natifs.
// Journal : « 💊 Mes compléments » + un seul bouton « Tout pris ✓ » ; le détail replié s'ouvre et chaque case reste modifiable ;
// tout pris : la ligne devient petite « 💊 Compléments ✓ ». Profil nutrition : carte « Compléments PRO ». Page Séance : carte créatine.
// Calculs, textes et écriture : ceux du web (complements.js, par le pont). Aucun conseil de dose.
const fail = () => Alert.alert('Pas enregistré', 'Réessaie dans un instant.');

// ---------- journal ----------
export function SuLine({ d, t }: { d: SuDay; t: Tokens }) {
  const [open, setOpen] = useState(false);
  const tick = (id: string, on: boolean, m = 1) => { Haptics.selectionAsync(); call<boolean>('suTick', d.k, id, on, m).catch(fail); };
  const all = () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setOpen(false); call<boolean>('suAll', d.k).catch(fail); };
  const toggle = () => { Haptics.selectionAsync(); setOpen(o => !o); };
  if (suSmall(d, open)) return (
    <Pressable onPress={toggle} style={[st.small, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="button" accessibilityState={{ expanded: false }} accessibilityLabel={`${d.doneTitle}. Ouvrir le détail`}>
      <Text style={[st.smallTxt, { color: t.muted }]}>💊 {d.doneTitle}</Text>
      <Text style={{ color: t.muted }}>›</Text>
    </Pressable>
  );
  return (
    <View style={[st.card, { backgroundColor: t.card }]}>
      <View style={st.head}>
        <Pressable onPress={toggle} style={{ flex: 1 }} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${d.title} : ${suHeadSub(d)}`}>
          <Text style={[st.title, { color: t.text }]}>💊 {d.title}</Text>
          <Text style={[st.sub, { color: t.muted }]} numberOfLines={1}>{suHeadSub(d)} {open ? '⌃' : '›'}</Text>
        </Pressable>
        {d.all
          ? <Text style={[st.ok, { color: t.accent }]} accessibilityLabel="Tout est pris">✓</Text>
          : <Pressable onPress={all} style={[st.allBtn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[st.allTxt, { color: t.onAction }]}>{d.allBtn}</Text></Pressable>}
      </View>
      {open && (
        <View style={[st.items, { borderTopColor: t.line }]}>
          {d.items.map((x, i) => (
            <View key={x.id} style={[i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }]}>
              <Pressable onPress={() => tick(x.id, !x.done)} style={st.row} accessibilityRole="checkbox" accessibilityState={{ checked: x.done }} accessibilityLabel={`${x.name}${x.sub ? `, ${x.sub}` : ''}`}>
                <View style={[st.box, x.done ? { backgroundColor: t.action, borderColor: t.action } : { borderColor: t.muted }]}>{x.done && <Text style={[st.check, { color: t.onAction }]}>✓</Text>}</View>
                <Text style={[st.name, { color: t.text }]}>{x.name}{!!x.sub && <Text style={[st.sub, { color: t.muted }]}>  {x.sub}</Text>}</Text>
              </Pressable>
              {x.kind === 'whey' && (
                <View style={st.mults}>
                  {SU_MULTS.map(([m, l]) => { const on = suMultOn(x, m); return (
                    <Pressable key={m} onPress={() => tick(x.id, true, m)} style={[st.chip, { backgroundColor: on ? t.action : t.sunken }]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Whey : ${l}`}>
                      <Text style={[st.chipTxt, { color: on ? t.onAction : t.text }]}>{l}</Text>
                    </Pressable>); })}
                </View>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ---------- Profil nutrition : « Compléments PRO » (seulement avec « Pro (essai) ») ----------
export function SuProfileCard({ t }: { t: Tokens }) {
  const v = useWebVersion();
  const [s, setS] = useState<SuState | null>(null);
  const [n, setN] = useState(0);
  const [edit, setEdit] = useState<string | null>(null);
  const [add, setAdd] = useState(false);
  useEffect(() => { let live = true; call<SuState | null>('suState').then(d => { if (live) setS(d || null); }).catch(() => {}); return () => { live = false; }; }, [v, n]);
  if (!s || !s.pro) return null;
  const save = (p: SuPatch) => { Haptics.selectionAsync(); call<boolean>('suSave', p).then(ok => { if (!ok) throw new Error(); setN(x => x + 1); }).catch(fail); };
  return (
    <View style={[st.pcard, { backgroundColor: t.card }]}>
      <View style={st.ph}><Text style={[st.h, { color: t.text }]}>Compléments</Text><View style={[st.pro, { backgroundColor: t.action }]}><Text style={[st.proTxt, { color: t.onAction }]}>PRO</Text></View></View>
      {/* toute la ligne est l'interrupteur (comme la carte Cuisson : l'interrupteur seul ne recevait pas le toucher dans cette feuille) */}
      <Pressable onPress={() => save({ on: !s.on })} style={st.swRow} accessibilityRole="switch" accessibilityState={{ checked: s.on }}>
        <Text style={[st.swLab, { color: t.text }]}>Suivre mes compléments</Text>
        <View pointerEvents="none"><Switch value={s.on} trackColor={{ true: t.accent }} /></View>
      </Pressable>
      {!s.on ? <Text style={[st.note, { color: t.muted }]}>Une ligne dans le journal pour cocher ce que tu prends chaque jour. La whey compte dans tes protéines.</Text> : (
        <>
          {s.list.map(it => { const op = edit === it.id; return (
            <View key={it.id} style={[st.prow, { borderTopColor: t.line }]}>
              <Pressable onPress={() => { Haptics.selectionAsync(); setEdit(op ? null : it.id); }} style={st.prowHead} accessibilityRole="button" accessibilityState={{ expanded: op }}>
                <View style={{ flex: 1 }}><Text style={[st.pname, { color: t.text }]}>{it.name}</Text><Text style={[st.sub, { color: t.muted }]}>{it.sub}</Text></View>
                <Text style={{ color: t.muted, fontSize: 18 }}>{op ? '⌃' : '›'}</Text>
              </Pressable>
              {op && (
                <View style={{ paddingBottom: space[3], gap: space[2] }}>
                  {it.dose != null && (<>
                    <Text style={[st.sub, { color: t.muted }]}>Dose (g){it.kind === 'whey' ? ' · = 1 dose, ½ ou ×2 dans le journal' : ''}</Text>
                    <TextInput defaultValue={String(it.dose).replace('.', ',')} keyboardType="decimal-pad" returnKeyType="done" style={[st.input, { backgroundColor: t.sunken, color: t.text }]} accessibilityLabel={`Dose de ${it.name} en grammes`}
                      onEndEditing={e => { const d = suDoseIn(e.nativeEvent.text); if (d != null && d !== it.dose) save({ id: it.id, dose: d }); }} />
                  </>)}
                  {it.remind != null && (
                    <Pressable onPress={() => save({ id: it.id, remind: !it.remind })} style={st.swRow} accessibilityRole="switch" accessibilityState={{ checked: it.remind }}>
                      <Text style={[st.swLab, { color: t.text }]}>Me le rappeler après la séance</Text>
                      <View pointerEvents="none"><Switch value={it.remind} trackColor={{ true: t.accent }} /></View>
                    </Pressable>
                  )}
                  <Pressable onPress={() => { setEdit(null); save({ del: it.id }); }} hitSlop={8} accessibilityRole="button"><Text style={[st.link, { color: t.accent }]}>Retirer de ma liste</Text></Pressable>
                </View>
              )}
            </View>); })}
          {add ? (
            <View style={{ gap: space[2], marginTop: space[2] }}>
              <View style={st.chips}>
                {s.ex.map(x => (
                  <Pressable key={x.kind} onPress={() => { setAdd(false); save({ add: x.kind }); }} style={[st.chip, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel={`Ajouter ${x.name}`}>
                    <Text style={[st.chipTxt, { color: t.text }]}>＋ {x.name}</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput placeholder="Autre (ex : zinc)" placeholderTextColor={t.muted} returnKeyType="done" maxLength={40} style={[st.input, { backgroundColor: t.sunken, color: t.text }]} accessibilityLabel="Autre complément"
                onSubmitEditing={e => { const x = e.nativeEvent.text.trim(); if (x) { setAdd(false); save({ add: 'autre', name: x }); } }} />
            </View>
          ) : (
            <Pressable onPress={() => { Haptics.selectionAsync(); setAdd(true); }} hitSlop={8} style={{ marginTop: space[3] }} accessibilityRole="button"><Text style={[st.link, { color: t.accent }]}>＋ Ajouter un complément</Text></Pressable>
          )}
          <Text style={[st.note, { color: t.muted }]}>{s.note} La whey cochée compte dans tes protéines ; le reste compte 0 kcal.</Text>
        </>
      )}
    </View>
  );
}

// ---------- page Séance : « 💊 Créatine prise aujourd'hui ? » après une séance terminée aujourd'hui ----------
export function CreatCard({ c }: { c: SuCreat }) {
  const t = useTokens('nutrition');
  const [busy, setBusy] = useState(false);
  const go = (a: 'ok' | 'later') => {
    if (busy) return; setBusy(true);
    if (a === 'ok') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); else Haptics.selectionAsync();
    call<boolean>('suCreat', a).catch(fail).finally(() => setBusy(false));
  };
  return (
    <View style={[st.creat, { backgroundColor: t.card, borderColor: t.soft }]}>
      <Text style={[st.title, { color: t.text }]}>{c.title}</Text>
      <View style={st.btns}>
        <Pressable onPress={() => go('ok')} disabled={busy} style={[st.btn, { backgroundColor: t.action, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Text style={[st.btnTxt, { color: t.onAction }]}>{c.ok}</Text></Pressable>
        <Pressable onPress={() => go('later')} disabled={busy} style={[st.btn, { backgroundColor: t.sunken, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Text style={[st.btnTxt, { color: t.text }]}>{c.later}</Text></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: radius.lg, paddingHorizontal: space[4], paddingVertical: space[3], borderCurve: 'continuous' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  title: { fontSize: font.md, fontWeight: '700' },
  sub: { fontSize: font.xs, lineHeight: 17 },
  ok: { fontSize: 20, fontWeight: '700', paddingHorizontal: space[2] },
  allBtn: { borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[2] + 2, borderCurve: 'continuous' },
  allTxt: { fontSize: font.sm, fontWeight: '700' },
  items: { marginTop: space[2], borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 48 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  check: { fontSize: 14, fontWeight: '800' },
  name: { flex: 1, fontSize: font.md },
  mults: { flexDirection: 'row', gap: space[2], marginLeft: 36, marginBottom: space[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2], borderCurve: 'continuous' },
  chipTxt: { fontSize: font.sm, fontWeight: '600' },
  small: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: space[4], paddingVertical: space[2] + 2, borderCurve: 'continuous' },
  smallTxt: { fontSize: font.sm, fontWeight: '600' },
  pcard: { borderRadius: radius.lg, padding: space[4], borderCurve: 'continuous' },
  ph: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginBottom: space[2] },
  h: { fontSize: font.lg, fontWeight: '700' },
  pro: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 1 },
  proTxt: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  swRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 44 },
  swLab: { flex: 1, fontSize: font.md },
  note: { fontSize: font.xs, lineHeight: 17, marginTop: space[3] },
  prow: { borderTopWidth: StyleSheet.hairlineWidth },
  prowHead: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], minHeight: 48 },
  pname: { fontSize: font.md, fontWeight: '600' },
  input: { borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[3], fontSize: font.md, maxWidth: 160 },
  link: { fontSize: font.md, fontWeight: '700' },
  creat: { borderRadius: radius.lg, padding: space[4], borderWidth: 1.5, gap: space[3], borderCurve: 'continuous' },
  btns: { flexDirection: 'row', gap: space[2] },
  btn: { flex: 1, borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center', borderCurve: 'continuous' },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
});
