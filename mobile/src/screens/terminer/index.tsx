import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { call, useSeance } from '@/data/bridge';
import { Chrono } from '@/data/chrono';
import { Ended, endedText } from '@/data/ended';
import { Kettle } from '@/components/kettle';
import { FinSeance, type FsAsk, fsAsk, winFin } from '@/data/fin-seance';
import { useT } from '@/data/i18n';
import { relief, useLook } from '@/screens/seance/look';

import { effacer, finir, heure } from './finir';
import { navOnce } from '@/data/once';
import { DayRecords } from '@/data/record-fx';
import { VoiceOffer } from '@/screens/voix';
import { dayRecords } from '@/data/records-live';
import { Rest } from '@/data/rest';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

type Unchecked = { n: number; items: { i: number; id: string; name: string; miss: number; w: number; r: number; ok?: boolean; txt?: string }[] };
type Info = { name: string; start: number; sets: number; kcal: number | null; lines: { sym: string; text: string; key?: string }[] | null; at?: number; dur?: number | null; unchecked?: Unchecked | null };
type Opt = 'done' | 'rm' | 'keep';
const dur = (ms: number) => { const m = Math.max(1, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };

// LA FIN DE LA SÉANCE (étape 2, 28/12/2026). Une seule petite fenêtre, et seulement s'il reste des exercices : « On s'arrête là ? ».
// Tout au début (moins de 5 minutes ou une seule série), « Déjà fini ? » la remplace : jamais deux fenêtres à la suite. Rien à cocher :
// la séance est enregistrée dès « Terminer », le reste se décide après, dans « Ce qu'il restait ». Règles : dev/src/finseance.js (FSX).
// App web publiée plus ancienne (pas de FSX) : la fenêtre « Terminer la séance ? » d'avant, plus bas, reste telle quelle.
export function FinishSeance() {
  const L = useLook(), tt = useT(), { vm } = useSeance();
  const [ask, setAsk] = useState<FsAsk | null | undefined>(undefined), [busy, setBusy] = useState(false);
  useEffect(() => { fsAsk().then(v => setAsk(v)).catch(() => setAsk(null)); }, []);
  if (ask === null) return <FinishOld />;
  const back = () => { if (navOnce() && router.canGoBack()) router.back(); };
  const end = () => { if (busy || !ask) return; setBusy(true); finir({ name: ask.name, recs: vm?.live ? dayRecords(vm.live.ex.filter(e => !e.hidden)) : [], back: true }).then(ok => { if (!ok) setBusy(false); }); };
  const ten = () => { if (busy) return; setBusy(true); call('pd', 'ten').then(() => { if (router.canGoBack()) router.back(); }).catch(() => setBusy(false)); };
  const drop = () => { if (busy) return; setBusy(true); effacer().then(() => { if (router.canGoBack()) router.back(); }); };
  if (!ask || ask.k === 'go') { // rien à demander (l'écran Séance ne passe normalement pas par ici) : on finit tout de suite
    if (ask && !busy) end();
    return <View style={[n.sheet, relief.feuille(L), s.center]}><ActivityIndicator color={L.accent} /></View>;
  }
  const main = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} disabled={busy} style={[n.main, relief.bouton(L), { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Text style={[n.mainT, { color: L.surBouton }]}>{label}</Text></Pressable>
  );
  if (ask.k === 'early') return (
    <View style={[n.sheet, relief.feuille(L), { alignItems: 'stretch' }]}>
      <Text style={[n.h, { color: L.texte, textAlign: 'left', fontSize: 25 }]} accessibilityRole="header">{tt('Déjà fini ?')}</Text>
      <Text style={[n.p, { color: L.doux, textAlign: 'left' }]}>{tt(ask.min < 1 ? 'Tu viens de commencer.' : `Tu as commencé il y a ${ask.min} minute${ask.min > 1 ? 's' : ''}.`)}</Text>
      {main(tt('Continuer la séance'), back)}
      <View style={n.row}>
        <Pressable onPress={end} disabled={busy} style={n.link} hitSlop={6} accessibilityRole="button"><Text style={[n.linkT, { color: L.accent }]}>{tt('Terminer quand même')}</Text></Pressable>
        <Pressable onPress={drop} disabled={busy} style={n.link} hitSlop={6} accessibilityRole="button"><Text style={[n.linkT, { color: L.danger, fontSize: 19 }]}>{tt('Effacer')}</Text></Pressable>
      </View>
    </View>
  );
  return (
    <View style={[n.sheet, relief.feuille(L)]}>
      <Kettle k="content" height={112} />
      <Text style={[n.h, { color: L.texte }]} accessibilityRole="header">{tt("On s'arrête là ?")}</Text>
      <Text style={[n.p, { color: L.doux }]}>{tt(`Il reste ${ask.n} exercice${ask.n > 1 ? 's' : ''}.`)}</Text>
      {main(tt('Terminer'), end)}
      {/* lot 4 : un seul exercice, repos plus court, les autres reportés */}
      {!!vm?.caps?.pd && !vm.live?.ten && <Pressable onPress={ten} disabled={busy} style={[n.main, { backgroundColor: L.feuilleLigne }]} accessibilityRole="button"><Text style={[n.mainT, { color: L.texte }]}>{tt('Finir en 10 minutes')}</Text></Pressable>}
      <Pressable onPress={back} disabled={busy} style={[n.link, { alignSelf: 'center' }]} hitSlop={6} accessibilityRole="button"><Text style={[n.linkT, { color: L.accent }]}>{tt('Continuer la séance')}</Text></Pressable>
    </View>
  );
}

// « Séance oubliée ? » (étape 2) : au retour dans l'appli après 3 h sans série. « Terminer à l'heure de la dernière série », changer l'heure
// (par pas de 5 minutes, entre la dernière série et maintenant), ou « Je m'entraîne encore ». La fermeture toute seule après 5 h ne change pas.
export function ForgotSeance() {
  const L = useLook(), tt = useT(), { vm } = useSeance();
  const [f, setF] = useState<{ t: number; name: string } | null>(null), [edit, setEdit] = useState(false), [at, setAt] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => { call<{ t: number; name: string } | null>('fsForgot').then(v => { if (v) { setF(v); setAt(v.t); } else if (router.canGoBack()) router.back(); }).catch(() => { if (router.canGoBack()) router.back(); }); }, []);
  if (!f) return <View style={[n.sheet, relief.feuille(L), s.center]}><ActivityIndicator color={L.accent} /></View>;
  const end = (t: number) => { if (busy) return; setBusy(true); finir({ name: f.name, recs: vm?.live ? dayRecords(vm.live.ex.filter(e => !e.hidden)) : [], at: t, back: true }).then(ok => { if (!ok) setBusy(false); }); };
  const still = () => { if (busy) return; call('fsStill').catch(() => {}); if (navOnce() && router.canGoBack()) router.back(); };
  const step = (d: number) => { Haptics.selectionAsync(); setAt(v => Math.min(Date.now(), Math.max(f.t, v + d * 5 * 60000))); };
  const lien = (label: string, onPress: () => void) => <Pressable onPress={onPress} disabled={busy} style={n.link} hitSlop={6} accessibilityRole="button"><Text style={[n.linkT, { color: L.accent }]}>{label}</Text></Pressable>;
  return (
    <View style={[n.sheet, relief.feuille(L), { alignItems: 'stretch' }]}>
      <Text style={[n.h, { color: L.texte, textAlign: 'left', fontSize: 25 }]} accessibilityRole="header">{tt('Séance oubliée ?')}</Text>
      <Text style={[n.p, { color: L.doux, textAlign: 'left' }]}>{tt(`Ta dernière série date de ${heure(f.t)}. Depuis, plus rien.`)}</Text>
      {edit ? <>
        <View style={[n.at, relief.creux(L)]} accessible accessibilityRole="adjustable" accessibilityLabel={tt('Fin de la séance')} accessibilityValue={{ text: heure(at) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
          <Text style={[n.atL, { color: L.doux }]}>{tt('Fin de la séance')}</Text>
          <Pressable onPress={() => step(-1)} style={[n.pm, relief.rond(L)]} hitSlop={4} accessibilityLabel="−5 min"><Text style={[n.pmT, { color: L.rondTexte }]}>−</Text></Pressable>
          <Text style={[n.atV, { color: L.texte }]}>{heure(at)}</Text>
          <Pressable onPress={() => step(1)} style={[n.pm, relief.rond(L)]} hitSlop={4} accessibilityLabel="+5 min"><Text style={[n.pmT, { color: L.rondTexte }]}>+</Text></Pressable>
        </View>
        <Pressable onPress={() => end(at)} disabled={busy} style={[n.main, relief.bouton(L), { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Text style={[n.mainT, { color: L.surBouton }]}>{tt('Terminer à cette heure')}</Text></Pressable>
        <View style={[n.row, { justifyContent: 'center' }]}>{lien(tt("Je m'entraîne encore"), still)}</View>
      </> : <>
        <Pressable onPress={() => end(f.t)} disabled={busy} style={[n.main, relief.bouton(L), { opacity: busy ? 0.6 : 1 }]} accessibilityRole="button"><Text style={[n.mainT, { color: L.surBouton }]}>{tt(`Terminer à ${heure(f.t)}`)}</Text></Pressable>
        <View style={n.row}>{lien(tt("Changer l'heure"), () => setEdit(true))}{lien(tt("Je m'entraîne encore"), still)}</View>
      </>}
    </View>
  );
}

// « Terminer la séance ? » (livraison 5, maquette B) : sans changement, juste « Terminer » (comme l'ancienne question) ;
// avec des changements : une case par changement, toutes cochées au départ (option 2, décision de Vuthy du 06/12) ; cochée = gardée
// pour les prochaines séances, décochée = juste aujourd'hui. App web publiée plus ancienne (pas de clé) : les deux boutons d'avant.
function FinishOld() {
  const t = useTokens('muscu');
  const [info, setInfo] = useState<Info | null>(null);
  const [busy, setBusy] = useState(false);
  const [opt, setOpt] = useState<Opt>('keep'); // séries pas cochées : rien n'est perdu sans ton choix (bloc 2, livraison C)
  const [off, setOff] = useState<Record<string, boolean>>({}); // cases décochées
  const dark = useColorScheme() === 'dark'; // bouton secondaire : rose pâle en clair, sombre en sombre (sinon les deux boutons se ressemblent)
  useEffect(() => { call<Info | null>('endInfo').then(v => { if (v) setInfo({ ...v, at: Date.now() }); else router.back(); }).catch(() => router.back()); }, []);
  const { vm } = useSeance();
  const finish = (keep: boolean | string[]) => {
    if (busy || !info || !navOnce()) return; // un seul toucher compte
    setBusy(true); Rest.stop(); Chrono.clear();
    // « Records du jour » (06/12) : calculés avant que la séance ne soit enregistrée (après, elle n'est plus « en cours »)
    const recs = vm?.live ? dayRecords(vm.live.ex.filter(e => !e.hidden)) : [];
    call<{ ok: boolean; kcal: number | null; id?: string | null; past?: boolean } | boolean>('finishLive', keep, opt).then(async r => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const kcal = r && typeof r === 'object' && r.kcal != null ? r.kcal : info.kcal; // après « Marquer faites » : les séries ajoutées comptent
      const msg = endedText(kcal, (Array.isArray(keep) ? keep.length > 0 : keep) && !!info.lines, info.name);
      // « Bien joué ! » (24/12) : relit la séance qui vient d'être enregistrée. Séance passée notée après coup, ou lecture impossible :
      // comme avant (message, puis « Records du jour » s'il y en a), rien n'est perdu
      const d = r && typeof r === 'object' && r.id && !r.past ? await winFin(r.id).catch(() => null) : null;
      if (d) {
        FinSeance.set({ d, msg }); VoiceOffer.check(-1); // le message et la voix du coach attendent « Terminé »
        if (router.canGoBack()) router.back();
        setTimeout(() => router.push('/fin-seance' as never), 450); return;
      }
      Ended.show(msg);
      if (router.canGoBack()) router.back();
      if (recs.length) { DayRecords.set({ name: info.name, recs }); setTimeout(() => router.push('/records-jour' as never), 450); }
      VoiceOffer.check(recs.length ? -1 : 900); // voix du coach : proposée une seule fois (après « Records du jour » s'il s'ouvre)
    }).catch(() => setBusy(false));
  };
  if (!info) return <View style={[s.center, { backgroundColor: t.page }]}><ActivityIndicator /></View>;
  const changed = !!info.lines?.length, boxes = changed && info.lines!.every(l => !!l.key);
  return (
    <ScrollView style={{ backgroundColor: t.page }} contentContainerStyle={s.wrap} bounces={false}>
      <Text style={[s.title, { color: t.text }]} accessibilityRole="header">Terminer la séance ?</Text>
      <Text style={[s.meta, { color: t.muted }]}>{dur(info.dur ?? (info.at ?? info.start) - info.start)} · {info.sets} série{info.sets > 1 ? 's' : ''}{info.kcal ? ` · ≈ ${info.kcal} kcal` : ''}</Text>
      {!!info.unchecked && (
        <View style={[s.box, { backgroundColor: t.card }]}>
          <Text style={[s.boxT, { color: t.muted }]}>{info.unchecked.n} SÉRIE{info.unchecked.n > 1 ? 'S' : ''} PAS COCHÉE{info.unchecked.n > 1 ? 'S' : ''}</Text>
          {info.unchecked.items.map(x => <Text key={x.i} style={[s.line, { color: t.text }]}>{x.name} : {x.miss}{x.ok ? ` · ${x.txt}` : ' · pas de valeur (non notée si « faites »)'}</Text>)}
          {([['done', 'Les marquer faites', 'avec les valeurs affichées'], ['rm', 'Les retirer', 'la séance garde tes séries faites'], ['keep', 'Les garder pour la prochaine fois', `elles s’ajoutent à ta prochaine séance ${info.name}`]] as [Opt, string, string][]).map(([v, l, d]) => (
            <Pressable key={v} onPress={() => { Haptics.selectionAsync(); setOpt(v); }} style={[s.opt, { borderColor: opt === v ? t.accent : t.line, backgroundColor: opt === v ? t.page : t.card }]} accessibilityRole="radio" accessibilityState={{ checked: opt === v }} accessibilityLabel={`${l}, ${d}`}>
              <Text style={{ color: t.text, fontWeight: '700' }}>{opt === v ? '◉ ' : '○ '}{l}</Text><Text style={{ color: t.muted, fontSize: 13 }}>{d}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {boxes ? <>
        <View style={[s.box, { backgroundColor: t.card }]}>
          <Text style={[s.boxT, { color: t.muted }]}>À GARDER POUR LES PROCHAINES FOIS ?</Text>
          <Text style={[s.hint, { color: t.muted }]}>Décoché : juste pour aujourd’hui.</Text>
          {info.lines!.map(l => { const on = !off[l.key!]; return (
            <Pressable key={l.key} onPress={() => { Haptics.selectionAsync(); setOff(o => ({ ...o, [l.key!]: on })); }} disabled={busy} style={[s.tick, { borderColor: t.line }]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${l.sym} ${l.text}`.trim()}>
              <View style={[s.ck, on ? { backgroundColor: t.action, borderColor: t.action } : { borderColor: t.muted }]}>{on && <Text style={[s.ckT, { color: t.onAction }]}>✓</Text>}</View>
              <View style={{ flex: 1 }}><Line sym={l.sym} text={l.text} t={t} /></View>
            </Pressable>); })}
        </View>
        <Btn label="Terminer" onPress={() => finish(info.lines!.map(l => l.key!).filter(k => !off[k]))} bg={t.action} fg={t.onAction} busy={busy} />
      </> : changed ? <>
        <View style={[s.box, { backgroundColor: t.card }]}>
          <Text style={[s.boxT, { color: t.muted }]}>CHANGÉ AUJOURD’HUI</Text>
          {info.lines!.map((l, k) => <Line key={k} sym={l.sym} text={l.text} t={t} />)}
        </View>
        <Text style={[s.q, { color: t.text }]}>Les garder pour tes prochaines séances {info.name} ?</Text>
        <Btn label="Terminer et garder" onPress={() => finish(true)} bg={t.action} fg={t.onAction} busy={busy} />
        <Btn label="Terminer, juste aujourd’hui" onPress={() => finish(false)} bg={dark ? t.sunken : t.roles.pastel} fg={dark ? t.text : t.roles.hero} busy={busy} />
      </> : <>
        <Text style={[s.note, { color: t.muted }]}>Les exercices sans série ne seront pas gardés.</Text>
        <Btn label="Terminer" onPress={() => finish(false)} bg={t.action} fg={t.onAction} busy={busy} />
      </>}
      <Pressable onPress={() => { if (navOnce() && router.canGoBack()) router.back(); }} hitSlop={8} disabled={busy} accessibilityRole="button">
        <Text style={[s.cont, { color: t.accent }]}>Continuer la séance</Text>
      </Pressable>
    </ScrollView>
  );
}

function Line({ sym, text, t }: { sym: string; text: string; t: Tokens }) {
  if (!sym) { const k = text.lastIndexOf(' : '); return <Text style={[s.line, { color: t.text }]}><Text style={{ fontWeight: '700' }}>{text.slice(0, k)}</Text>{text.slice(k)}</Text>; } // « Curl : 4 séries au lieu de 3 »
  const c = sym === '+' ? t.fn.ok : sym === '−' ? t.fn.err : t.muted;
  return <Text style={[s.line, { color: t.text }]}><Text style={{ color: c, fontWeight: '800' }}>{sym}  </Text>{text}</Text>;
}
function Btn({ label, onPress, bg, fg, busy }: { label: string; onPress: () => void; bg: string; fg: string; busy: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={busy} style={[s.btn, { backgroundColor: bg, opacity: busy ? 0.6 : 1 }]} accessibilityRole="button">
      <Text style={[s.btnTxt, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

// les petites fenêtres de la fin : mêmes formes que le web (dev/src/seancelook.css, .fsq)
const n = StyleSheet.create({
  sheet: { paddingHorizontal: 16, paddingTop: 26, paddingBottom: 26, gap: 10, alignItems: 'center', minHeight: 120 },
  h: { fontSize: 26, fontWeight: '800', textAlign: 'center' }, p: { fontSize: 17, textAlign: 'center', marginTop: -4, marginBottom: 8 },
  main: { alignSelf: 'stretch', minHeight: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }, mainT: { fontSize: 17, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, link: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 }, linkT: { fontSize: 17, fontWeight: '800' },
  at: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 18, paddingHorizontal: 14 }, atL: { flex: 1, fontSize: 16 }, atV: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'], minWidth: 84, textAlign: 'center' },
  pm: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }, pmT: { fontSize: 24, fontWeight: '700', marginTop: -2 },
});
const s = StyleSheet.create({
  opt: { borderWidth: 1.5, borderRadius: 12, padding: 10, marginTop: 8, gap: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  wrap: { padding: space[5], paddingTop: space[6], gap: space[2] },
  title: { fontSize: font.xxl, fontWeight: '800' },
  meta: { fontSize: font.sm, marginTop: -2 },
  box: { borderRadius: radius.md, padding: space[4], gap: 6, marginTop: space[3] },
  boxT: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  line: { fontSize: font.md }, hint: { fontSize: font.sm },
  tick: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 48, paddingVertical: space[2], borderTopWidth: StyleSheet.hairlineWidth },
  ck: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' }, ckT: { fontSize: font.md, fontWeight: '900' },
  q: { fontSize: font.md, fontWeight: '700', marginTop: space[3] },
  note: { fontSize: font.sm, marginTop: space[2] },
  btn: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  btnTxt: { fontSize: font.lg, fontWeight: '700' },
  cont: { textAlign: 'center', fontSize: font.md, fontWeight: '600', paddingVertical: space[3] },
});
