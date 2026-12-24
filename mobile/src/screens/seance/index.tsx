import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Animated, Dimensions, Easing, Pressable, ScrollView, type ScrollViewInstance, Share, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Reanimated, { Easing as REasing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ScreenHeader } from '@/components/screen-header';
import { act, call, echec, type LiveEx, onRetape, openLive, openSeanceWeb, reduceLive, type SetRow, showWebTab, useSeance, useShell } from '@/data/bridge';
import { Chrono, ChronoBar, chronoAt } from '@/data/chrono';
import '@/data/chrono-run';
import { Ended } from '@/data/ended';
import { sumTxt } from '@/data/minuteur';
import { Mn } from '@/data/minuteur-run';
import { fmtPace, liveRecordKind, recordLabel, recordPrior, setScore } from '@/data/measure';
import { navOnce } from '@/data/once';
import { cellTxt, cellVal, type Field, nextCell, padKey, padNum, padStep, type PadState, stepBy } from '@/data/pad';
import { dayLabel } from '@/data/past-day';
import { setPlateMin } from '@/data/plates';
import { isLb, LB, setUnits, STEP_LB, wIn, wNum, wShow, wSnap, wTxt, wVol } from '@/data/unites';
import { capCrossed, RECORD_CAPS } from '@/data/record-caps';
import { Feel, Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { recordFx } from '@/data/record-fx';
import { recordBefore, recSet, rowRecords } from '@/data/records-live';
import { Rest } from '@/data/rest';
import { nextLabel } from '@/data/rest-logic';
import { restSpeech } from '@/data/sons';
import { dragReduces } from '@/data/shell';
import { LIEU_EMO, lieuOf, LIEUX, StartLieu } from '@/data/start-lieu';
import { addRow, afterLog, bigAsk, bigMsg, buildRows, canLog, goneAfterLog, isMulti, type Kind, kindName, kindPatch, kindSay, liveTotals, missing, parseReps, type Pend, pendOf, removePending, repsTxt, type Row, setKindPending, stepFor, typePending, typeReps } from '@/data/seance-rows';
import { CreatCard } from '@/screens/nutrition/complements';
import { NewMinuteur, startAny } from '@/screens/minuteur/entry';
import { colsOf, ExerciseBlock } from '@/screens/seance/exercise-block';
import { NumPad, usePadH } from '@/screens/seance/numpad';
import { WarmCard } from '@/screens/seance/warm-card';
import { TypeSheet } from '@/screens/type-serie';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

// Écran Séance natif (étape 2 de la migration). Les données et les calculs viennent de l'app web (src/data/bridge.ts).
export function Seance() {
  const t = useTokens('muscu');
  const { vm, ready } = useSeance();
  const live = vm?.live; const { open } = useShell();
  // Réglages muscu (Profil, livraison D) : plus petit disque = calcul des disques (la cloche : app/index.tsx, sur tous les onglets)
  setPlateMin(vm?.plateMin); setUnits(vm?.uW, vm?.uB); // livres : Profil › Unités (20/12)
  return (
    <View style={{ flex: 1, backgroundColor: t.page }}>
      {/* séance en cours : en grand (Live) par-dessus la page de l'onglet Séance (LiveIdle), qu'on voit en la glissant vers le bas ;
          réduite : la page seule, et la pastille au-dessus des onglets (live-pill.tsx) */}
      {!vm ? <Loading t={t} ready={ready} /> : live ? <><LiveIdle t={t} />{open && <Live t={t} />}</> : <Choose t={t} />}
    </View>
  );
}

// Séance ouverte PAR-DESSUS une autre page (pastille, « Reprendre » de l'Accueil, 06/12) : la feuille seule, la page reste dessous
// (on la voit en glissant la séance vers le bas, et on y revient sans qu'elle se recharge)
export function SeanceSheet() {
  const t = useTokens('muscu');
  const { vm, ready } = useSeance();
  setPlateMin(vm?.plateMin); setUnits(vm?.uW, vm?.uB);
  if (!vm) return <View style={[StyleSheet.absoluteFill, { backgroundColor: t.page }]}><Loading t={t} ready={ready} /></View>;
  return vm.live ? <Live t={t} /> : null;
}

// fin de séance : « Séance enregistrée 💪 · ≈ 120 kcal » quelques secondes, décidée dans la fenêtre « Terminer la séance ? »
// (livraison 5) ; sur tous les onglets (06/12 : la séance peut être terminée par-dessus une autre page)
export function EndedToast() {
  const t = useTokens('muscu'), ins = useSafeAreaInsets();
  const ended = useSyncExternalStore(Ended.subscribe, Ended.get, Ended.get);
  if (!ended) return null;
  return <View pointerEvents="none" style={[s.toast, { top: ins.top + 8, backgroundColor: t.text }]} accessibilityLiveRegion="polite"><Text style={[s.toastTxt, { color: t.page }]}>{ended.text}</Text></View>;
}

// onglet Séance retouché : la page remonte en haut (24/12)
function useHaut() {
  const r = useRef<ScrollViewInstance>(null);
  useEffect(() => onRetape(() => r.current?.scrollTo({ y: 0, animated: true })), []);
  return r;
}

function Loading({ t, ready }: { t: Tokens; ready: boolean }) {
  return <View style={{ flex: 1 }}><ScreenHeader title="Séance" t={t} /><View style={s.center}><ActivityIndicator /><Text style={[s.muted, { color: t.muted }]}>{ready ? 'Chargement de tes séances…' : 'Ouverture de l’app…'}</Text></View></View>;
}

// Pas de séance en cours (bloc 2, livraison B, maquette programmes écran 1 sans graphique) : le programme actif en haut (un tap = Mes
// programmes, page web pour l'instant), la PROCHAINE séance dans l'ordre en grand avec « Commencer », « Changer de séance » dessous
// (les grandes cartes d'avant, idée Liftin'). Avec une app web pas encore mise à jour (pas de programme actif) : les cartes seules.
function Choose({ t }: { t: Tokens }) {
  const { vm } = useSeance();
  const [all, setAll] = useState(false), top = useHaut();
  const P = vm!.prog, nx = P?.next, D = vm!.deload, C = vm!.caps ?? {}, hab = vm!.lieuHab;
  // lieu de la prochaine séance, avant de commencer (17/12) ; « Ma salle » est dans la même feuille : pas de bouton en plus
  const pk = useSyncExternalStore(StartLieu.subscribe, StartLieu.snap, StartLieu.snap), lieu = C.lieu && hab ? lieuOf(pk, vm!.today, hab) : null;
  const lieuAsk = () => { Haptics.selectionAsync(); const o = [...LIEUX.map(([k, n]) => `${k === lieu ? '✓ ' : ''}${n}${k === hab ? ' · habituel' : ''}`), ...(C.salle ? ['Ma salle : mon matériel…'] : []), 'Annuler'];
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Où t’entraînes-tu aujourd’hui ?', message: 'Pour ta prochaine séance. Ton lieu habituel ne change pas.', options: o, cancelButtonIndex: o.length - 1 },
      i => { if (i < LIEUX.length) StartLieu.set(LIEUX[i][0], vm!.today!); else if (i < o.length - 1) openSeanceWeb('salle'); }); };
  const cards = vm!.programs.map(p => (
    <View key={p.name} style={[s.prog, { backgroundColor: t.hero }]}>
      <Text style={[s.progName, { color: t.onHero }]}>{p.name}</Text>
      {/* « voir les exercices › » : aperçu de la séance sans la commencer (choix A de Vuthy, 29/11) */}
      {p.n > 0 ? (
        <Pressable onPress={() => router.push({ pathname: '/apercu', params: { name: p.name } })} hitSlop={8} style={s.progLinkHit}
          accessibilityRole="button" accessibilityLabel={`${p.n} exercices. Voir les exercices de la séance ${p.name}`}>
          <Text style={[s.progSub, { color: t.onHero }]}>{p.n} exercice{p.n > 1 ? 's' : ''} · <Text style={s.progLink}>voir les exercices ›</Text></Text>
        </Pressable>
      ) : <Text style={[s.progSub, { color: t.onHero }]}>0 exercice</Text>}
      {!!p.tm && <Text style={[s.progSub, { color: t.onHero }]}>⏱ {sumTxt(p.tm.cfg)}</Text>}
      <Pressable onPress={() => { startAny(p.name, p.tm, vm!.today); }} style={[s.progBtn, { backgroundColor: t.roles.pastel }]} accessibilityRole="button" accessibilityLabel={`Commencer la séance ${p.name}`}>
        <Text style={[s.progBtnTxt, { color: t.roles.hero }]}>Commencer</Text>
      </Pressable>
    </View>
  ));
  const nxTm = nx ? vm!.programs.find(p => p.name === nx.name)?.tm : null;
  const others = nx ? vm!.programs.filter(p => p.name !== nx.name).length : 0;
  const when = nx?.rest ? `Repos aujourd’hui · prochaine séance ${nx.rest === 1 ? 'demain' : `dans ${nx.rest} jours`}` : 'Prochaine séance';
  return (
    <ScrollView ref={top} contentInsetAdjustmentBehavior="never" contentContainerStyle={[s.list, { paddingTop: 0 }]}>
      <View style={{ marginHorizontal: -space[4] }}><ScreenHeader title="Séance" sub={P ? undefined : 'Choisis ta séance'} t={t} /></View>
      {!!vm!.autoClosed && (
        <View style={[s.ask, { backgroundColor: t.card, borderColor: t.roles.soft }]}>
          <Text style={[s.pbT, { color: t.text }]}>Séance {vm!.autoClosed.name} fermée toute seule</Text>
          <Text style={[s.pbS, { color: t.muted }]}>{vm!.autoClosed.h} h sans série · durée arrêtée à la dernière série ({vm!.autoClosed.min} min)</Text>
          <View style={s.askRow}>
            <Pressable onPress={() => call('autoUndo', vm!.autoClosed!.id).catch(echec)} style={[s.askBtn, { backgroundColor: t.sunken }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: t.text }]}>Annuler</Text></Pressable>
            <Pressable onPress={() => call('autoOk', vm!.autoClosed!.id).catch(echec)} style={[s.askBtn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: t.onAction }]}>OK</Text></Pressable>
          </View>
        </View>
      )}
      {/* compléments (19/12, Pro essai) : « 💊 Créatine prise aujourd'hui ? » après une séance terminée aujourd'hui (complements.js) */}
      {!!vm!.creat && <CreatCard c={vm!.creat} />}
      {/* suivi des douleurs (09/12, maquette 6 validée par Vuthy) : 14 jours après, une seule à la fois (la plus ancienne) ;
          « Je n'ai plus mal » la retire de Mes douleurs, « Encore un peu » et ✕ redemandent dans 14 jours */}
      {!!vm!.follow && (
        <View style={[s.ask, { backgroundColor: t.card, borderColor: t.fn.warnFill + '80' }]}>
          <View style={s.followHead}>
            <View style={{ flex: 1 }}>
              <Text style={[s.pbT, { color: t.text }]}>🩹 {vm!.follow.title}</Text>
              <Text style={[s.pbS, { color: t.muted }]}>{vm!.follow.ago}</Text>
            </View>
            <Pressable onPress={() => call('painLater', vm!.follow!.zone).catch(echec)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Plus tard"><Text style={{ color: t.muted, fontSize: 17 }}>✕</Text></Pressable>
          </View>
          <View style={s.askRow}>
            <Pressable onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); call('painRemove', vm!.follow!.zone).catch(echec); }} style={[s.askBtn, { backgroundColor: t.fn.ok }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: '#FFFFFF' }]}>Je n’ai plus mal</Text></Pressable>
            <Pressable onPress={() => call('painLater', vm!.follow!.zone).catch(echec)} style={[s.askBtn, { backgroundColor: t.sunken }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: t.text }]}>Encore un peu</Text></Pressable>
          </View>
        </View>
      )}
      <View style={s.pills}>
      {P && (
        <Pressable onPress={() => { if (navOnce()) showWebTab('progs'); }} style={[s.chip, { backgroundColor: t.roles.pastel }]} accessibilityRole="button" accessibilityLabel={`Programme actif : ${P.name}. Changer de programme`}>
          <Text style={[s.chipTxt, { color: t.roles.hero }]}>{P.name}{P.week ? ` · semaine ${P.week}` : ''} ⌄</Text>
        </Pressable>
      )}
      {!!lieu && (
        <Pressable onPress={lieuAsk} hitSlop={6} style={[s.lieu, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel={`Lieu de la prochaine séance : ${lieuName(lieu)}. Changer`}>
          <Text style={[s.lieuTxt, { color: t.text }]}>{LIEU_EMO[lieu] || ''} {lieuName(lieu)} ▾</Text>
        </Pressable>
      )}
      </View>
      {P && nx && (
        <View style={[s.prog, { backgroundColor: t.hero }]}>
          <Text style={[s.sup, { color: t.onHero }]}>{when.toUpperCase()}</Text>
          <Text style={[s.progName, { color: t.onHero }]}>{nx.name}</Text>
          <Pressable onPress={() => router.push({ pathname: '/apercu', params: { name: nx.name } })} hitSlop={8} style={s.progLinkHit} accessibilityRole="button" accessibilityLabel={`${nx.ex} exercices. Voir les exercices de la séance ${nx.name}`}>
            <Text style={[s.progSub, { color: t.onHero }]}>{nx.ex} exercice{nx.ex > 1 ? 's' : ''}{nx.min ? ` · ~${nx.min} min` : ''}{P.week ? ` · semaine ${P.week}` : ''} · <Text style={s.progLink}>voir ›</Text></Text>
          </Pressable>
          {!!nxTm && <Text style={[s.progSub, { color: t.onHero }]}>⏱ {sumTxt(nxTm.cfg)}</Text>}
          {P.deload && <Text style={[s.progSub, { color: t.onHero }]}>🔋 Semaine de décharge : environ moitié moins de séries</Text>}
          {/* onglet Séance (choix de Vuthy, 17/12) : à côté de « Commencer », le calendrier note une séance passée */}
          <View style={s.startRow}>
            <Pressable onPress={() => { startAny(nx.name, nxTm, vm!.today); }} style={[s.progBtn, { flex: 1, backgroundColor: t.roles.pastel }]} accessibilityRole="button" accessibilityLabel={`Commencer la séance ${nx.name}`}>
              <Text style={[s.progBtnTxt, { color: t.roles.hero }]}>Commencer</Text>
            </Pressable>
            {!!C.past && (
              <Pressable onPress={() => { Haptics.selectionAsync(); if (navOnce()) router.push('/jour-seance'); }} style={[s.progBtn, s.pastBtn]} accessibilityRole="button" accessibilityLabel="Noter une séance passée" hitSlop={4}>
                <SymbolView name="calendar" tintColor={t.onHero} size={20} fallback={<Text style={{ color: t.onHero, fontSize: 18 }}>📅</Text>} />
              </Pressable>
            )}
          </View>
        </View>
      )}
      {/* décharge en cours ou conseillée (17/12, carte du web) ; jamais pendant une séance */}
      {!!D && (
        <View style={[s.ask, { backgroundColor: t.card, borderColor: D.until ? t.roles.soft : t.fn.warnFill + '80' }]}>
          <Text style={[s.pbT, { color: t.text }]}>🔋 {D.until ? 'Semaine de décharge en cours' : 'Une semaine de décharge serait utile'}</Text>
          <Text style={[s.pbS, { color: t.muted }]}>{D.until ? `Jusqu’au ${dayLabel(D.until, vm!.today || '')} : mêmes exercices et mêmes charges, environ moitié moins de séries, 3-4 reps en réserve.`
            : `Ta fatigue s’accumule depuis ${(D.weeks ?? 0) >= 2 ? `${D.weeks} semaines` : 'plusieurs semaines'}${D.why?.length ? ` : ${D.why.join(' · ')}` : ''}. Pendant 7 jours : mêmes charges, moitié moins de séries.`}</Text>
          <View style={s.askRow}>
            <Pressable onPress={() => { Haptics.selectionAsync(); call('deload', D.until ? 'Stop' : 'Snooze').catch(echec); }} style={[s.askBtn, { backgroundColor: t.sunken }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: t.text }]}>{D.until ? 'Arrêter la décharge' : 'Pas maintenant'}</Text></Pressable>
            {!D.until && <Pressable onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); call('deload', 'Start').catch(echec); }} style={[s.askBtn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: t.onAction }]}>Cette semaine</Text></Pressable>}
          </View>
        </View>
      )}
      {P && nx ? (
        <>
          {/* « Changer de séance » : une vraie ligne bien visible (choix de Vuthy, 17/12) */}
          <Pressable onPress={() => { Haptics.selectionAsync(); setAll(v => !v); }} style={[s.line, { backgroundColor: t.card }]} accessibilityRole="button" accessibilityState={{ expanded: all }}
            accessibilityLabel={`Changer de séance, ${others} autre${others > 1 ? 's' : ''}`}>
            <Text style={[s.lineT, { color: t.text }]}>⇄  Changer de séance</Text>
            <Text style={[s.lineS, { color: t.muted }]}>{others > 0 ? `${others} autre${others > 1 ? 's' : ''} ` : ''}{all ? '▴' : '›'}</Text>
          </Pressable>
          {/* seulement les autres : la prochaine séance est déjà dans la grande carte au-dessus */}
          {all && cards.filter((_, i) => vm!.programs[i].name !== nx.name)}
          {all && !!C.mn && <NewMinuteur t={t} />}
        </>
      ) : <>{cards}{!!C.mn && <NewMinuteur t={t} />}</>}
      {/* séance passée sans programme : pas de carte « prochaine séance », donc une ligne */}
      {!(P && nx) && !!C.past && (
        <Pressable onPress={() => { if (navOnce()) router.push('/jour-seance'); }} style={[s.line, { backgroundColor: t.card }]} accessibilityRole="button">
          <Text style={[s.lineT, { color: t.text }]}>Noter une séance passée</Text>
          <Text style={[s.lineS, { color: t.muted }]}>›</Text>
        </Pressable>
      )}
      {/* « Programme fait pour moi » : ligne rose + une phrase qui précise (choix de Vuthy, 17/12) ; le badge ne bloque rien, tout reste gratuit */}
      {!!C.gen && (
        <Pressable onPress={() => { Haptics.selectionAsync(); if (navOnce()) openSeanceWeb('gen'); }} style={[s.line, { backgroundColor: t.roles.pastel }]} accessibilityRole="button"
          accessibilityLabel="Programme fait pour moi. Ton matériel, tes jours, ton niveau">
          <View style={{ flex: 1, gap: 2 }}>
            <View style={s.genHead}>
              <Text style={[s.lineT, { color: t.roles.hero }]}>✨ Programme fait pour moi</Text>
              <View style={[s.badge, { backgroundColor: t.roles.deep }]}><Text style={s.badgeT}>PLUS</Text></View>
            </View>
            <Text style={[s.lineS, { color: t.roles.hero, opacity: 0.75 }]}>Ton matériel, tes jours, ton niveau</Text>
          </View>
          <Text style={[s.lineT, { color: t.roles.hero }]}>›</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

// Onglet Séance quand la séance en cours est réduite (06/12, idée Hevy : sous la séance, la page de l'onglet) : la séance en cours en
// grand avec « Reprendre » (pas de « Commencer » : une seule séance à la fois). La pastille au-dessus des onglets reste visible.
function LiveIdle({ t }: { t: Tokens }) {
  const { vm } = useSeance(); const live = vm!.live!;
  const [now, setNow] = useState(() => Date.now()), top = useHaut();
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  const ex = live.ex.filter(e => !e.hidden), done = ex.filter(e => e.sets.some(x => !x.wu)).length, n = ex.reduce((a, e) => a + e.sets.filter(x => !x.wu).length, 0);
  const dur = (live.paused ?? now) - (live.durBase ?? live.start);
  return (
    <ScrollView ref={top} contentInsetAdjustmentBehavior="never" contentContainerStyle={[s.list, { paddingTop: 0, paddingBottom: 100 }]}>
      <View style={{ marginHorizontal: -space[4] }}><ScreenHeader title="Séance" t={t} /></View>
      <View style={[s.prog, { backgroundColor: t.hero }]}>
        <Text style={[s.sup, { color: t.onHero }]}>SÉANCE EN COURS</Text>
        <Text style={[s.progName, { color: t.onHero }]}>{live.name}</Text>
        <Text style={[s.progSub, { color: t.onHero }]}>{live.paused ? '❙❙ en pause' : fmtDur(dur)} · {done}/{ex.length} exercice{ex.length > 1 ? 's' : ''} · {n} série{n > 1 ? 's' : ''}</Text>
        <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openLive(); }} style={[s.progBtn, { backgroundColor: t.roles.pastel }]} accessibilityRole="button" accessibilityLabel={`Reprendre la séance ${live.name}`}>
          <Text style={[s.progBtnTxt, { color: t.roles.hero }]}>Reprendre</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

// Séance en cours, façon Hevy (maquette S1 validée par Vuthy le 06/12, à notre sauce) :
//  · en-tête : ⌄ (réduire en pastille, la séance continue ; aussi en glissant l'écran vers le bas, 06/12), titre + chrono (un tap = pause,
//    durée, note, réglages, abandonner),
//    bouton minuteur, « Terminer » ; bandeau Durée · Volume · Séries ;
//  · un bloc par exercice (exercise-block.tsx) avec le tableau SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓ (règles : src/data/seance-rows.ts) ;
//  · pavé numérique maison (numpad.tsx), repos lancé à la validation (pilule du bas : gros temps, −15 s / +15 s / Passer) ;
//  · records : numéro → 🏆, son + vibration (Réglages muscu), bandeau doré 3 s, bulle au tap, très gros records en plein écran.
// Retiré (décision de Vuthy, 06/12) : le résumé « Tu progresses… 1▲ 0＝ 0▼ · volume +17 % » et la grande carte − / +.
// Déplacé : « Modifier » → ⋯ de l'exercice « Réorganiser les exercices » ; calories → menu du titre ; « Terminer la séance » → en-tête.
type Focus = { i: number; row: number; field: Field } | null;
type Banner = { name: string; label: string; before: string | null; after: string; ratio: number } | null;
type Optim = Record<number, { sets: SetRow[]; pend: Pend[]; at: number }>;
// valeur « optimiste » encore utile : la séance renvoyée par le moteur web ne la contient pas encore, et elle a moins de 1,5 s
// (calculé pendant le rendu, rien à nettoyer : un état nettoyé dans un effet ou pendant le rendu gênait le glissement « Retirer »)
const optimLive = (x: Optim[number] | undefined, e: LiveEx | undefined, now: number) =>
  !!x && !!e && !(e.sets.length === x.sets.length && JSON.stringify(e.pend ?? null) === JSON.stringify(x.pend)) && now - x.at < 1500;
const capShown = new Set<string>(); // très gros record : une fois par séance au plus
function Live({ t }: { t: Tokens }) {
  // l'écran reste allumé pendant la séance (réglable : Profil › Réglages muscu, bloc 2, livraison D)
  const awake = useSeance().vm?.keepAwake !== false;
  useEffect(() => { if (!awake) return; activateKeepAwakeAsync('seance').catch(() => {}); return () => { deactivateKeepAwake('seance').catch(() => {}); }; }, [awake]);
  const { vm } = useSeance(); const live = vm!.live!; const ins = useSafeAreaInsets();
  // feuille de la séance (06/12, demande de Vuthy, idée Hevy) : elle monte du bas quand on la rouvre (pastille, « Reprendre ») et se
  // réduit en pastille en la glissant vers le bas (en-tête, ou en tirant la liste tout en haut) ou avec ⌄, avec un petit retour haptique
  const { rise } = useShell(), [rise0] = useState(rise), H = Dimensions.get('window').height;
  const ty = useSharedValue(rise0 ? H : 0);
  useEffect(() => { if (rise0) ty.set(withTiming(0, { duration: 280, easing: REasing.out(REasing.cubic) })); }, [rise0, ty]);
  const closer = useRef<(() => void) | null>(null); // pavé ouvert : la valeur tapée est gardée avant de réduire
  const reduceNow = () => { closer.current?.(); reduceLive(); };
  const reduce = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    ty.set(withTiming(H, { duration: 220, easing: REasing.in(REasing.cubic) }, done => { 'worklet'; if (done) scheduleOnRN(reduceNow); })); };
  const pan = usePanGesture({ activeOffsetY: 8, failOffsetX: [-24, 24],
    onUpdate: e => { 'worklet'; ty.set(Math.max(0, e.translationY)); },
    onDeactivate: e => { 'worklet'; if (dragReduces(e.translationY, e.velocityY, H)) scheduleOnRN(reduce); else ty.set(withSpring(0, { damping: 22, stiffness: 240 })); } });
  const sheetSt = useAnimatedStyle(() => ({ transform: [{ translateY: ty.get() }] }));
  const [now, setNow] = useState(() => Date.now());
  const [focus, setFocus] = useState<Focus>(null);
  const [pad, setPad] = useState<PadState | null>(null);
  const [bubble, setBubble] = useState<{ i: number; row: number } | null>(null);
  const [banner, setBanner] = useState<Banner>(null);
  const [cap, setCap] = useState<{ kg: number; au: string } | null>(null);
  const [undo, setUndo] = useState<{ text: string; run: () => void } | null>(null);
  const [optim, setOptim] = useState<Optim>({});
  const asked = useRef(new Set<string>());
  const scroll = useHaut(); const ys = useRef<Record<number, number>>({});
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  useEffect(() => { if (!banner) return; const to = setTimeout(() => setBanner(null), 3000); return () => clearTimeout(to); }, [banner]);
  useEffect(() => { if (!undo) return; const to = setTimeout(() => setUndo(null), 5000); return () => clearTimeout(to); }, [undo]);
  // valeurs « optimistes » le temps que le moteur web renvoie la séance (évite de noter deux fois la même ligne en touchant vite)
  const exOf = (i: number): LiveEx => (optimLive(optim[i], live.ex[i], now) ? { ...live.ex[i], sets: optim[i].sets, pend: optim[i].pend } : live.ex[i]);
  // livres : cran de 5 lb (en kg pour les règles du tableau) ; le pavé, lui, compte en lb (padStepOf)
  const stepOf = (e: LiveEx) => (isLb() ? STEP_LB * LB : stepFor(e.eq, vm!.inc, vm!.plateMin));
  const padStepOf = (e: LiveEx, f: string) => (isLb() && f === 'w' ? STEP_LB : stepOf(e));
  type Edit = { i: number; rows: Row[]; sets: SetRow[] };
  const rowsOf = (i: number, pend?: Pend[], sets?: SetRow[]) => { const e = exOf(i), mt = e.mt ?? 'wr';
    const rows = buildRows({ sets: sets ?? e.sets, pend: pend ?? e.pend, prev: e.prev?.sets ?? null, planK: e.planK, planN: e.planN, sug: mt === 'wr' ? e.sug : null,
      rr: e.rr, mt, step: stepOf(e), eq: e.eq, sib: e.sib, bw: e.bw, start: e.start, bar: e.bar?.kg });
    if (isLb()) rows.forEach(r => { if (!r.logged && !r.typed.w && r.vals.w != null && r.vals.w > 0) r.vals.w = wSnap(r.vals.w); }); // livres : vraies charges en lb (unites.ts)
    return rows; };
  const keep = (i: number, sets: SetRow[], pend: Pend[]) => setOptim(o => ({ ...o, [i]: { sets, pend, at: Date.now() } }));
  const C = vm?.caps ?? {}; // ce que sait faire l'app web en ligne (pas de bouton qui ne ferait rien)

  // ---- chrono d'un exercice en durée (parité web, 17/12) : il suit sa ligne à faire, même si l'exercice est déplacé ----
  const chr = useSyncExternalStore(Chrono.subscribe, Chrono.snap, Chrono.snap), chx = chr.run ?? chr.held;
  const chi = chx?.at && chx.key === `${live.id}:${chx.at.exId}` ? chronoAt(chx.at, live.ex) : -1;
  useEffect(() => { if (chx && chi < 0) Chrono.clear(); }, [chx, chi]); // exercice retiré ou autre séance : rien n'est noté (comme le web)
  const chronoRow = (rows: Row[]) => (chx?.at ? rows.findIndex(r => !r.logged && r.idx === chx.at!.idx) : -1);
  // ■ : le temps s'écrit dans la ligne (en noir, pas validée) ; ▶ reprend de là, ✓ le note
  // from : lignes juste écrites par le pavé (l'état de l'écran ne les a pas encore) ; renvoie les lignes à jour
  const chronoStop = (from?: Edit | null): Edit | null => { if (!chr.run || chi < 0) return null; const same = from?.i === chi ? from : null, rows = same?.rows ?? rowsOf(chi), sets = same?.sets ?? exOf(chi).sets, at = chronoRow(rows), sec = Chrono.pause(); if (at < 0 || sec == null) return null;
    const pend = typePending(rows, at, 'sec', sec); keep(chi, sets, pend); act('pend', { i: chi, pend }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); return { i: chi, sets, rows: rowsOf(chi, pend, sets) }; };
  const chronoGo = (i: number, at: number) => { const typed = focus ? commit() : null, stopped = chronoStop(typed); // un seul à la fois : le temps de l'autre n'est pas perdu
    Rest.stop(); // la série commence : le repos est fini, le chrono prend sa place en bas
    const res = stopped?.i === i ? stopped : typed, rows = res?.i === i ? res.rows : rowsOf(i), row = rows[at]; if (!row || row.logged) return; setFocus(null); setPad(null); setBubble(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (chr.held && chi === i && chr.held.at?.idx === row.idx && chr.held.sec === row.vals.sec) { Chrono.resume(); return; }
    Chrono.start(`${live.id}:${live.ex[i].id}`, row.vals.sec ?? 0, undefined, { at: { i, exId: live.ex[i].id, idx: row.idx } }); };
  // « Annuler » et « Repartir de zéro » : rien n'est noté, la ligne retrouve son objectif (gris s'il était proposé)
  const chronoReset = () => { const h = chx; if (!h || chi < 0) return; const rows = rowsOf(chi), at = chronoRow(rows); Chrono.clear(); if (at < 0) return;
    let pend = typePending(rows, at, 'sec', null); if (h.goal && rowsOf(chi, pend)[at]?.vals.sec !== h.goal) pend = typePending(rows, at, 'sec', h.goal);
    keep(chi, exOf(chi).sets, pend); act('pend', { i: chi, pend }); Haptics.selectionAsync(); };

  // ---- pavé ----
  const colOf = (i: number, f: Field) => colsOf(exOf(i).mt).find(c => c.f === f);
  // écrire la valeur du pavé dans la ligne ; renvoie les lignes à jour (pour un ✓ juste après)
  const commit = (): Edit | null => {
    if (!focus) return null; const { i, row, field } = focus, rows = rowsOf(i), r = rows[row], same = { i, rows, sets: exOf(i).sets };
    if (!pad || pad.fresh || !r) return same;
    const c = colOf(i, field), e = exOf(i);
    if (field === 'r' && isMulti(r.kind)) { const p = parseReps(pad.text); // « 6+3+2 » : r = le total, rp = les mini-séries
      if (r.logged) { const s0 = e.sets[r.idx]; if (!s0 || !p) return same;
        act('edit', { i, j: r.idx, w: s0.w, r: p.r, sec: s0.sec, km: s0.km, rir: s0.rir, kind: r.kind, rp: p.rp });
        const sets = e.sets.map((x, k) => { if (k !== r.idx) return x; const o: SetRow = { ...x, r: p.r }; if (p.rp) o.rp = p.rp; else delete o.rp; return o; });
        keep(i, sets, pendOf(rows)); return { i, sets, rows: rowsOf(i, pendOf(rows), sets) }; }
      const pend = typeReps(rows, row, p); keep(i, e.sets, pend); act('pend', { i, pend }); return { i, sets: e.sets, rows: rowsOf(i, pend) }; }
    const v0 = cellVal(c?.pf ?? field, pad.text), v = field === 'w' && v0 != null && isLb() ? wIn(v0) ?? v0 : v0; // lb tapé → kg en précision pleine
    if (r.logged) { const s0 = e.sets[r.idx]; if (!s0 || v == null) return same;
      const nx = { w: s0.w, r: s0.r, sec: s0.sec, km: s0.km, [field]: v };
      act('edit', { i, j: r.idx, w: nx.w, r: nx.r, sec: nx.sec, km: nx.km, rir: s0.rir, kind: r.kind });
      const sets = e.sets.map((x, k) => (k === r.idx ? { ...x, [field]: v } : x)); keep(i, sets, pendOf(rows)); return { i, sets, rows: rowsOf(i, pendOf(rows), sets) };
    }
    const pend = typePending(rows, row, field, v); keep(i, e.sets, pend); act('pend', { i, pend });
    return { i, sets: e.sets, rows: rowsOf(i, pend) };
  };
  const openCell = (i: number, row: number, field: Field) => {
    if (focus && (focus.i !== i || focus.row !== row || focus.field !== field)) commit();
    const r = rowsOf(i)[row]; if (!r) return; const c = colOf(i, field), v = r.vals[field];
    setFocus({ i, row, field }); setPad({ text: field === 'r' && r.vals.rp ? repsTxt(v, r.vals.rp) : field === 'w' && isLb() ? (v == null ? '' : wNum(v)) : cellTxt(c?.pf ?? field, v), fresh: true }); setBubble(null);
    setTimeout(() => { const y = ys.current[i]; if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y + 120 + row * 48 - 160), animated: true }); }, 50);
  };
  const close = () => { const res = commit(); setFocus(null); setPad(null); return res; };
  const next = () => { if (!focus) return; const res = commit(); const rows = res?.rows ?? rowsOf(focus.i), fields = colsOf(exOf(focus.i).mt).map(c => c.f);
    const todo = rows.map((r, k) => (!r.logged || k === focus.row ? k : -1)).filter(k => k >= 0), nx = nextCell(fields, todo, { row: focus.row, field: focus.field });
    if (!nx) { setFocus(null); setPad(null); return; } openCell(focus.i, nx.row, nx.field); };
  // type de série choisi dans la feuille (décision Séance 8 du 18/12) : une série notée garde ses chiffres ; une ligne à faire en
  // rest-pause / myo-reps ouvre ses reps pour taper « 6+3+2 »
  const setType = (i: number, row: number, k: Kind) => { const rows = rowsOf(i), r = rows[row], e = exOf(i); if (!r || r.kind === k) return;
    if (r.logged) { const s0 = e.sets[r.idx]; act('edit', { i, j: r.idx, w: s0.w, r: s0.r, sec: s0.sec, km: s0.km, rir: k === 'w' ? null : s0.rir, kind: k });
      keep(i, e.sets.map((x, j) => (j === r.idx ? kindPatch(x, k) : x)), pendOf(rows)); return; }
    const pend = setKindPending(rows, row, k); keep(i, e.sets, pend); act('pend', { i, pend });
    if (isMulti(k) && colsOf(e.mt).some(c => c.f === 'r')) setTimeout(() => openCell(i, row, 'r'), 60); };
  // toucher le numéro d'une série : la feuille « Type de série » (avec « Voir le record » si la série en a un, et « Retirer la série »)
  const openType = (i: number, row: number) => { if (focus) close(); const e = exOf(i), r = rowsOf(i)[row]; if (!r) return; setBubble(null); Haptics.selectionAsync();
    const rec = r.logged ? rowRecords({ ...e, mt: e.mt })[r.idx] : null;
    TypeSheet.open({ title: 'Type de série', sub: `${e.name} · ${kindName(r)}`, kind: r.kind, rec: rec ? recordLabel(rec, e.sets[r.idx]) : null,
      pick: k => setType(i, row, k), showRec: () => setBubble({ i, row }), remove: () => remove(i, row) }); };
  const padRir = (v: number | null) => { if (!focus) return; const res = commit(), { i, row } = focus, rows = res?.rows ?? rowsOf(i), r = rows[row], e = exOf(i); if (!r) return;
    if (r.logged) { const s0 = e.sets[r.idx]; act('edit', { i, j: r.idx, w: s0.w, r: s0.r, sec: s0.sec, km: s0.km, rir: v, kind: r.kind }); keep(i, e.sets.map((x, j) => (j === r.idx ? { ...x, rir: v } : x)), pendOf(rows)); return; }
    const pend = typePending(rows, row, 'rir', v); keep(i, e.sets, pend); act('pend', { i, pend }); setPad(p => (p ? { ...p, fresh: true } : p)); };

  // ---- ✓, retirer, ajouter ----
  const askMissing = (k: number, title?: string) => {
    const rows = rowsOf(k), n = missing(rows), e = exOf(k); if (!n) return false;
    ActionSheetIOS.showActionSheetWithOptions({ title: title ?? `${n} série${n > 1 ? 's' : ''} pas faite${n > 1 ? 's' : ''}`, message: `${e.name} · retirées, elles ne sont pas enregistrées (ni comptées « moins bien »)`,
      options: ['Les faire', 'Les retirer', 'Annuler'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
      x => { if (x === 0) { const y = ys.current[k]; if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true }); }
        else if (x === 1) { const old = pendOf(rows); if (chi === k) Chrono.clear(); keep(k, e.sets, []); act('pend', { i: k, pend: [], skip: n });
          setUndo({ text: `${n} série${n > 1 ? 's' : ''} retirée${n > 1 ? 's' : ''}`, run: () => { keep(k, e.sets, old); act('pend', { i: k, pend: old, unskip: n }); } }); } }); // « Annuler » 5 s (décision 7)
    return true;
  };
  // faute de frappe (décision 7, 18/12) : « C'est bon ? » avant de noter un chiffre énorme (règle bigAsk, la même que le web)
  const askBig = (i: number, at: number, a: NonNullable<ReturnType<typeof bigAsk>>) => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert('C’est bon ?', `${exOf(i).name}\n${bigMsg(a, isLb() ? wTxt : undefined)}`, [{ text: 'Corriger', style: 'cancel', onPress: () => openCell(i, at, a.f) }, { text: 'Oui, c’est bon', onPress: () => check(i, at, true) }]); };
  const check = (i: number, at: number, ok = false) => {
    const res = focus?.i === i ? commit() : null, e = exOf(i), mt = e.mt ?? 'wr'; let rows = res?.rows ?? rowsOf(i), row = rows[at]; if (!row) return;
    // ✓ pendant le chrono : arrêter et noter (le bouton « Arrêter et noter » du web)
    const byChrono = !!(chr.run && chi === i && !row.logged && chronoRow(rows) === at);
    if (byChrono && chr.run) { const sec = Chrono.stop(chr.run.key); if (sec != null) { rows = rowsOf(i, typePending(rows, at, 'sec', sec)); row = rows[at]; } }
    setFocus(null); setPad(null); setBubble(null);
    if (row.logged) { // remettre à faire (la ligne garde ses valeurs, en noir)
      const s0 = e.sets[row.idx], back: Pend = { k: row.kind, w: s0.w, r: s0.r, rir: s0.rir ?? null }; if (s0.sec) back.sec = s0.sec; if (s0.km) back.km = s0.km; if (s0.rp && s0.rp.length > 1) back.rp = s0.rp.slice();
      const pend = [back, ...pendOf(rows)]; if (chi === i && chx) Chrono.move(chx.key, [], 1); keep(i, e.sets.filter((_, k) => k !== row.idx), pend); act('del', { i, j: row.idx, pend }); Haptics.selectionAsync(); return;
    }
    if (!canLog(row.vals, mt)) { openCell(i, at, colsOf(mt)[0].f); return; } // pas de charge connue : la taper d'abord
    if (!ok && !byChrono) { const big = bigAsk(row.vals, mt, recordPrior([...(e.dayOther ?? []), ...e.sets].filter(s => !s.wu), e.prior)); if (big) { askBig(i, at, big); return; } } // sans l’échauffement du jour (relecture du 20/12)
    const first = !e.sets.length, { set, pend } = afterLog(rows, at);
    if (chi === i && chx) Chrono.move(chx.key, goneAfterLog(rows, at));
    const full: SetRow = { w: set.w ?? 0, r: set.r ?? 0, rir: set.wu ? null : set.rir ?? null, wu: !!set.wu, t: now, ...(set.sec ? { sec: set.sec } : {}), ...(set.km ? { km: set.km } : {}), ...(set.k ? { k: set.k } : {}), ...(set.rp ? { rp: set.rp } : {}) };
    keep(i, [...e.sets, full], pend);
    act('log', { i, w: full.w, r: full.r, sec: full.sec, km: full.km, rir: full.rir, wu: full.wu, k: full.k, rp: full.rp, pend });
    Feel.setDone(); // son / vibration quand je coche une série (Profil › Sons et vibrations, 19/12)
    const nWork = e.sets.filter(x => !x.wu).length + (full.wu ? 0 : 1), nx = pend.find(x => x.k !== 'w');
    // la voix (si elle est allumée) annonce à la fin du repos la série suivante, avec la charge prévue si on la connaît
    if (full.wu || e.ssRest !== false) Rest.start(e.id, full.wu ? 60 : e.rest, nextLabel(e.name, full.wu ? nWork + 1 : nWork + 1), restSpeech(e.name, nWork + 1, nx ? +(nx.w ?? 0) : null, nx ? +(nx.r ?? 0) : null));
    // records : très gros record (plein écran, une fois par séance), sinon bandeau doré
    const todayMax = Math.max(0, ...[...(e.dayOther ?? []), ...e.sets].filter(x => !x.wu).map(x => +(x.w ?? 0) || 0));
    const c = mt === 'wr' && !full.wu ? capCrossed(e.id, full.w, full.r, e.prior && e.prior.nR > 0 ? e.prior.maxW : null, todayMax) : null;
    const rk = liveRecordKind(full, full.wu, e, mt);
    if (c != null && !capShown.has(live.id)) { capShown.add(live.id); setCap({ kg: c, au: RECORD_CAPS[e.id].au }); recordFx({ snd: vm!.recSnd, vib: vm!.recVib }, true); }
    else if (rk) {
      const before = recordBefore(rk, e.best?.all ?? null, [...(e.dayOther ?? []), ...e.sets.filter(x => e.wuStats || !x.wu)]);
      const sc = (x: { w?: number; r?: number; sec?: number; km?: number }) => setScore(x, mt, e.bw) || 0, a = sc(full), b = before ? sc(before) : 0;
      setBanner({ name: e.name, label: recordLabel(rk, full), before: before ? recSet(before, mt) : null, after: recSet(full, mt), ratio: a > 0 && b > 0 ? Math.min(1, b / a) : 0.8 });
      recordFx({ snd: vm!.recSnd, vib: vm!.recVib });
    }
    // séries pas faites de l'exercice d'avant : demandées en passant à l'exercice suivant (une fois par exercice)
    if (first) for (let k = 0; k < i; k++) { const o = exOf(k), key = `${live.id}:${k}:${o.id}`;
      if (o.hidden || o.dropped || asked.current.has(key) || !o.sets.length || (o.ss && o.ss === e.ss)) continue;
      if (missing(rowsOf(k))) { asked.current.add(key); setTimeout(() => askMissing(k), 400); break; } }
  };
  const remove = (i: number, at: number) => {
    const typed = focus ? commit() : null, res = typed?.i === i ? typed : null, rows = res?.rows ?? rowsOf(i), row = rows[at], e = { ...exOf(i), sets: res?.sets ?? exOf(i).sets }; if (!row) return; setFocus(null); setPad(null); setBubble(null);
    const name = kindSay(row);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    if (row.logged) { const s0 = e.sets[row.idx], pend = pendOf(rows); keep(i, e.sets.filter((_, k) => k !== row.idx), pend); act('del', { i, j: row.idx, pend });
      setUndo({ text: `${name} retirée`, run: () => { keep(i, e.sets, pend); act('ins', { i, j: row.idx, set: s0, pend }); } }); return; }
    const old = pendOf(rows), pend = removePending(rows, at), after = chi === i && chx?.at && chx.at.idx > row.idx ? chx.key : null; if (chi === i && chx) Chrono.move(chx.key, [row.idx]); keep(i, e.sets, pend); act('pend', { i, pend });
    setUndo({ text: `${name} retirée`, run: () => { if (after) Chrono.move(after, [], 1); keep(i, e.sets, old); act('pend', { i, pend: old }); } });
  };
  const add = (i: number) => { const res = focus ? close() : null, cur = res?.i === i ? res : null, pend = addRow(cur?.rows ?? rowsOf(i)); keep(i, cur?.sets ?? exOf(i).sets, pend); act('pend', { i, pend }); Haptics.selectionAsync(); };
  useEffect(() => { closer.current = focus ? close : null; });

  // ---- en-tête ----
  const base = live.durBase ?? live.start, durMs = (live.paused ?? now) - base;
  const ask = !live.paused && live.lastAct && !(live.askOff && live.askOff >= live.lastAct) && now - live.lastAct >= 15 * 60000 ? { since: live.lastAct, min: Math.floor((now - live.lastAct) / 60000) } : live.ask ?? null;
  const pause = () => { Haptics.selectionAsync(); call('pause').catch(echec); };
  const resume = () => { Haptics.selectionAsync(); call('resume').catch(echec); };
  // barre du bas (choix B, 17/12) : ses boutons font la même chose que ■ / ▶ / ✓ de la ligne
  const barRows = chi >= 0 ? rowsOf(chi) : null, barAt = barRows ? chronoRow(barRows) : -1;
  const barLabel = chi >= 0 && barAt >= 0 ? `${exOf(chi).name} · série ${barRows![barAt].label}` : '';
  useEffect(() => {
    if (!barLabel) { ChronoBar.set(null); return; }
    ChronoBar.set({ label: barLabel,
      pause: () => { chronoStop(focus ? close() : null); },
      resume: () => { if (barAt >= 0) chronoGo(chi, barAt); },
      finish: () => { if (barAt >= 0) check(chi, barAt); },
      reset: chronoReset });
  });
  useEffect(() => () => ChronoBar.set(null), []);
  const cancel = () => Alert.alert('Abandonner la séance ?', 'Les séries notées seront supprimées.', [{ text: 'Non', style: 'cancel' }, { text: 'Oui, supprimer', style: 'destructive', onPress: () => { Rest.stop(); Chrono.clear(); act('cancel'); } }]);
  const fixDur = () => Alert.prompt('Corriger la durée', 'Durée de la séance en minutes (les pauses restent enlevées)', [{ text: 'Annuler', style: 'cancel' },
    { text: 'Enregistrer', onPress: (v?: string) => { const m = parseFloat(String(v || '').replace(',', '.')); if (m >= 0) call('setDur', m).catch(echec); } }], 'plain-text', String(Math.round(durMs / 60000)), 'number-pad');
  const note = () => Alert.prompt('Note de séance', 'Sensations, douleurs, machine prise…', [{ text: 'Annuler', style: 'cancel' }, { text: 'Enregistrer', onPress: (v?: string) => { call('note', v ?? '').catch(echec); } }], 'plain-text', live.notes ?? '');
  const today = () => ActionSheetIOS.showActionSheetWithOptions({ title: 'Réglages de cette séance', message: 'Pour aujourd’hui seulement',
    options: [`Noter le RIR : ${live.rirToday === false ? 'non' : 'oui'}`, `Séance légère (décharge) : ${live.light ? 'oui' : 'non'}`, 'OK'], cancelButtonIndex: 2 },
    i => { if (i === 0) call('todaySet', 'rir', live.rirToday === false).catch(echec); else if (i === 1) call('todaySet', 'light', !live.light).catch(echec); });
  // « Ma salle », lot D (11/12) : le lieu du jour. Feuille iOS « Où t'entraînes-tu aujourd'hui ? » : les trois lieux, « habituel » sur le lieu
  // habituel, une coche sur celui d'aujourd'hui ; le choix vaut pour cette séance seulement
  const lieuJour = () => { const L = live.lieu; if (!L) return; const O = LIEUX;
    Haptics.selectionAsync();
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Où t’entraînes-tu aujourd’hui ?', message: 'Seulement pour cette séance. Ton lieu habituel ne change pas.',
      options: [...O.map(([k, n]) => `${k === L.id ? '✓ ' : ''}${n}${k === L.hab ? ' · habituel' : ''}`), 'Annuler'], cancelButtonIndex: 3 },
      i => { if (i < 3 && O[i][0] !== L.id) call('lieuSet', O[i][0]).catch(echec); }); };
  const openDay = () => { if (navOnce()) router.push({ pathname: '/jour-seance', params: { k: live.day } }); };
  const more = () => {
    const items: [string, () => void][] = [];
    if (C.pause) items.push([live.paused ? 'Reprendre la séance' : 'Mettre en pause', () => { if (live.paused) resume(); else pause(); }]);
    if (C.pause) items.push(['Corriger la durée', fixDur]);
    if (C.day && live.day) items.push(['Changer la date', openDay]);
    items.push(['Note de séance', note]);
    if (live.kcal) items.push(['Calories de la séance', () => router.push('/calories')]);
    if (C.today) items.push(['Réglages de cette séance', today]);
    items.push(['Abandonner la séance', cancel]);
    ActionSheetIOS.showActionSheetWithOptions({ title: `${live.name} · ${fmtDur(durMs)}`, options: [...items.map(x => x[0]), 'Annuler'], destructiveButtonIndex: items.length - 1, cancelButtonIndex: items.length }, i => { if (i < items.length) items[i][1](); });
  };
  const timer = () => { const T = [60, 90, 120, 180]; const r = Rest.stop;
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Minuteur de repos', options: [...T.map(x => (x % 60 ? `${Math.floor(x / 60)} min ${x % 60}` : `${x / 60} min`)), 'Arrêter le minuteur', 'Annuler'], destructiveButtonIndex: T.length, cancelButtonIndex: T.length + 1 },
      k => { if (k < T.length) Mn.ask(() => Rest.start('minuteur', T[k], 'Minuteur')); else if (k === T.length) r(); }); };
  const shown = live.ex.map((e, i) => ({ e, i })).filter(x => !x.e.hidden);
  const finish = () => {
    chronoStop(focus ? close() : null); // ce qui est tapé et le temps du chrono sont gardés dans leurs lignes
    const L = shown.map(({ i }) => ({ i, n: missing(rowsOf(i)) })).filter(x => x.n > 0), n = L.reduce((a, x) => a + x.n, 0);
    const go = () => { if (navOnce()) router.push('/terminer'); };
    if (!n) { go(); return; }
    const opts = ['Les faire', 'Les retirer', ...(C.unchecked && vm!.prog ? ['Les garder pour la prochaine fois'] : []), 'Annuler'];
    ActionSheetIOS.showActionSheetWithOptions({ title: `${n} série${n > 1 ? 's' : ''} pas faite${n > 1 ? 's' : ''}`, message: L.map(x => `${exOf(x.i).name} : ${x.n}`).join(' · '), options: opts, destructiveButtonIndex: 1, cancelButtonIndex: opts.length - 1 },
      k => { if (k === 0) { const y = ys.current[L[0].i]; if (live.ex[L[0].i].done) act('reopen', { i: L[0].i }); if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true }); }
        else if (k === 1) { const olds = L.map(x => ({ ...x, sets: exOf(x.i).sets, pend: pendOf(rowsOf(x.i)) })); Chrono.clear(); L.forEach(x => { keep(x.i, exOf(x.i).sets, []); act('pend', { i: x.i, pend: [], skip: x.n }); });
          setUndo({ text: `${n} série${n > 1 ? 's' : ''} retirée${n > 1 ? 's' : ''}`, run: () => olds.forEach(x => { keep(x.i, x.sets, x.pend); act('pend', { i: x.i, pend: x.pend, unskip: x.n }); }) }); setTimeout(go, 150); }
        else if (k === 2 && opts.length === 4) go(); });
  };
  const tot = liveTotals(shown.map(({ i }) => exOf(i)));
  const fe = focus ? exOf(focus.i) : null, frows = focus ? rowsOf(focus.i) : null, fr = frows && focus ? frows[focus.row] : null;
  const fcol = focus ? colOf(focus.i, focus.field) : null;
  const fpf = focus?.field === 'r' && fr && isMulti(fr.kind) ? 'rp' : fcol?.pf ?? focus?.field ?? 'w', fval = !focus || !fr ? null : pad && !pad.fresh ? cellVal(fpf, pad.text) : fr.vals[focus.field] ?? null; // valeur affichée dans la case ouverte
  const padH = usePadH();

  return (
    <Reanimated.View style={[StyleSheet.absoluteFill, s.sheet, { backgroundColor: t.page }, sheetSt]} onAccessibilityEscape={reduce}>
      <GestureDetector gesture={pan}>
      <View style={[s.hdrWrap, { paddingTop: ins.top, backgroundColor: t.page, borderColor: t.line }]}>
      {/* poignée : la séance se glisse vers le bas (comme une feuille iOS) */}
      <View style={[s.grab, { backgroundColor: t.line }]} />
      <View style={s.hdr}>
        <Pressable onPress={reduce} hitSlop={8} style={s.hBtn} accessibilityRole="button" accessibilityLabel="Réduire la séance (elle continue)" accessibilityHint="Elle reste en bas de l’écran, au-dessus des onglets. On peut aussi glisser l’écran vers le bas.">
          <SymbolView name="chevron.down" size={20} tintColor={t.text} fallback={<Text style={{ color: t.text, fontSize: 20 }}>⌄</Text>} />
        </Pressable>
        <Pressable onPress={more} style={s.hMid} accessibilityRole="button" accessibilityLabel={`${live.name}, ${fmtDur(durMs)}. Pause, durée, note, réglages`}>
          <Text style={[s.hTitle, { color: t.text }]} numberOfLines={1}>{live.name} ▾</Text>
          <Text style={[s.hClock, { color: live.paused ? t.fn.warn : t.muted }]}>{live.paused ? '❙❙ en pause' : clockOf(durMs)}</Text>
        </Pressable>
        <Pressable onPress={timer} hitSlop={8} style={[s.hBtn, s.hTimer, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel="Minuteur de repos">
          <SymbolView name="timer" size={18} tintColor={t.text} fallback={<Text style={{ color: t.text }}>⏱</Text>} />
        </Pressable>
        <Pressable onPress={finish} style={[s.hFinish, { backgroundColor: t.action }]} accessibilityRole="button" accessibilityLabel="Terminer la séance">
          <Text style={[s.hFinishTxt, { color: t.onAction }]}>Terminer</Text>
        </Pressable>
      </View>
      </View>
      </GestureDetector>
      {/* tirer la liste vers le bas, tout en haut, puis lâcher : la séance se réduit aussi */}
      <ScrollView ref={scroll} contentInsetAdjustmentBehavior="never" keyboardShouldPersistTaps="handled" contentContainerStyle={[s.list, { paddingBottom: (focus ? padH : 0) + 120 }]}
        onScrollEndDrag={e => { if (e.nativeEvent.contentOffset.y < -80) reduce(); }}>
        <View style={s.pills}>
        {/* séance d'un autre jour : son jour toujours visible (un tap = le changer) */}
        {!!live.day && !!vm!.today && live.day !== vm!.today && (
          <Pressable onPress={openDay} hitSlop={6} style={[s.lieu, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel={`Date de la séance : ${dayLabel(live.day, vm!.today)}. Changer`}>
            <Text style={[s.lieuTxt, { color: t.text }]}>📅 {dayLabel(live.day, vm!.today)} ▾</Text>
          </Pressable>
        )}
        {!!live.lieu && (
          <Pressable onPress={lieuJour} hitSlop={6} style={[s.lieu, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel={`Lieu d’aujourd’hui : ${live.lieu.txt}. Changer`}>
            <Text style={[s.lieuTxt, { color: t.text }]}>{LIEU_EMO[live.lieu.id] || ''} Aujourd’hui : {live.lieu.txt} ▾</Text>
          </Pressable>
        )}
        </View>
        <View style={[s.stats, { borderColor: t.line }]} accessible accessibilityLabel={`Durée ${fmtDur(durMs)}, volume ${isLb() ? `${wVol(tot.raw)} livres` : `${tot.vol} kilos`}, ${tot.n} séries`}>
          <Stat t={t} k="Durée" v={fmtDur(durMs)} /><Stat t={t} k="Volume" v={isLb() ? `${wVol(tot.raw).toLocaleString('fr-FR')} lb` : `${tot.vol.toLocaleString('fr-FR')} kg`} /><Stat t={t} k="Séries" v={String(tot.n)} />
        </View>
        {live.paused ? (
          <View style={[s.pbanner, { backgroundColor: t.hero }]}>
            <View style={{ flex: 1 }}><Text style={[s.pbT, { color: t.onHero }]}>❙❙ Séance en pause · {fmtDur(now - live.paused)}</Text><Text style={[s.pbS, { color: t.onHero }]}>le chrono de la séance est arrêté · noter une série reprend toute seule</Text></View>
            <Pressable onPress={resume} style={[s.pbBtn, { backgroundColor: t.roles.pastel }]} accessibilityRole="button"><Text style={[s.pbBtnT, { color: t.roles.hero }]}>Reprendre</Text></Pressable>
          </View>
        ) : ask ? (
          <View style={[s.ask, { backgroundColor: t.card, borderColor: t.roles.soft }]}>
            <Text style={[s.pbT, { color: t.text }]}>Pas de série depuis {fmtDur(ask.min * 60000).replace(/ /g, '\u00a0')}</Text><Text style={[s.pbS, { color: t.muted }]}>On met la séance en pause ?</Text>
            <View style={s.askRow}>
              <Pressable onPress={() => { Haptics.selectionAsync(); call('pause', ask.since).catch(echec); }} style={[s.askBtn, { backgroundColor: t.action }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: t.onAction }]}>Pause depuis {fmtDur(ask.min * 60000).replace(/ /g, '\u00a0')}</Text></Pressable>
              <Pressable onPress={() => call('askOff').catch(echec)} style={[s.askBtn, { backgroundColor: t.sunken }]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: t.text }]}>Je continue</Text></Pressable>
            </View>
          </View>
        ) : null}
        {!!live.warm && <WarmCard warm={live.warm} t={t} />}
        {shown.map(({ e: e0, i }) => { const e = exOf(i), rows = rowsOf(i);
          return (
            <View key={`${live.id}-${i}-${e0.id}`} onLayout={ev => { ys.current[i] = ev.nativeEvent.layout.y; }}>
              <ExerciseBlock ex={e} i={i} t={t} rows={rows} recs={rowRecords({ ...e, mt: e.mt })} all={live.ex} ssOk={!!C.ss}
                focus={focus?.i === i ? { row: focus.row, field: focus.field } : null} pad={focus?.i === i ? pad : null} bubble={bubble?.i === i ? bubble.row : null}
                chrono={chi === i && chx ? { row: chronoRow(rows), on: !!chr.run, key: chx.key, goal: chx.goal, sec: chr.held?.sec ?? 0 } : null}
                onChrono={row => Mn.ask(() => chronoGo(i, row))} onChronoStop={() => { chronoStop(focus ? close() : null); }} onChronoCancel={chronoReset}
                onRemoved={text => setUndo({ text, run: () => { call('unremoveEx').catch(echec); } })}
                onCell={(row, f) => openCell(i, row, f)} onCheck={row => check(i, row)} onRemove={row => remove(i, row)} onAdd={() => add(i)} onRec={row => setBubble(row == null ? null : { i, row })} onNum={row => openType(i, row)} onDone={() => { const res = focus?.i === i ? close() : null; if (chi === i) chronoStop(res); act('done', { i }); Haptics.selectionAsync(); }} />
            </View>
          );
        })}
        <Pressable onPress={() => { if (navOnce()) router.push('/ajout-exercice'); }} style={[s.addEx, { borderColor: t.roles.soft }]} accessibilityRole="button">
          <Text style={[s.addExTxt, { color: t.accent }]}>+ Ajouter un exercice</Text>
        </Pressable>
        {!!live.notes && <Pressable onPress={note} style={[s.ask, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="button"><Text style={[s.pbS, { color: t.muted }]}>📝 Note de séance</Text><Text style={{ color: t.text }}>{live.notes}</Text></Pressable>}
      </ScrollView>
      {focus && fe && fr && fcol && pad && (
        <NumPad t={t} bottom={0} field={fpf} info={fe.mt === 'dist' ? fmtPace(focus.field === 'km' ? fval : fr.vals.km, focus.field === 'sec' ? fval : fr.vals.sec) : null} label={`${fcol.lab} · ${kindName(fr)}`}
          step={padStepOf(fe, focus.field)} kind={fr.kind} showRir={live.rirToday !== false && !fe.rirOff && (fe.mt ?? 'wr') !== 'time' && (fe.mt ?? 'wr') !== 'dist'} rir={fr.rir}
          plates={(fe.mt ?? 'wr') === 'wr' && fe.bar && focus.field === 'w' ? { total: pad.fresh ? (isLb() ? wShow(fr.vals.w ?? 0) ?? 0 : fr.vals.w ?? 0) : padNum(pad.text) ?? 0, bar: fe.bar.kg == null ? null : isLb() ? wShow(fe.bar.kg) ?? null : fe.bar.kg } : null}
          onKey={k => setPad(p => (p ? padKey(p, k, fpf) : p))}
          onStep={d => setPad(p => { if (fpf === 'rp') { const q = parseReps(p && !p.fresh ? p.text : repsTxt(fr.vals.r, fr.vals.rp)), L = q ? q.rp ?? [q.r] : [0]; // − / + : la dernière mini-série
              L[L.length - 1] = Math.max(0, L[L.length - 1] + d); return { text: L.join('+'), fresh: false }; }
            const lb = fpf === 'w' && isLb(), cur = p && !p.fresh ? cellVal(fpf, p.text) : lb ? wShow(fr.vals.w) : fr.vals[focus.field];
            return { text: cellTxt(fpf, stepBy(cur ?? 0, padStep(fpf, padStepOf(fe, focus.field)), d)), fresh: false, man: fpf === 'min' }; })}
          onRir={padRir} onNext={next} onClose={close} />
      )}
      {banner && (
        <View pointerEvents="none" style={[s.banner, { top: ins.top + 6, backgroundColor: t.fn.record }]} accessibilityLiveRegion="polite"
          accessibilityLabel={`Nouveau record ! ${banner.name}, ${banner.label}. ${banner.before ? `Avant ${banner.before}, ` : ''}maintenant ${banner.after}`}>
          <Text style={s.bnT}>🏆 Nouveau record !</Text>
          {/* le type de record reste toujours visible : seul un nom d'exercice trop long est coupé */}
          <View style={s.bnRow}><Text style={[s.bnS, { flexShrink: 1 }]} numberOfLines={1}>{banner.name}</Text><Text style={s.bnS}>· {banner.label}</Text></View>
          {banner.before && <View style={s.bnRow}><Text style={s.bnK}>avant</Text><View style={[s.bnBar, { width: `${Math.round(banner.ratio * 62)}%`, opacity: 0.55 }]} /><Text style={s.bnV}>{banner.before}</Text></View>}
          <View style={s.bnRow}><Text style={s.bnK}>maintenant</Text><View style={[s.bnBar, { width: '62%' }]} /><Text style={s.bnV}>{banner.after}</Text></View>
        </View>
      )}
      {undo && (
        <View style={[s.undo, { bottom: (focus ? padH : 0) + 84, backgroundColor: t.text }]} accessibilityLiveRegion="polite">
          <Text style={[s.undoTxt, { color: t.page }]}>{undo.text}</Text>
          <Pressable onPress={() => { undo.run(); setUndo(null); Haptics.selectionAsync(); }} hitSlop={10} accessibilityRole="button"><Text style={[s.undoBtn, { color: t.page }]}>Annuler</Text></Pressable>
        </View>
      )}
      {cap && <CapScreen t={t} kg={cap.kg} au={cap.au} onClose={() => setCap(null)} />}
    </Reanimated.View>
  );
}

const lieuName = (k: string) => LIEUX.find(x => x[0] === k)?.[1] ?? k;
const clockOf = (ms: number) => { const x = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), sec = x % 60, p = (v: number) => String(v).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`; };
const fmtDur = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
function Stat({ t, k, v }: { t: Tokens; k: string; v: string }) {
  return <View style={s.stat}><Text style={[s.statK, { color: t.muted }]}>{k}</Text><Text style={[s.statV, { color: t.text }]}>{v}</Text></View>;
}

// Très gros record (paliers ronds, src/data/record-caps.ts) : plein écran, confettis courts, Continuer / Partager
const CONF = ['#E8C15A', '#F2867C', '#6CC495', '#8DB2F0', '#B99AEE', '#F0B44C'];
function CapScreen({ t, kg, au, onClose }: { t: Tokens; kg: number; au: string; onClose: () => void }) {
  // confettis tirés une seule fois (initialisation paresseuse de l'état : rien de recalculé à chaque rendu)
  const W = Dimensions.get('window'), [bits] = useState(() => Array.from({ length: 36 }, (_, k) => ({ x: Math.random() * W.width, d: 900 + Math.random() * 900, c: CONF[k % CONF.length], r: Math.random() * 360, a: new Animated.Value(0) })));
  useEffect(() => { Animated.stagger(25, bits.map(b => Animated.timing(b.a, { toValue: 1, duration: b.d, easing: Easing.out(Easing.quad), useNativeDriver: true }))).start(); }, [bits]);
  return (
    <View style={[StyleSheet.absoluteFill, s.cap, { backgroundColor: t.hero }]} accessibilityViewIsModal>
      {bits.map((b, k) => <Animated.View key={k} style={[s.conf, { left: b.x, backgroundColor: b.c, transform: [{ translateY: b.a.interpolate({ inputRange: [0, 1], outputRange: [-30, W.height * 0.7] }) }, { rotate: `${b.r}deg` }], opacity: b.a.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }) }]} />)}
      <Text style={[s.capSup, { color: t.fn.record }]}>PREMIÈRE FOIS</Text>
      <Text style={[s.capBig, { color: t.onHero }]}>{kg} kg</Text>
      <Text style={[s.capSub, { color: t.onHero }]}>{au}</Text>
      <View style={s.capRow}>
        <Pressable onPress={onClose} style={[s.capBtn, { backgroundColor: t.roles.pastel }]} accessibilityRole="button"><Text style={[s.capBtnT, { color: t.roles.hero }]}>Continuer</Text></Pressable>
        <Pressable onPress={() => Share.share({ message: `Première fois : ${kg} kg ${au} 🏆` }).catch(() => {})} style={[s.capBtn, { backgroundColor: '#ffffff22' }]} accessibilityRole="button"><Text style={[s.capBtnT, { color: t.onHero }]}>Partager</Text></Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: -4 } },
  hdrWrap: { paddingBottom: space[2], borderBottomWidth: StyleSheet.hairlineWidth },
  grab: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, marginTop: 2, marginBottom: 2 },
  hdr: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[3] },
  hBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  hTimer: { borderRadius: radius.sm },
  hMid: { flex: 1, minHeight: 44, justifyContent: 'center' },
  hTitle: { fontSize: font.lg, fontWeight: '800' },
  hClock: { fontSize: font.sm, fontWeight: '600', fontVariant: ['tabular-nums'] },
  hFinish: { borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  hFinishTxt: { fontSize: font.md, fontWeight: '800' },
  stats: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: space[3] },
  lieu: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: space[3], paddingVertical: 7, minHeight: 34, justifyContent: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  lieuTxt: { fontSize: font.sm, fontWeight: '700' },
  stat: { flex: 1 }, statK: { fontSize: font.xs, fontWeight: '600' }, statV: { fontSize: font.lg, fontWeight: '800', fontVariant: ['tabular-nums'] },
  banner: { position: 'absolute', left: space[3], right: space[3], borderRadius: radius.lg, padding: space[3], gap: 3, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  bnT: { color: '#1F1400', fontSize: font.lg, fontWeight: '900' }, bnS: { color: '#1F1400', fontSize: font.sm, fontWeight: '600' },
  bnRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] }, bnK: { color: '#1F1400', fontSize: 11, fontWeight: '700', width: 70 },
  bnBar: { height: 8, borderRadius: 4, backgroundColor: '#1F1400' }, bnV: { color: '#1F1400', fontSize: font.sm, fontWeight: '800' },
  undo: { position: 'absolute', left: space[4], right: space[4], borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[3], flexDirection: 'row', alignItems: 'center' },
  undoTxt: { flex: 1, fontSize: font.md, fontWeight: '600' }, undoBtn: { fontSize: font.md, fontWeight: '800' },
  cap: { alignItems: 'center', justifyContent: 'center', gap: space[2], zIndex: 10 },
  conf: { position: 'absolute', top: 0, width: 8, height: 14, borderRadius: 2 },
  capSup: { fontSize: font.md, fontWeight: '900', letterSpacing: 2 }, capBig: { fontSize: 64, fontWeight: '900' }, capSub: { fontSize: font.xl, fontWeight: '700' },
  capRow: { flexDirection: 'row', gap: space[3], marginTop: space[6] }, capBtn: { borderRadius: radius.md, paddingVertical: space[3], paddingHorizontal: space[5] }, capBtnT: { fontSize: font.lg, fontWeight: '800' },
  pbanner: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: radius.md, padding: space[3], marginBottom: space[3] },
  pbT: { fontSize: font.md, fontWeight: '700' }, pbS: { fontSize: font.sm, opacity: 0.9, marginTop: 2 },
  pbBtn: { borderRadius: radius.pill, paddingVertical: space[2], paddingHorizontal: space[4] }, pbBtnT: { fontSize: font.md, fontWeight: '700' },
  ask: { borderWidth: 1.5, borderRadius: radius.md, padding: space[3], marginBottom: space[3], gap: 2 },
  // boutons de réponse (carte « Pas de série depuis… ») : texte centré dans la case, même sur 2 lignes ou avec le gros texte (06/12)
  followHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  askRow: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  askBtn: { flex: 1, minHeight: 48, borderRadius: radius.md, paddingVertical: space[2], paddingHorizontal: space[3], alignItems: 'center', justifyContent: 'center' },
  askBtnT: { textAlign: 'center' },
  chip: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingVertical: space[2], paddingHorizontal: space[4] },
  chipTxt: { fontSize: font.md, fontWeight: '700' },
  sup: { fontSize: font.xs, fontWeight: '700', letterSpacing: 0.8, opacity: 0.85 },
  more: { alignSelf: 'center', paddingVertical: space[2] },
  startRow: { flexDirection: 'row', gap: space[2], alignItems: 'stretch' },
  pastBtn: { width: 56, backgroundColor: '#ffffff22', justifyContent: 'center' },
  line: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[3], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  lineT: { fontSize: font.md, fontWeight: '700' }, lineS: { fontSize: font.sm, fontWeight: '600' },
  genHead: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }, badgeT: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  moreTxt: { fontSize: font.md, fontWeight: '700' },
  gen: { marginBottom: -space[3] },
  past: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: space[3] }, pastTxt: { fontSize: font.sm, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[3] },
  muted: { fontSize: font.sm },
  list: { padding: space[4], gap: space[3] },
  kcal: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: -space[2] },
  kcalTxt: { flex: 1, fontSize: font.sm, lineHeight: 18 },
  prog: { borderRadius: radius.lg, padding: space[5], gap: space[1] },
  progName: { fontSize: font.xxl, fontWeight: '800' },
  progSub: { fontSize: font.md, opacity: 0.85 },
  progLink: { fontWeight: '700', textDecorationLine: 'underline' },
  progLinkHit: { alignSelf: 'flex-start', paddingVertical: 6, marginVertical: -6 }, // zone de toucher ≈ 44 pt de haut sans changer la mise en page
  progBtn: { marginTop: space[4], borderRadius: radius.md, paddingVertical: space[3], alignItems: 'center' },
  progBtnTxt: { fontSize: font.lg, fontWeight: '700' },
  addEx: { borderRadius: radius.md, borderWidth: 1.5, borderStyle: 'dashed', paddingVertical: space[4], alignItems: 'center' },
  addExTxt: { fontSize: font.md, fontWeight: '700' },
  finish: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  finishTxt: { fontSize: font.lg, fontWeight: '700' },
  cancel: { textAlign: 'center', fontSize: font.sm, paddingVertical: space[3] },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '92%', borderRadius: 24, paddingHorizontal: space[4], paddingVertical: space[3] },
  toastTxt: { fontSize: font.sm, fontWeight: '600' },
});
