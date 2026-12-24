import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { call } from '@/data/bridge';
import type { Food } from '@/data/nutrition';
import { LabelForm } from '@/screens/nutrition/label-form';
import { Quantity } from '@/screens/nutrition/quantity';
import { font, radius, space, useTokens } from '@/theme';

// Scanner natif (caméra de l'iPhone) : code-barres → ta base perso, sinon Open Food Facts → quantité → ajouter.
// Produit inconnu (lot L0, 18/12) : « Saisir l'étiquette » (nom + valeurs pour 100 g) ou « Réessayer ».
export function Scanner({ k, meal = '' }: { k: string; meal?: string }) {
  const t = useTokens('nutrition'); const ins = useSafeAreaInsets();
  const [perm, ask, relire] = useCameraPermissions();
  // refusée une fois : l'iPhone ne repose plus la question, le bouton ne faisait rien. On ouvre les Réglages, et on relit au retour (24/12)
  const bloque = !!perm && !perm.granted && !perm.canAskAgain;
  useEffect(() => { if (!bloque) return; const sub = AppState.addEventListener('change', st => { if (st === 'active') relire(); }); return () => sub.remove(); }, [bloque, relire]);
  const [food, setFood] = useState<Food | null>(null);
  const [state, setState] = useState<'scan' | 'busy' | 'unknown' | 'label'>('scan');
  const [code, setCode] = useState('');
  const lock = useRef(false);

  const look = async (c: string) => {
    if (lock.current || !c) return; lock.current = true; setState('busy'); setCode(c);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try { const f = await call<Food | null>('barcode', c); if (f) setFood(f); else setState('unknown'); }
    catch (e) { if (__DEV__) console.log('[scanner] recherche impossible', String(e)); setState('unknown'); }
  };
  const again = () => { lock.current = false; setState('scan'); setFood(null); };

  if (state === 'label' && !food) return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <Bar title="Saisir l’étiquette" t={t} top={ins.top} />
      <LabelForm code={code} t={t} onBack={again} onSaved={f => setFood(f)} />
    </View>
  );

  if (food) return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      <Bar title={state === 'label' ? 'Produit enregistré' : 'Produit trouvé'} t={t} top={ins.top} />
      <Quantity food={food} k={k} t={t} meal={meal} onBack={again} onDone={() => { router.dismissAll(); }} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Stack.Screen options={{ headerShown: false }} />
      {perm?.granted ? (
        // autofocus : désactivé par défaut dans expo-camera → de près l'image reste floue et aucun code n'est lu
        <CameraView style={StyleSheet.absoluteFill} facing="back" autofocus="on"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'itf14', 'code128'] }}
          onBarcodeScanned={state === 'scan' ? (r: BarcodeScanningResult) => { if (__DEV__) console.log('[scanner] code lu', r.type, r.data); look(r.data); } : undefined} />
      ) : (
        <View style={s.center}>
          <Text style={s.white}>L’app a besoin de la caméra pour lire les codes-barres.</Text>
          <Pressable onPress={bloque ? () => { Linking.openSettings().catch(() => {}); } : ask} style={[s.btn, { backgroundColor: t.roles.pastel }]} accessibilityRole="button"><Text style={[s.btnTxt, { color: t.roles.hero }]}>{bloque ? 'Ouvrir les Réglages' : 'Autoriser la caméra'}</Text></Pressable>
        </View>
      )}
      {perm?.granted && <View pointerEvents="none" style={s.frame} />}
      <View style={[s.top, { paddingTop: ins.top + space[2] }]}>
        <Text style={s.title}>Scanner un aliment</Text>
        <Pressable onPress={() => router.back()} style={s.close} accessibilityLabel="Fermer le scanner"><Text style={s.white}>Fermer</Text></Pressable>
      </View>
      <View style={[s.bottom, { paddingBottom: ins.bottom + space[3] }]}>
        {state === 'busy' && <View style={s.rowC}><ActivityIndicator color="#fff" /><Text style={s.white}>Recherche du produit {code}…</Text></View>}
        {state === 'unknown' && (
          <View style={{ gap: space[2], alignItems: 'center' }}>
            <Text style={s.white}>Produit {code} inconnu (ni dans tes aliments, ni sur Open Food Facts).</Text>
            <Text style={s.hint}>Recopie le tableau nutritionnel une fois : il sera reconnu au prochain scan.</Text>
            <Pressable onPress={() => setState('label')} style={[s.btn, s.wide, { backgroundColor: t.roles.pastel }]} accessibilityRole="button">
              <Text style={[s.btnTxt, { color: t.roles.hero }]}>Saisir l’étiquette</Text></Pressable>
            <Pressable onPress={again} style={[s.btn, s.wide, s.ghost]} accessibilityRole="button"><Text style={[s.btnTxt, { color: '#fff' }]}>Réessayer</Text></Pressable>
          </View>
        )}
        {state === 'scan' && (
          <View style={s.manual}>
            <TextInput value={code} onChangeText={setCode} placeholder="ou tape le code" placeholderTextColor="#ffffff99" keyboardType="number-pad" returnKeyType="search" onSubmitEditing={() => look(code.trim())}
              style={s.input} accessibilityLabel="Code-barres à taper" />
            <Pressable onPress={() => look(code.trim())} style={[s.btn, { backgroundColor: t.roles.pastel, paddingVertical: space[3] }]}><Text style={[s.btnTxt, { color: t.roles.hero }]}>OK</Text></Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

// Barre du haut des étapes « Saisir l'étiquette » et « Produit trouvé ». Pas l'en-tête de la pile : changer sa visibilité
// dans une fenêtre plein écran recrée l'écran et perd tout (code tapé, produit trouvé) — vu au simulateur le 18/12.
function Bar({ title, t, top }: { title: string; t: ReturnType<typeof useTokens>; top: number }) {
  return (
    <View style={[s.bar, { paddingTop: top + space[2] }]}>
      <Text style={[s.barTitle, { color: t.text }]} accessibilityRole="header">{title}</Text>
      <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button" accessibilityLabel="Fermer le scanner"><Text style={[s.barClose, { color: t.accent }]}>Fermer</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space[4], paddingBottom: space[2] },
  barTitle: { fontSize: font.lg, fontWeight: '700' },
  barClose: { fontSize: font.md, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[4], padding: space[5] },
  white: { color: '#fff', fontSize: font.md, textAlign: 'center' },
  title: { color: '#fff', fontSize: font.lg, fontWeight: '700' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space[4], paddingBottom: space[3], backgroundColor: '#00000066' },
  close: { paddingVertical: space[2], paddingHorizontal: space[3] },
  frame: { position: 'absolute', left: '10%', right: '10%', top: '36%', height: '22%', borderWidth: 3, borderColor: '#6CC495', borderRadius: 18 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space[4], backgroundColor: '#00000080' },
  rowC: { flexDirection: 'row', gap: space[2], alignItems: 'center', justifyContent: 'center' },
  manual: { flexDirection: 'row', gap: space[2] },
  input: { flex: 1, color: '#fff', backgroundColor: '#ffffff26', borderRadius: radius.md, paddingHorizontal: space[3], fontSize: font.md },
  btn: { borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[3], alignItems: 'center' },
  btnTxt: { fontSize: font.md, fontWeight: '700' },
  wide: { alignSelf: 'stretch' },
  ghost: { borderWidth: 1, borderColor: '#ffffff80' },
  hint: { color: '#ffffffcc', fontSize: font.sm, textAlign: 'center' },
});
