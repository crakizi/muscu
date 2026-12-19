import { Host, Picker, Text as SText } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router, Stack } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { type AlState, paysLine } from '@/data/aliments';
import { call, useWebVersion } from '@/data/bridge';
import { allergySummary, extraSummary, fmtAmount, inviteText, type Pair, parseAmount, type PnPatch, type PnState, storeChoices, toggle } from '@/data/profil-nut';
import { SuProfileCard } from '@/screens/nutrition/complements';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

// Profil › Profil nutrition (lot L3, décision de Vuthy du 18/12). Un but : dire ce que tu manges.
// Visible : sexe (sert aux besoins), régime, « Je ne mange pas » (rangé en bas de la recherche). Replié : allergies (« contient : … »,
// repère, jamais garantie) et « Courses et cuisine » (budget, magasins, matériel : enregistrés pour plus tard).
// Chaque choix est enregistré tout de suite par le moteur web (pnSave, dev/src/profilnut.js), comme l'écran du web.
export function ProfilNutrition() {
  const t = useTokens('nutrition');
  const v = useWebVersion();
  const [s, setS] = useState<PnState | null>(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<{ al?: boolean; plus?: boolean }>({});
  const [per, setPer] = useState<'semaine' | 'mois'>('semaine'); // « par semaine / par mois » choisi avant d'écrire le montant
  useEffect(() => {
    let live = true;
    call<PnState | null>('pnState').then(d => { if (!live) return; if (d) { setS(d); setErr(''); } else setErr('Mets à jour l’app pour régler ton profil nutrition.'); })
      .catch(e => { if (live) setErr(e.message); });
    return () => { live = false; };
  }, [v]);
  const save = (patch: PnPatch) => {
    setS(x => (x ? ({ ...x, ...patch } as PnState) : x)); // tout de suite à l'écran ; le moteur web renvoie ensuite l'état enregistré
    call<boolean>('pnSave', patch).then(ok => { if (!ok) throw new Error(); }).catch(() => Alert.alert('Pas enregistré', 'Réessaie dans un instant.'));
  };
  const tap = (patch: PnPatch) => { Haptics.selectionAsync(); save(patch); };

  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <Stack.Screen options={{ title: 'Profil nutrition', headerShown: true, headerStyle: { backgroundColor: t.page }, headerTintColor: t.accent, headerTitleStyle: { color: t.text }, headerShadowVisible: false,
        headerLeft: () => <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button"><Text style={{ color: t.accent, fontSize: font.md }}>Fermer</Text></Pressable> }} />
      {!s ? (
        <View style={st.center}>{err ? <Text selectable style={{ color: t.muted, textAlign: 'center' }}>{err}</Text> : <ActivityIndicator />}</View>
      ) : (
        <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={st.list}>
          <Text style={[st.lead, { color: t.muted }]}>Pour des objectifs justes et une recherche d’aliments qui te ressemble.</Text>
          {!!s.missing.length && (
            <View style={[st.card, st.invite, { backgroundColor: t.card, borderColor: t.fn.warnFill }]}>
              <Text style={[st.b, { color: t.text }]}>Tes objectifs utilisent des valeurs moyennes.</Text>
              <Text style={[st.small, { color: t.text }]}>{inviteText(s)}{s.missing.some(m => m !== 'sexe') ? ' Âge, taille et poids : Profil › Mes infos.' : ''}</Text>
            </View>
          )}
          <View style={[st.card, { backgroundColor: t.card }]}>
            <Text style={[st.h, { color: t.text }]}>Sexe</Text>
            <SexPicker s={s} t={t} onPick={sex => tap({ sex })} />
            <Text style={[st.small, { color: t.muted }]}>Sert à calculer ta dépense au repos et tes repères (minimum conseillé).</Text>
          </View>
          <View style={[st.card, { backgroundColor: t.card }]}>
            <Text style={[st.h, { color: t.text }]}>Régime</Text>
            <Chips list={s.lists.diets} sel={[s.diet]} t={t} onTap={id => tap({ diet: id })} />
          </View>
          <View style={[st.card, { backgroundColor: t.card }]}>
            <Text style={[st.h, { color: t.text }]}>Je ne mange pas</Text>
            <Chips list={s.lists.avoid} sel={s.avoid} t={t} onTap={id => tap({ avoid: toggle(s.avoid, id) })} />
            <Text style={[st.small, { color: t.muted, marginTop: space[3] }]}>Autre (sépare par des virgules)</Text>
            <TextInput defaultValue={s.avoidTxt} placeholder="ex : olives, avocat" placeholderTextColor={t.muted} returnKeyType="done" autoCorrect={false}
              onEndEditing={e => { const x = e.nativeEvent.text.trim(); if (x !== s.avoidTxt) save({ avoidTxt: x }); }}
              style={[st.input, { backgroundColor: t.sunken, color: t.text }]} accessibilityLabel="Autres aliments que tu ne manges pas" />
            <Text style={[st.small, { color: t.muted, marginTop: space[2] }]}>Ces aliments passent en bas de la recherche. Rien n’est caché.</Text>
          </View>
          <Fold title="Allergies" sub={allergySummary(s)} on={!!open.al} t={t} onToggle={() => setOpen(o => ({ ...o, al: !o.al }))}>
            <Chips list={s.lists.allergens} sel={s.allergies} t={t} onTap={id => tap({ allergies: toggle(s.allergies, id) })} />
            <Text style={[st.small, { color: t.muted, marginTop: space[3] }]}>Les aliments concernés restent visibles, en bas, avec « contient : … ». C’est un repère d’après le nom et l’étiquette, jamais une garantie : vérifie toujours l’emballage. Ce n’est pas un avis médical.</Text>
          </Fold>
          <PaysCard t={t} v={v} />
          {s.oilOn !== undefined && (
            <View style={[st.card, { backgroundColor: t.card }]}>
              <Text style={[st.h, { color: t.text }]}>Cuisson</Text>
              {/* toute la ligne est l'interrupteur : au simulateur, l'interrupteur seul (SwiftUI comme React Native) ne recevait pas le toucher dans cette feuille (19/12) */}
              <Pressable onPress={() => tap({ oilOn: !s.oilOn })} style={st.oilRow} accessibilityRole="switch" accessibilityState={{ checked: s.oilOn }}>
                <Text style={[st.oilLab, { color: t.text }]}>Proposer l’huile de cuisson sous les aliments cuits</Text>
                <View pointerEvents="none"><Switch value={s.oilOn} trackColor={{ true: t.accent }} /></View>
              </Pressable>
              <Text style={[st.small, { color: t.muted, marginTop: space[2] }]}>Une ligne « Huile » déjà remplie avec ton habitude. Jamais sous un produit scanné, une recette ou un plat préparé.</Text>
            </View>
          )}
          <SuProfileCard t={t} />
          <Fold title="Courses et cuisine" sub={extraSummary(s)} on={!!open.plus} t={t} onToggle={() => setOpen(o => ({ ...o, plus: !o.plus }))}>
            <Text style={[st.small, { color: t.muted }]}>Gardé pour les recettes et la liste de courses (bientôt).</Text>
            <Text style={[st.sub, { color: t.text }]}>Budget courses</Text>
            <View style={st.row}>
              <TextInput defaultValue={s.budget ? fmtAmount(s.budget.amount) : ''} placeholder="ex : 50" placeholderTextColor={t.muted} keyboardType="decimal-pad" returnKeyType="done"
                onEndEditing={e => { const a = parseAmount(e.nativeEvent.text); save({ budget: a ? { amount: a, per: s.budget?.per || per, cur: s.budget?.cur || s.cur } : null }); }}
                style={[st.input, st.amount, { backgroundColor: t.sunken, color: t.text }]} accessibilityLabel={`Budget courses en ${s.cur}`} />
              <Text style={[st.b, { color: t.text }]}>{s.curSym}</Text>
              <Chips list={[['semaine', 'par semaine'], ['mois', 'par mois']]} sel={[s.budget?.per || per]} t={t}
                onTap={p => { const v = p === 'mois' ? 'mois' : 'semaine'; if (s.budget) tap({ budget: { ...s.budget, per: v } }); else { Haptics.selectionAsync(); setPer(v); } }} />
            </View>
            <Text style={[st.sub, { color: t.text }]}>Mes magasins</Text>
            <Chips list={storeChoices(s)} sel={s.stores} t={t} onTap={id => tap({ stores: toggle(s.stores, id) })} />
            <TextInput placeholder="Ajouter un magasin" placeholderTextColor={t.muted} returnKeyType="done"
              onSubmitEditing={e => { const x = e.nativeEvent.text.trim(); if (x && !s.stores.includes(x)) save({ stores: [...s.stores, x] }); }}
              style={[st.input, { backgroundColor: t.sunken, color: t.text, marginTop: space[2] }]} accessibilityLabel="Ajouter un magasin" />
            <Text style={[st.sub, { color: t.text }]}>Mon matériel de cuisine</Text>
            <Chips list={s.lists.kitchen} sel={s.kitchen} t={t} onTap={id => tap({ kitchen: toggle(s.kitchen, id) })} />
          </Fold>
          <Text style={[st.small, { color: t.muted, marginHorizontal: space[1] }]}>Ces infos restent dans ton compte et servent seulement dans l’app. Tu peux les changer ou les retirer quand tu veux.</Text>
        </ScrollView>
      )}
    </View>
  );
}

// Pays des aliments (lot L2, 18/12) : France, États-Unis, Espagne (valeurs françaises, noms espagnols reconnus) ; deviné d'après
// la région du téléphone tant qu'on n'a pas choisi. « Sources des données » : licences et dates, dépliées sur place.
// Absent avec une app web publiée plus ancienne (alState = null).
function PaysCard({ t, v }: { t: Tokens; v: number }) {
  const [a, setA] = useState<AlState | null>(null);
  const [n, setN] = useState(0); // relire l'état pendant le chargement de la base (le chargement ne change pas les données du compte)
  const [src, setSrc] = useState(false);
  useEffect(() => {
    let live = true;
    call<AlState | null>('alState').then(d => { if (live) setA(d || null); }).catch(() => {});
    return () => { live = false; };
  }, [v, n]);
  useEffect(() => { if (a?.etat !== 'loading') return; const to = setTimeout(() => setN(x => x + 1), 700); return () => clearTimeout(to); }, [a, n]);
  if (!a) return null;
  const pick = (c: string) => { Haptics.selectionAsync(); setA({ ...a, pays: c as AlState['pays'], devine: false, etat: 'loading', ligne: 'Chargement de la base d’aliments…' });
    call<boolean>('alSet', c).then(() => setN(x => x + 1)).catch(() => Alert.alert('Pas enregistré', 'Réessaie dans un instant.')); };
  return (
    <View style={[st.card, { backgroundColor: t.card }]}>
      <Text style={[st.h, { color: t.text }]}>Pays des aliments</Text>
      <Chips list={a.choix} sel={[a.pays]} t={t} onTap={pick} />
      <Text style={[st.small, { color: t.muted, marginTop: space[2] }]}>{paysLine(a)}</Text>
      <Pressable onPress={() => { Haptics.selectionAsync(); setSrc(x => !x); }} hitSlop={8} accessibilityRole="button" accessibilityState={{ expanded: src }} style={{ marginTop: space[2] }}>
        <Text style={[st.small, { color: t.accent, fontWeight: '700' }]}>Sources des données {src ? '⌃' : '›'}</Text>
      </Pressable>
      {src && (
        <View style={{ gap: space[3], marginTop: space[2] }}>
          {a.sources.map(x => (
            <View key={x.t} style={{ gap: 2 }}>
              <Text style={[st.small, { color: t.text, fontWeight: '700' }]}>{x.t}</Text>
              {x.l.map(l => <Text key={l} selectable style={[st.small, { color: t.text }]}>{l}</Text>)}
              <Text selectable style={[st.small, { color: t.muted }]}>{x.url}</Text>
            </View>
          ))}
          <Text style={[st.small, { color: t.muted }]}>{a.note} La base est gardée sur ton téléphone et marche sans réseau ; elle n’est jamais envoyée dans ton compte.</Text>
        </View>
      )}
    </View>
  );
}

// Homme / Femme / Non précisé : contrôle segmenté natif d'iOS (comme « Journal | Cuisine »)
function SexPicker({ s, t, onPick }: { s: PnState; t: Tokens; onPick: (v: PnState['sex']) => void }) {
  if (process.env.EXPO_OS === 'ios') return (
    <Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch', marginVertical: space[2] }}>
      <Picker selection={s.sex || 'x'} onSelectionChange={(v: string) => onPick(v === 'x' ? '' : (v as PnState['sex']))} modifiers={[pickerStyle('segmented')]}>
        {s.lists.sexes.map(([id, l]) => <SText key={id || 'x'} modifiers={[tag(id || 'x')]}>{l}</SText>)}
      </Picker>
    </Host>
  );
  return <Chips list={s.lists.sexes} sel={[s.sex]} t={t} onTap={id => onPick(id as PnState['sex'])} />;
}

function Chips({ list, sel, t, onTap }: { list: Pair[]; sel: string[]; t: Tokens; onTap: (id: string) => void }) {
  return (
    <View style={st.chips}>
      {list.map(([id, l]) => {
        const on = sel.includes(id);
        return (
          <Pressable key={id || 'x'} onPress={() => onTap(id)} style={[st.chip, { backgroundColor: on ? t.action : t.sunken }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            <Text style={[st.chipTxt, { color: on ? t.onAction : t.text }]}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Fold({ title, sub, on, t, onToggle, children }: { title: string; sub: string; on: boolean; t: Tokens; onToggle: () => void; children: ReactNode }) {
  return (
    <View style={[st.card, { backgroundColor: t.card, paddingVertical: 0 }]}>
      <Pressable onPress={() => { Haptics.selectionAsync(); onToggle(); }} style={st.foldHead} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${title} : ${sub}`}>
        <View style={{ flex: 1 }}>
          <Text style={[st.h, { color: t.text, marginBottom: 0 }]}>{title}</Text>
          <Text style={[st.small, { color: t.muted }]} numberOfLines={1}>{sub}</Text>
        </View>
        <Text style={[st.chev, { color: t.muted }]}>{on ? '⌃' : '⌄'}</Text>
      </Pressable>
      {on && <View style={{ paddingBottom: space[4] }}>{children}</View>}
    </View>
  );
}

const st = StyleSheet.create({
  oilRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  oilLab: { flex: 1, fontSize: font.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[5] },
  list: { padding: space[4], gap: space[3], paddingBottom: 60 },
  lead: { fontSize: font.sm, marginHorizontal: space[1] },
  card: { borderRadius: radius.lg, padding: space[4], borderCurve: 'continuous' },
  invite: { borderWidth: 1, gap: 4 },
  h: { fontSize: font.lg, fontWeight: '700', marginBottom: space[2] },
  sub: { fontSize: font.sm, fontWeight: '700', marginTop: space[4], marginBottom: space[2] },
  b: { fontSize: font.md, fontWeight: '700' },
  small: { fontSize: font.xs, lineHeight: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  chip: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: space[2], borderCurve: 'continuous' },
  chipTxt: { fontSize: font.sm, fontWeight: '600' },
  input: { borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[3], fontSize: font.md, marginTop: space[1] },
  amount: { width: 96, marginTop: 0, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  foldHead: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[4] },
  chev: { fontSize: 18 },
});
