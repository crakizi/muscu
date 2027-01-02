import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Animated, AppState, Dimensions, Easing, Pressable, ScrollView, type ScrollViewInstance, Share, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Reanimated, { Easing as REasing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { TabHead } from '@/components/tab-head';
import { act, call, goWeb, type LiveEx, openLive, openSeanceWeb, type PdDone, reduceLive, type SetRow, showWebTab, startSeance, useSeance, useShell } from '@/data/bridge';
import { Chrono, ChronoBar, chronoAt } from '@/data/chrono';
import '@/data/chrono-run';
import { Ended } from '@/data/ended';
import { Effacee, fsAsk, fsTick } from '@/data/fin-seance';
import { Kettle } from '@/components/kettle';
import { finir } from '@/screens/terminer/finir';
import { fmtPace, liveRecordKind, recordLabel, recordPrior, setScore } from '@/data/measure';
import { navOnce } from '@/data/once';
import { cellTxt, cellVal, type Field, nextCell, padAct, PadGoAt, padKey, padNum, padStep, type PadState, stepBy } from '@/data/pad';
import { dayLabel } from '@/data/past-day';
import { setPlateMin } from '@/data/plates';
import { isLb, LB, setUnits, STEP_LB, wIn, wNum, wShow, wSnap, wTxt, wVol } from '@/data/unites';
import { RappelParti, rappelVide } from '@/data/rappel';
import { capCrossed, RECORD_CAPS } from '@/data/record-caps';
import { Feel, Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { recordFx } from '@/data/record-fx';
import { dayRecords, recordBefore, recSet, rowRecords } from '@/data/records-live';
import { Rest, useRest } from '@/data/rest';
import { nextLabel } from '@/data/rest-logic';
import { restSpeech } from '@/data/sons';
import { dragReduces } from '@/data/shell';
import { LIEU_EMO, lieuOf, LIEUX, StartLieu } from '@/data/start-lieu';
import { addRow, afterLog, bigAsk, bigMsg, buildRows, canLog, goneAfterLog, isMulti, type Kind, kindName, kindPatch, kindSay, liveTotals, missing, parseReps, type Pend, pendOf, removePending, repsTxt, rirGoal, type Row, setKindPending, stepFor, typePending, typeReps } from '@/data/seance-rows';
import { CreatCard } from '@/screens/nutrition/complements';
import { tr } from '@/data/i18n';
import { sxGroup, sxLast, sxShort, sxTourEnd, sxTours } from '@/data/superset-tours';
import { Chevron } from '@/screens/seance/chevron';
import { type EffortCell, type EffortOpen, EffortSheet } from '@/screens/seance/effort';
import { cd as cdCall, type CdOpen, ChargeSheet } from '@/screens/seance/charge';
import { MonteeSheet, type MtOpen, mt as mtCall } from '@/screens/seance/montee';
import { colsOf, ExerciseBlock } from '@/screens/seance/exercise-block';
import { Glow } from '@/screens/seance/glow';
import { Calendrier, Minuteur } from '@/screens/seance/icones';
import { type Look, lookTokens, relief, useLook } from '@/screens/seance/look';
import { NumPad, usePadH } from '@/screens/seance/numpad';
import { DixMinutes, MoinsDeTemps, pd, type PdOpen, pdOpen, type PdSaid, pdTemps, PendantSheet, Reportes, RestesDe, type Temps } from '@/screens/seance/pendant';
import { RestBar } from '@/screens/seance/rest-bar';
import { type Member, SupersetCard, workRows } from '@/screens/seance/superset-card';
import { type Pick, SupersetSheet } from '@/screens/seance/superset-sheet';
import { EchauffementSheet, wu, WuLigne, type WuOpen, wuOpen } from '@/screens/seance/echauffement';
import { LegereBandeau, SemaineLegere, sl } from '@/screens/seance/legere';
import { WarmCard } from '@/screens/seance/warm-card';
import { TypeSheet } from '@/screens/type-serie';
import { font, radius, space, useTokens, type Tokens } from '@/theme';

// Écran Séance natif (étape 2 de la migration). Les données et les calculs viennent de l'app web (src/data/bridge.ts).
// Look du lot 1 (28/12) : toutes les couleurs viennent de la liste unique (look.ts, useLook) ; « t » = ces mêmes couleurs sous les
// noms du thème, pour les composants partagés avec le reste de l'app (vignette, grand titre, carte créatine).
export function Seance() {
  const L = useLook(), t = lookTokens(L, useTokens('muscu'));
  const { vm, ready } = useSeance();
  const live = vm?.live; const { open } = useShell();
  // Réglages muscu (Profil, livraison D) : plus petit disque = calcul des disques (la cloche : app/index.tsx, sur tous les onglets)
  setPlateMin(vm?.plateMin); setUnits(vm?.uW, vm?.uB); // livres : Profil › Unités (20/12)
  return (
    <View style={{ flex: 1, backgroundColor: L.page }}>
      <Glow L={L} />
      {/* séance en cours : en grand (Live) par-dessus la page de l'onglet Séance (LiveIdle), qu'on voit en la glissant vers le bas ;
          réduite : la page seule, et la pastille au-dessus des onglets (live-pill.tsx) */}
      {!vm ? <Loading t={t} ready={ready} /> : live ? <><LiveIdle t={t} L={L} />{open && <Live t={t} L={L} />}</> : <Choose t={t} L={L} />}
    </View>
  );
}

// Séance ouverte PAR-DESSUS une autre page (pastille, « Reprendre » de l'Accueil, 06/12) : la feuille seule, la page reste dessous
// (on la voit en glissant la séance vers le bas, et on y revient sans qu'elle se recharge)
export function SeanceSheet() {
  const L = useLook(), t = lookTokens(L, useTokens('muscu'));
  const { vm, ready } = useSeance();
  setPlateMin(vm?.plateMin); setUnits(vm?.uW, vm?.uB);
  if (!vm) return <View style={[StyleSheet.absoluteFill, { backgroundColor: L.page }]}><Loading t={t} ready={ready} /></View>;
  return vm.live ? <Live t={t} L={L} /> : null;
}

// fin de séance : « Séance enregistrée 💪 · ≈ 120 kcal » quelques secondes, décidée dans la fenêtre « Terminer la séance ? »
// (livraison 5) ; sur tous les onglets (06/12 : la séance peut être terminée par-dessus une autre page)
export function EndedToast() {
  const t = useTokens('muscu'), ins = useSafeAreaInsets();
  const ended = useSyncExternalStore(Ended.subscribe, Ended.get, Ended.get);
  if (!ended) return null;
  return <View pointerEvents="none" style={[s.toast, { top: ins.top + 8, backgroundColor: t.text }]} accessibilityLiveRegion="polite"><Text style={[s.toastTxt, { color: t.page }]}>{ended.text}</Text></View>;
}

// « Effacer » de la fenêtre « Déjà fini ? » (étape 2, 28/12) : « Séance effacée » avec « Annuler » pendant 5 secondes, sur tous les onglets
// (la séance n'est plus là, son écran non plus). « Annuler » la remet telle qu'elle était.
export function EffaceeToast() {
  const L = useLook(), ins = useSafeAreaInsets();
  const gone = useSyncExternalStore(Effacee.subscribe, Effacee.get, Effacee.get);
  if (!gone) return null;
  return (
    <View style={[s.undo, { bottom: ins.bottom + 84, backgroundColor: L.texte }]} accessibilityLiveRegion="polite">
      <Text style={[s.undoTxt, { color: L.page }]}>{gone.x ? gone.x.text : tr('Séance effacée')}</Text>
      <Pressable onPress={() => { Effacee.hide(); Haptics.selectionAsync(); if (gone.x) { gone.x.run(); return; } call<boolean>('fsBack').then(ok => { if (ok) openLive(); }).catch(() => {}); }} hitSlop={10} accessibilityRole="button"><Text style={[s.undoBtn, { color: L.page }]}>{tr('Annuler')}</Text></Pressable>
    </View>
  );
}

// « Séance · Progrès » (rangement lot A, 31/12/2026) : grands mots en haut, comme la page web ; « Progrès » ouvre la page web
// « ‹ Mes progrès » (openProgres), dont le ‹ rouvre cet onglet. Cloche, roue et photo à droite.
function SeaHead({ t, sub }: { t: Tokens; sub?: string }) {
  return <TabHead t={t} sub={sub} words={[{ label: 'Séance', on: true }, { label: 'Progrès', on: false, onPress: () => { Haptics.selectionAsync(); goWeb('progres'); } }]} />;
}

function Loading({ t, ready }: { t: Tokens; ready: boolean }) {
  return <View style={{ flex: 1 }}><SeaHead t={t} /><View style={s.center}><ActivityIndicator /><Text style={[s.muted, { color: t.muted }]}>{ready ? 'Chargement de tes séances…' : 'Ouverture de l’app…'}</Text></View></View>;
}

// Pas de séance en cours (bloc 2, livraison B, maquette programmes écran 1 sans graphique) : le programme actif en haut (un tap = Mes
// programmes, page web pour l'instant), la PROCHAINE séance dans l'ordre en grand avec « Commencer », « Changer de séance » dessous
// (les grandes cartes d'avant, idée vue dans une autre appli). Avec une app web pas encore mise à jour (pas de programme actif) : les cartes seules.
function Choose({ t, L }: { t: Tokens; L: Look }) {
  const { vm } = useSeance();
  const [all, setAll] = useState(false), [temps, setTemps] = useState<Temps | null>(null); // « Moins de temps » (lot 4)
  const P = vm!.prog, nx = P?.next, D = vm!.deload, C = vm!.caps ?? {}, hab = vm!.lieuHab;
  // lieu de la prochaine séance, avant de commencer (17/12) ; « Ma salle » est dans la même feuille : pas de bouton en plus
  const pk = useSyncExternalStore(StartLieu.subscribe, StartLieu.snap, StartLieu.snap), lieu = C.lieu && hab ? lieuOf(pk, vm!.today, hab) : null;
  const lieuAsk = () => { Haptics.selectionAsync(); const o = [...LIEUX.map(([k, n]) => `${k === lieu ? '✓ ' : ''}${n}${k === hab ? ' · habituel' : ''}`), ...(C.salle ? ['Ma salle : mon matériel…'] : []), 'Annuler'];
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Où t’entraînes-tu aujourd’hui ?', message: 'Pour ta prochaine séance. Ton lieu habituel ne change pas.', options: o, cancelButtonIndex: o.length - 1 },
      i => { if (i < LIEUX.length) StartLieu.set(LIEUX[i][0], vm!.today!); else if (i < o.length - 1) openSeanceWeb('salle'); }); };
  const cards = vm!.programs.map(p => (
    <View key={p.name} style={[s.prog, relief.bulle(L)]}>
      <Text style={[s.progName, { color: L.texte }]}>{p.name}</Text>
      {/* « voir les exercices › » : aperçu de la séance sans la commencer (choix A de Vuthy, 29/11) */}
      {p.n > 0 ? (
        <Pressable onPress={() => router.push({ pathname: '/apercu', params: { name: p.name } })} hitSlop={8} style={s.progLinkHit}
          accessibilityRole="button" accessibilityLabel={`${p.n} exercices. Voir les exercices de la séance ${p.name}`}>
          <Text style={[s.progSub, { color: L.doux }]}>{p.n} exercice{p.n > 1 ? 's' : ''} · <Text style={[s.progLink, { color: L.texte }]}>voir les exercices ›</Text></Text>
        </Pressable>
      ) : <Text style={[s.progSub, { color: L.doux }]}>0 exercice</Text>}
      <Pressable onPress={() => { startSeance(p.name); }} style={[s.progBtn, relief.bouton(L)]} accessibilityRole="button" accessibilityLabel={`Commencer la séance ${p.name}`}>
        <Text style={[s.progBtnTxt, { color: L.surBouton }]}>Commencer</Text>
      </Pressable>
    </View>
  ));
  const others = nx ? vm!.programs.filter(p => p.name !== nx.name).length : 0;
  const when = nx?.rest ? `Repos aujourd’hui · prochaine séance ${nx.rest === 1 ? 'demain' : `dans ${nx.rest} jours`}` : 'Prochaine séance';
  return (
    <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={[s.list, { paddingTop: 0 }]}>
      <View style={{ marginHorizontal: -space[4] }}><SeaHead t={t} sub={P ? undefined : 'Choisis ta séance'} /></View>
      {!!vm!.autoClosed && (
        <View style={[s.ask, relief.bulle(L)]}>
          <Text style={[s.pbT, { color: L.texte }]}>Séance {vm!.autoClosed.name} fermée toute seule</Text>
          <Text style={[s.pbS, { color: L.doux }]}>{vm!.autoClosed.h} h sans série · durée arrêtée à la dernière série ({vm!.autoClosed.min} min)</Text>
          <View style={s.askRow}>
            <Pressable onPress={() => call('autoUndo', vm!.autoClosed!.id).catch(() => {})} style={[s.askBtn, relief.creux(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.creuxTexte }]}>Annuler</Text></Pressable>
            <Pressable onPress={() => call('autoOk', vm!.autoClosed!.id).catch(() => {})} style={[s.askBtn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.surBouton }]}>OK</Text></Pressable>
          </View>
        </View>
      )}
      {/* compléments (19/12, Pro essai) : « 💊 Créatine prise aujourd'hui ? » après une séance terminée aujourd'hui (complements.js) */}
      {!!vm!.creat && <CreatCard c={vm!.creat} />}
      {/* suivi des douleurs (09/12, maquette 6 validée par Vuthy) : 14 jours après, une seule à la fois (la plus ancienne) ;
          « Je n'ai plus mal » la retire de Mes douleurs, « Encore un peu » et ✕ redemandent dans 14 jours */}
      {!!vm!.follow && (
        <View style={[s.ask, relief.bulle(L), { borderColor: L.alerte }]}>
          <View style={s.followHead}>
            <View style={{ flex: 1 }}>
              <Text style={[s.pbT, { color: L.texte }]}>🩹 {vm!.follow.title}</Text>
              <Text style={[s.pbS, { color: L.doux }]}>{vm!.follow.ago}</Text>
            </View>
            <Pressable onPress={() => call('painLater', vm!.follow!.zone).catch(() => {})} hitSlop={10} accessibilityRole="button" accessibilityLabel="Plus tard"><Text style={{ color: L.doux, fontSize: 17 }}>✕</Text></Pressable>
          </View>
          <View style={s.askRow}>
            <Pressable onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); call('painRemove', vm!.follow!.zone).catch(() => {}); }} style={[s.askBtn, relief.fait(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.surFait }]}>Je n’ai plus mal</Text></Pressable>
            <Pressable onPress={() => call('painLater', vm!.follow!.zone).catch(() => {})} style={[s.askBtn, relief.creux(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.creuxTexte }]}>Encore un peu</Text></Pressable>
          </View>
        </View>
      )}
      <View style={s.pills}>
      {P && (
        <Pressable onPress={() => { if (navOnce()) showWebTab('progs'); }} style={[s.chip, s.chipRow, relief.bulle(L)]} accessibilityRole="button" accessibilityLabel={`Programme actif : ${P.name}. Changer de programme`}>
          <Text style={[s.chipTxt, { color: L.texte, flexShrink: 1 }]} numberOfLines={1}>{P.name}{P.week ? ` · semaine ${P.week}` : ''}</Text>
          <Chevron color={L.texte} />
        </Pressable>
      )}
      {!!lieu && (
        <Pressable onPress={lieuAsk} hitSlop={6} style={[s.lieu, relief.bulle(L)]} accessibilityRole="button" accessibilityLabel={`Lieu de la prochaine séance : ${lieuName(lieu)}. Changer`}>
          <Text style={[s.lieuTxt, { color: L.texte }]}>{LIEU_EMO[lieu] || ''} {lieuName(lieu)} ▾</Text>
        </Pressable>
      )}
      </View>
      {P && nx && (
        <View style={[s.prog, relief.hero(L)]}>
          <Text style={[s.sup, { color: L.heroDoux, opacity: 1 }]}>{when.toUpperCase()}</Text>
          <Text style={[s.progName, { color: L.heroTexte }]}>{nx.name}</Text>
          <Pressable onPress={() => router.push({ pathname: '/apercu', params: { name: nx.name } })} hitSlop={8} style={s.progLinkHit} accessibilityRole="button" accessibilityLabel={`${nx.ex} exercices. Voir les exercices de la séance ${nx.name}`}>
            <Text style={[s.progSub, { color: L.heroDoux }]}>{nx.ex} exercice{nx.ex > 1 ? 's' : ''}{nx.min && !nx.dur ? ` · ~${nx.min} min` : ''}{P.week ? ` · semaine ${P.week}` : ''} · <Text style={[s.progLink, { color: L.heroDoux }]}>voir ›</Text></Text>
          </Pressable>
          {/* moins de temps (lot 4) : la durée se touche, seulement s'il y a plus court à proposer */}
          {!!nx.dur && !!nx.min && <Pressable onPress={() => { Haptics.selectionAsync(); pdTemps(nx.name).then(setTemps); }} hitSlop={8} style={s.durHit} accessibilityRole="button" accessibilityLabel={tr(`Environ ${nx.min} minutes. Moins de temps ?`)}><Text style={[s.progSub, s.progLink, { color: L.heroDoux }]}>~{nx.min} min ▾</Text></Pressable>}
          {P.deload && <Text style={[s.progSub, { color: L.heroDoux }]}>{tr(`Semaine légère : ${vm!.leger || 'moitié moins de séries'}`)}</Text>}
          {/* onglet Séance (choix de Vuthy, 17/12) : à côté de « Commencer », le calendrier note une séance passée */}
          <View style={s.startRow}>
            <Pressable onPress={() => { startSeance(nx.name); }} style={[s.progBtn, { flex: 1 }, relief.heroBouton(L)]} accessibilityRole="button" accessibilityLabel={`Commencer la séance ${nx.name}`}>
              <Text style={[s.progBtnTxt, { color: L.surHeroBouton }]}>Commencer</Text>
            </Pressable>
            {!!C.past && (
              <Pressable onPress={() => { Haptics.selectionAsync(); if (navOnce()) router.push('/jour-seance'); }} style={[s.progBtn, s.pastBtn, relief.heroRond(L)]} accessibilityRole="button" accessibilityLabel="Noter une séance passée" hitSlop={4}>
                <SymbolView name="calendar" tintColor={L.heroRondTexte} size={20} fallback={<Calendrier color={L.heroRondTexte} />} />
              </Pressable>
            )}
          </View>
        </View>
      )}
      {/* semaine légère proposée ou en cours (lot 5, 31/12) ; jamais pendant une séance */}
      {!!vm!.semaine && <SemaineLegere L={L} card={vm!.semaine} onSaid={r => { if (r) Effacee.show({ text: tr(r.t), run: () => { sl('undo'); } }); }} />}
      {/* app web pas encore à jour : l'ancienne carte */}
      {!!D && (
        <View style={[s.ask, relief.bulle(L), !D.until && { borderColor: L.alerte }]}>
          <Text style={[s.pbT, { color: L.texte }]}>🔋 {D.until ? 'Semaine légère en cours' : 'Une semaine légère serait utile'}</Text>
          <Text style={[s.pbS, { color: L.doux }]}>{D.until ? `Jusqu’au ${dayLabel(D.until, vm!.today || '')} : mêmes exercices et mêmes charges, environ moitié moins de séries, 3-4 reps en réserve.`
            : `Ta fatigue s’accumule depuis ${(D.weeks ?? 0) >= 2 ? `${D.weeks} semaines` : 'plusieurs semaines'}${D.why?.length ? ` : ${D.why.join(' · ')}` : ''}. Pendant 7 jours : mêmes charges, moitié moins de séries.`}</Text>
          <View style={s.askRow}>
            <Pressable onPress={() => { Haptics.selectionAsync(); call('deload', D.until ? 'Stop' : 'Snooze').catch(() => {}); }} style={[s.askBtn, relief.creux(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.creuxTexte }]}>{D.until ? 'Finir plus tôt' : 'Pas maintenant'}</Text></Pressable>
            {!D.until && <Pressable onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); call('deload', 'Start').catch(() => {}); }} style={[s.askBtn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.surBouton }]}>Cette semaine</Text></Pressable>}
          </View>
        </View>
      )}
      {P && nx ? (
        <>
          {/* « Changer de séance » : une vraie ligne bien visible (choix de Vuthy, 17/12) */}
          <Pressable onPress={() => { Haptics.selectionAsync(); setAll(v => !v); }} style={[s.line, relief.bulle(L)]} accessibilityRole="button" accessibilityState={{ expanded: all }}
            accessibilityLabel={`Changer de séance, ${others} autre${others > 1 ? 's' : ''}`}>
            <Text style={[s.lineT, { color: L.texte }]}>⇄  Changer de séance</Text>
            <Text style={[s.lineS, { color: L.doux }]}>{others > 0 ? `${others} autre${others > 1 ? 's' : ''} ` : ''}{all ? '▴' : '›'}</Text>
          </Pressable>
          {/* seulement les autres : la prochaine séance est déjà dans la grande carte au-dessus */}
          {all && cards.filter((_, i) => vm!.programs[i].name !== nx.name)}
        </>
      ) : cards}
      {/* séance passée sans programme : pas de carte « prochaine séance », donc une ligne */}
      {!(P && nx) && !!C.past && (
        <Pressable onPress={() => { if (navOnce()) router.push('/jour-seance'); }} style={[s.line, relief.bulle(L)]} accessibilityRole="button">
          <Text style={[s.lineT, { color: L.texte }]}>Noter une séance passée</Text>
          <Text style={[s.lineS, { color: L.doux }]}>›</Text>
        </Pressable>
      )}
      {/* « Programme fait pour moi » : ligne rose + une phrase qui précise (choix de Vuthy, 17/12) ; le badge ne bloque rien, tout reste gratuit */}
      {!!C.gen && (
        <Pressable onPress={() => { Haptics.selectionAsync(); if (navOnce()) openSeanceWeb('gen'); }} style={[s.line, relief.bulle(L)]} accessibilityRole="button"
          accessibilityLabel="Programme fait pour moi. Ton matériel, tes jours, ton niveau">
          <View style={{ flex: 1, gap: 2 }}>
            <View style={s.genHead}>
              <Text style={[s.lineT, { color: L.texte }]}>✨ Programme fait pour moi</Text>
              <View style={[s.badge, relief.plus(L)]}><Text style={[s.badgeT, { color: L.plusTexte }]}>PLUS</Text></View>
            </View>
            <Text style={[s.lineS, { color: L.doux }]}>Ton matériel, tes jours, ton niveau</Text>
          </View>
          <Text style={[s.lineT, { color: L.texte }]}>›</Text>
        </Pressable>
      )}
      <MoinsDeTemps L={L} t={t} v={temps} setV={setTemps} />
    </ScrollView>
  );
}

// Onglet Séance quand la séance en cours est réduite (06/12, idée vue dans une autre appli : sous la séance, la page de l'onglet) : la séance en cours en
// grand avec « Reprendre » (pas de « Commencer » : une seule séance à la fois). La pastille au-dessus des onglets reste visible.
function LiveIdle({ t, L }: { t: Tokens; L: Look }) {
  const { vm } = useSeance(); const live = vm!.live!;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv); }, []);
  const ex = live.ex.filter(e => !e.hidden), done = ex.filter(e => e.sets.some(x => !x.wu)).length, n = ex.reduce((a, e) => a + e.sets.filter(x => !x.wu).length, 0);
  const dur = (live.paused ?? now) - (live.durBase ?? live.start);
  return (
    <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={[s.list, { paddingTop: 0, paddingBottom: 100 }]}>
      <View style={{ marginHorizontal: -space[4] }}><SeaHead t={t} /></View>
      <View style={[s.prog, relief.bulle(L)]}>
        <Text style={[s.sup, { color: L.doux }]}>SÉANCE EN COURS</Text>
        <Text style={[s.progName, { color: L.texte }]}>{live.name}</Text>
        <Text style={[s.progSub, { color: L.doux }]}>{live.paused ? '❙❙ en pause' : fmtDur(dur)} · {done}/{ex.length} exercice{ex.length > 1 ? 's' : ''} · {n} série{n > 1 ? 's' : ''}</Text>
        <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openLive(); }} style={[s.progBtn, relief.bouton(L)]} accessibilityRole="button" accessibilityLabel={`Reprendre la séance ${live.name}`}>
          <Text style={[s.progBtnTxt, { color: L.surBouton }]}>Reprendre</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

// Séance en cours, comme dans une autre appli (maquette S1 validée par Vuthy le 06/12, à notre sauce) :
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
function Live({ t, L }: { t: Tokens; L: Look }) {
  // l'écran reste allumé pendant la séance (réglable : Profil › Réglages muscu, bloc 2, livraison D)
  const awake = useSeance().vm?.keepAwake !== false;
  useEffect(() => { if (!awake) return; activateKeepAwakeAsync('seance').catch(() => {}); return () => { deactivateKeepAwake('seance').catch(() => {}); }; }, [awake]);
  const { vm } = useSeance(); const live = vm!.live!; const ins = useSafeAreaInsets();
  // feuille de la séance (06/12, demande de Vuthy, idée vue dans une autre appli) : elle monte du bas quand on la rouvre (pastille, « Reprendre ») et se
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
  const [undoH, setUndoH] = useState(52); // hauteur d'« Annuler » : le rappel « Cocher » se met au-dessus
  const [undo, setUndo] = useState<{ text: string; run: () => void; more?: { t: string; run: () => void } } | null>(null);
  const [optim, setOptim] = useState<Optim>({});
  const [last, setLast] = useState<{ id: string; i: number } | null>(null), lastI = sxLast(last, live.id); // (noté avec sa séance : une nouvelle séance repart du début) le dernier exercice coché : la « série en cours » et « Ensuite : » partent de lui
  const [ssPick, setSsPick] = useState<number | null>(null); // feuille « Superset avec… » ouverte pour cet exercice
  // pendant la séance (lot 4) : la fenêtre ouverte ; « … passe après · Annuler » dans la barre de repos (oublié au repos suivant)
  const [pdw, setPdw] = useState<PdOpen>(null), resting = useRest(), [barPass, setBarPass] = useState<string | null>(null);
  const [xr, setXr] = useState<EffortOpen>(null); // « Il t'en restait combien ? » (mode expert, lot 6)
  const pdwR = useRef<PdOpen>(null); useEffect(() => { pdwR.current = pdw; }, [pdw]); // une fenêtre ouverte cache le rappel « Cocher »
  const [mtw, setMtw] = useState<MtOpen>(null); // la montée en charge (mode expert, lot 6) : la fenêtre ouverte
  const [cdw, setCdw] = useState<CdOpen>(null); // feuille « Autres choix » du conseil de charge
  const [wuw, setWuw] = useState<WuOpen>(null); // l'échauffement (lot 5) : la fenêtre ouverte
  const [restH, setRestH] = useState(0); // hauteur de la grande barre de repos (0 = fermée)
  const asked = useRef(new Set<string>());
  // la fin de la séance (étape 2, 28/12) : le personnage qui voit des séries oubliées, « Séance effacée · Annuler », « Séance oubliée ? »
  const [ko, setKo] = useState<{ i: number; id: string; T: number[]; name: string; nums: number[] } | null>(null);
  useEffect(() => { // 3 h sans série : la question est posée une fois à l'ouverture et à chaque retour dans l'appli
    const see = () => { call<{ t: number } | null>('fsForgot').then(f => { if (f && navOnce()) router.push('/seance-oubliee' as never); }).catch(() => {}); };
    see(); const sub = AppState.addEventListener('change', st => { if (st === 'active') see(); }); return () => sub.remove();
  }, [live.id]);
  const scroll = useRef<ScrollViewInstance>(null); const ys = useRef<Record<number, number>>({});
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
    const rows = buildRows({ sets: sets ?? e.sets, pend: pend ?? e.pend, prev: e.prev?.sets ?? null, planK: e.planK, planN: e.planN, sug: mt === 'wr' ? e.sug : null, light: !!live.light, fol: !!e.cd?.fol, off: !!e.cd?.off,
      rr: e.rr, mt, step: stepOf(e), eq: e.eq, sib: e.sib, bw: e.bw, start: e.start, bar: e.wb !== undefined ? e.wb : e.bar?.kg, barSup: e.barSup, lb: isLb() });
    if (isLb()) rows.forEach(r => { if (!r.logged && !r.typed.w && r.vals.w != null && r.vals.w > 0) r.vals.w = wSnap(r.vals.w); }); // livres : vraies charges en lb (unites.ts)
    return rows; };
  const keep = (i: number, sets: SetRow[], pend: Pend[]) => setOptim(o => ({ ...o, [i]: { sets, pend, at: Date.now() } }));
  const C = vm?.caps ?? {}; // ce que sait faire l'app web en ligne (pas de bouton qui ne ferait rien)

  // ---- chrono d'un exercice en durée (parité web, 17/12) : il suit sa ligne à faire, même si l'exercice est déplacé ----
  const chr = useSyncExternalStore(Chrono.subscribe, Chrono.snap, Chrono.snap), chx = chr.run ?? chr.held;
  const chi = chx?.at && chx.key === `${live.id}:${chx.at.exId}` ? chronoAt(chx.at, live.ex) : -1;
  useEffect(() => { if (chx && chi < 0) Chrono.clear(); }, [chx, chi]); // exercice retiré ou autre séance : rien n'est noté (comme le web)
  // la montée n'est plus là (première série cochée, ligne retirée) : la fenêtre est oubliée, sinon elle se rouvrait toute seule au retour de la montée
  const mtR = mtw ? live.ex[mtw.i]?.ru : null; if (mtw && (!mtR || mtR.none != null || (mtw.k === 'edit' && !mtR.L[mtw.row]))) setMtw(null);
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
  const padTxt = (r: Row, field: Field, pf?: Parameters<typeof cellTxt>[0]) => { const v = r.vals[field];
    return field === 'r' && r.vals.rp ? repsTxt(v, r.vals.rp) : field === 'w' && isLb() ? (v == null ? '' : wNum(v)) : cellTxt(pf ?? field, v); };
  // ↓ : la prochaine ligne à faire, dans l'ordre de l'écran (superset : échauffements, puis tour par tour) ; null = plus rien. Comme le web (svDown)
  const downOf = (i: number, row: number): { i: number; row: number } | null => {
    const exs = live.ex.map((_, k) => exOf(k)), g = sxGroup(exs, i), R = new Map((g.length > 1 ? g : [i]).map(k => [k, rowsOf(k)] as const));
    let list = R.get(i)!.map((_, k) => [i, k] as [number, number]);
    if (g.length > 1) list = [...g.flatMap(k => R.get(k)!.flatMap((r, j) => (r.kind === 'w' ? [[k, j] as [number, number]] : []))),
      ...sxTours(exs, i, k => workRows(R.get(k) ?? rowsOf(k)).length).flatMap(T => T.lines.flatMap(l => { const j = R.has(l.i) ? workRows(R.get(l.i)!)[T.t] : undefined; return j == null ? [] : [[l.i, j] as [number, number]]; }))];
    const at = list.findIndex(x => x[0] === i && x[1] === row), nx = list.slice(at + 1).find(([k, j]) => !R.get(k)![j].logged); return nx ? { i: nx[0], row: nx[1] } : null;
  };
  // la ligne touchée reste visible, au-dessus du pavé (après ✓ aussi : la page raccourcit quand l'échauffement se replie)
  const voir = (i: number, row: number, ms: number) => { setTimeout(() => { const y = ys.current[i]; if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y + 120 + row * 48 - 160), animated: true }); }, ms); };
  const openCell = (i: number, row: number, field: Field) => {
    if (focus && (focus.i !== i || focus.row !== row || focus.field !== field)) commit();
    const r = rowsOf(i)[row]; if (!r) return; const c = colOf(i, field);
    setFocus({ i, row, field }); setPad({ text: padTxt(r, field, c?.pf), fresh: true }); setBubble(null);
    voir(i, row, 50);
  };
  const close = () => { const res = commit(); setFocus(null); setPad(null); return res; };
  const next = () => { if (!focus) return; const fs0 = colsOf(exOf(focus.i).mt).map(c => c.f), go = padAct(fs0, focus.field, !!rowsOf(focus.i)[focus.row]?.logged);
    if (go !== 'next' && PadGoAt.quick()) return; // deux touchers rapides : ni série notée sans le vouloir, ni ligne sautée
    if (go === 'ok') { check(focus.i, focus.row, false, true); return; }
    PadGoAt.mark(); if (go === 'down') { commit(); const d = downOf(focus.i, focus.row); if (!d) { setFocus(null); setPad(null); return; } openCell(d.i, d.row, colsOf(exOf(d.i).mt)[0].f); return; }
    const res = commit(); const rows = res?.rows ?? rowsOf(focus.i), fields = colsOf(exOf(focus.i).mt).map(c => c.f);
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
  // RIR (mode expert, lot 6) : la colonne et le pavé suivent la même règle (rirToday : « juste aujourd'hui », puis le programme, puis le réglage)
  const rirShow = (e: LiveEx) => live.rirToday === true && !e.rirOff && (e.mt ?? 'wr') !== 'time' && (e.mt ?? 'wr') !== 'dist';
  const setRir = (i: number, rows: Row[], k: number, v: number | null) => { const r = rows[k], e = exOf(i); if (!r) return;
    if (r.logged) { const s0 = e.sets[r.idx]; act('edit', { i, j: r.idx, w: s0.w, r: s0.r, sec: s0.sec, km: s0.km, rir: v, kind: r.kind }); keep(i, e.sets.map((x, j) => (j === r.idx ? { ...x, rir: v } : x)), pendOf(rows)); return; }
    const pend = typePending(rows, k, 'rir', v); keep(i, e.sets, pend); act('pend', { i, pend }); };
  const effortOf = (i: number, rows: Row[]) => (rirShow(exOf(i)) ? (k: number): EffortCell => ({ goal: rirGoal(rows, k, !!live.light), onPress: () => { if (focus) close(); Haptics.selectionAsync(); setXr({ i, k }); } }) : undefined);
  const padRir = (v: number | null) => { if (!focus) return; const res = commit(), { i, row } = focus, rows = res?.rows ?? rowsOf(i), r = rows[row]; if (!r) return;
    setRir(i, rows, row, v); if (!r.logged) setPad(p => (p ? { ...p, fresh: true } : p)); };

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
  const askBig = (i: number, at: number, a: NonNullable<ReturnType<typeof bigAsk>>, fromPad = false) => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert('C’est bon ?', `${exOf(i).name}\n${bigMsg(a, isLb() ? wTxt : undefined)}`, [{ text: 'Corriger', style: 'cancel', onPress: () => openCell(i, at, a.f) }, { text: 'Oui, c’est bon', onPress: () => check(i, at, true, fromPad) }]); };
  // « Cocher » du personnage : mêmes valeurs que les cases, et la même question si l'une d'elles est énorme
  const tick = (i: number, id: string, ok = false, T?: number[]) => { fsTick(i, id, ok, T).then(r => { if (!r || typeof r !== 'object') return; const { a, name } = r.big; Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert('C’est bon ?', `${name}\n${bigMsg(a, isLb() ? wTxt : undefined)}`, [{ text: 'Corriger', style: 'cancel', onPress: () => { const at = rowsOf(i).findIndex(x => !x.logged && x.kind !== 'w' && x.vals[a.f] === a.v); if (at >= 0) openCell(i, at, a.f); } },
      { text: 'Oui, c’est bon', onPress: () => tick(i, id, true, T) }]); }).catch(() => {}); };
  const check = (i: number, at: number, ok = false, fromPad = false) => { // fromPad : touche ✓ du pavé, qui reste ouvert sur la série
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
    if (!ok && !byChrono) { const big = bigAsk(row.vals, mt, recordPrior([...(e.dayOther ?? []), ...e.sets].filter(s => !s.wu), e.prior)); if (big) { askBig(i, at, big, fromPad); return; } } // sans l’échauffement du jour (relecture du 20/12)
    const first = !e.sets.length, { set, pend } = afterLog(rows, at);
    if (fromPad) { const cs = colsOf(mt), c = cs[cs.length - 1]; PadGoAt.mark(); setFocus({ i, row: rows.filter(x => x.logged).length, field: c.f }); setPad({ text: padTxt(row, c.f, c.pf), fresh: true }); voir(i, rows.filter(x => x.logged).length, 200); } // les séries notées sont toujours en haut
    if (chi === i && chx) Chrono.move(chx.key, goneAfterLog(rows, at));
    const full: SetRow = { w: set.w ?? 0, r: set.r ?? 0, rir: set.wu ? null : set.rir ?? null, wu: !!set.wu, t: now, ...(set.sec ? { sec: set.sec } : {}), ...(set.km ? { km: set.km } : {}), ...(set.k ? { k: set.k } : {}), ...(set.rp ? { rp: set.rp } : {}) };
    keep(i, [...e.sets, full], pend);
    act('log', { i, w: full.w, r: full.r, sec: full.sec, km: full.km, rir: full.rir, wu: full.wu, k: full.k, rp: full.rp, pend });
    Feel.setDone(); // son / vibration quand je coche une série (Profil › Sons et vibrations, 19/12)
    const nWork = e.sets.filter(x => !x.wu).length + (full.wu ? 0 : 1), nx = pend.find(x => x.k !== 'w');
    setLast({ id: live.id, i }); setBarPass(null);
    // Repos. La voix (si elle est allumée) annonce à la fin du repos la série suivante, avec la charge prévue si on la connaît.
    // Superset TOUR PAR TOUR (28/12, règles : superset-tours.ts, les mêmes que le web) : le repos part une seule fois, quand le tour est
    // fini, quel que soit l'ordre des coches ; c'est le repos du dernier exercice du groupe (comme avant, quand on finissait par lui).
    // Une série d'échauffement garde son repos (« Montée en charge » des réglages, 1 min au départ, tout de suite).
    const exsNow = live.ex.map((_, k) => (k === i ? { ...e, sets: [...e.sets, full] } : exOf(k)));
    const totalOf = (k: number) => workRows(k === i ? rows : rowsOf(k)).length, grp = full.wu ? [i] : sxGroup(exsNow, i);
    if (vm?.restAuto === false) { /* Réglages › Séance › Repos : « Il part quand je coche » éteint */ }
    else if (grp.length < 2 || !grp.includes(i)) Rest.start(e.id, full.wu ? vm?.restWu ?? 60 : e.rest, nextLabel(e.name, nWork + 1), restSpeech(e.name, nWork + 1, nx ? +(nx.w ?? 0) : null, nx ? +(nx.r ?? 0) : null));
    else if (sxTourEnd(exsNow, i, totalOf)) {
      // la suite : la première ligne à faire du prochain tour
      const T = sxTours(exsNow, i, totalOf).find(x => !x.done), ln = T?.lines.find(x => !x.logged && !exsNow[x.i].done), k = ln ? ln.i : i;
      const kr = T && k !== i ? rowsOf(k) : null, krow = kr ? kr[workRows(kr)[T!.t]] : null, kv = k === i ? nx : krow ? krow.vals : undefined;
      const lastEx = exsNow[grp[grp.length - 1]], kn = exsNow[k].sets.filter(x => !x.wu).length + 1;
      Rest.start(lastEx.id, lastEx.rest, nextLabel(exsNow[k].name, kn), restSpeech(exsNow[k].name, kn, kv ? +(kv.w ?? 0) : null, kv ? +(kv.r ?? 0) : null));
    }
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
      if (o.hidden || o.dropped || o.pd?.put || asked.current.has(key) || !o.sets.length || (o.ss && o.ss === e.ss)) continue;
      if (missing(rowsOf(k))) { asked.current.add(key); setTimeout(() => { call<boolean>('fsOn').then(on => (on ? call<typeof ko>('fsMiss', k).then(m => { if (m) setKo(m); }) : void askMissing(k))).catch(() => {}); }, 400); break; } }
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
  // « + Ajouter un tour » d'un superset : une série de plus à chaque exercice du groupe (pas à un exercice « Fini »)
  const addTour = (g: number[]) => { const res = focus ? close() : null;
    g.forEach(k => { if (exOf(k).done) return; const cur = res?.i === k ? res : null, pend = addRow(cur?.rows ?? rowsOf(k)); keep(k, cur?.sets ?? exOf(k).sets, pend); act('pend', { i: k, pend }); });
    Haptics.selectionAsync(); };
  // « Relier » de la feuille « Superset avec… » : chaque exercice coché rejoint le groupe (même lettre, données inchangées)
  const link = (js: number[]) => { const i = ssPick; setSsPick(null); if (i == null) return;
    js.reduce((p, j) => p.then(() => call('ssLink', i, j)).then(() => {}, () => {}), Promise.resolve()).then(() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }); };
  useEffect(() => { closer.current = focus ? close : null; });
  // ---- pendant la séance (lot 4, 30/12) : ce qui est tapé est gardé, puis la fenêtre s'ouvre ----
  const openPd = (k: 'menu' | 'book' | 'day' | 'rest', i: number, bar = false) => { if (focus) close(); setBubble(null); Haptics.selectionAsync(); (k === 'menu' ? pdOpen.menu(i, bar) : pdOpen[k](i)).then(x => { if (x) setPdw(x); }); };
  const pdFresh = () => { setOptim({}); setLast(null); }; // l'ordre a pu changer : on repart de ce que dit le moteur
  const pdUndo = () => { pdFresh(); Haptics.selectionAsync(); pd('undo'); };
  // un repos en cours : « … passe après » et « Annuler » vont dans la barre, sans l'arrêter
  const pdSaid = ({ r, bar, later }: PdSaid) => { pdFresh(); setBarPass(null); if (!r) return;
    if (bar && later && resting.on && !resting.over) { setBarPass(later); return; }
    if (r.undo) setUndo({ text: tr(r.t), run: pdUndo }); else Ended.show(tr(r.t)); };
  const pdAll = (name: 'tenOff' | 'putBack') => { if (focus) close(); pdFresh(); Haptics.selectionAsync(); pd(name); };

  // ---- la montée en charge (mode expert, lot 6, 31/12) : tout le calcul est dans l'app web (MTX) ; jamais dans les séries ----
  const mtUndo = { run: () => { mtCall('undo'); } };
  const mtNever = () => { setMtw(null); mtCall<boolean>('never').then(ok => { if (ok) setUndo({ text: tr("La montée en charge n'est plus proposée"), ...mtUndo }); }); };
  const mtHide = (i: number) => { setMtw(null); mtCall<boolean>('hide', i).then(ok => { if (ok) setUndo({ text: tr("Montée cachée pour aujourd'hui."), ...mtUndo, more: { t: 'Ne plus la montrer', run: mtNever } }); }); };
  const mtSaid = (name: 'keep' | 'calc' | 'rm', i: number, text: string, k?: number) => { setMtw(null); Haptics.selectionAsync(); mtCall<boolean>(name, i, k).then(ok => { if (ok) setUndo({ text: tr(text), ...mtUndo }); }); };
  const montee = (i: number, k: 'tap' | 'fold' | 'info' | 'tick' | 'edit', row = 0) => { const e = live.ex[i], R = e?.ru; if (!R || R.none != null) return; if (focus) close(); setBubble(null);
    if (k === 'tick') { const last = R.L.every((x, j) => x.on || j === row); if (R.L[row]?.on) Haptics.selectionAsync(); else Feel.setDone();
      // la ligne vient d'être cochée : le petit repos « Montée en charge » des réglages part ; la voix annonce la vraie série seulement après la dernière
      mtCall<boolean>('tick', i, row).then(on => { if (on !== true || vm?.restAuto === false) return; const r = rowsOf(i)[0]; setBarPass(null);
        Rest.start(e.id, vm?.restWu ?? 60, last ? nextLabel(e.name, 1) : tr('Montée en charge'), last ? restSpeech(e.name, 1, r?.vals.w ?? null, r?.vals.r ?? null) : ''); });
      return; }
    Haptics.selectionAsync();
    if (k === 'fold') mtCall('fold', i); else if (k === 'info') setMtw({ k: 'info', i }); else if (k === 'edit') setMtw({ k: 'edit', i, row }); else if (R.vu) mtCall('open', i); else setMtw({ k: 'bulle', i }); };

  // ---- le conseil de charge (lot 7, 31/12) : « 3 séances sans progrès », la personne choisit ; tout est calculé dans l'app web (CDX) ----
  const chargeDo = (i: number, k: string) => { setCdw(null); Haptics.selectionAsync(); cdCall<string>('pick', i, k).then(t => { if (t) setUndo({ text: tr(t), run: () => { cdCall('undo'); } }); }); };
  const charge = (i: number, k: 'less' | 'more') => { if (focus) close(); setBubble(null); if (k === 'less') { chargeDo(i, 'less'); return; } Haptics.selectionAsync(); cdCall<NonNullable<CdOpen>['X']>('choices', i).then(X => { if (X) setCdw({ i, X }); }); };

  // ---- échauffement et semaine légère (lot 5, 31/12) ----
  const openWu = (back = false) => { if (focus) close(); setBubble(null); Haptics.selectionAsync(); wuOpen(back).then(x => { if (x) setWuw(x); }); };
  const hideWu = () => { Haptics.selectionAsync(); wu<boolean>('hide').then(ok => { if (ok) setUndo({ text: tr("Caché pour aujourd'hui. Il revient à la prochaine séance."), run: () => { wu('undo'); }, more: { t: 'Ne plus le montrer', run: () => { wu('never'); } } }); }); };
  const legerJour = () => { pdFresh(); Haptics.selectionAsync(); sl<PdDone>('today').then(r => { if (r) setUndo({ text: tr(r.t), run: () => { pdFresh(); sl('undo'); } }); }); };

  // ---- en-tête ----
  const base = live.durBase ?? live.start, durMs = (live.paused ?? now) - base;
  const ask = !live.paused && live.lastAct && !(live.askOff && live.askOff >= live.lastAct) && now - live.lastAct >= 15 * 60000 ? { since: live.lastAct, min: Math.floor((now - live.lastAct) / 60000) } : live.ask ?? null;
  const pause = () => { Haptics.selectionAsync(); call('pause').catch(() => {}); };
  const resume = () => { Haptics.selectionAsync(); call('resume').catch(() => {}); };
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
    { text: 'Enregistrer', onPress: (v?: string) => { const m = parseFloat(String(v || '').replace(',', '.')); if (m >= 0) call('setDur', m).catch(() => {}); } }], 'plain-text', String(Math.round(durMs / 60000)), 'number-pad');
  const note = () => Alert.prompt('Note de séance', 'Sensations, douleurs, machine prise…', [{ text: 'Annuler', style: 'cancel' }, { text: 'Enregistrer', onPress: (v?: string) => { call('note', v ?? '').catch(() => {}); } }], 'plain-text', live.notes ?? '');
  const today = () => ActionSheetIOS.showActionSheetWithOptions({ title: 'Réglages de cette séance', message: 'Pour aujourd’hui seulement',
    options: [`Noter le RIR : ${live.rirToday === true ? 'oui' : 'non'}`, `Séance légère : ${live.light ? 'oui' : 'non'}`, 'OK'], cancelButtonIndex: 2 },
    i => { if (i === 0) call('todaySet', 'rir', live.rirToday !== true).catch(() => {}); else if (i === 1) call('todaySet', 'light', !live.light).catch(() => {}); });
  // « Ma salle », lot D (11/12) : le lieu du jour. Feuille iOS « Où t'entraînes-tu aujourd'hui ? » : les trois lieux, « habituel » sur le lieu
  // habituel, une coche sur celui d'aujourd'hui ; le choix vaut pour cette séance seulement
  const lieuJour = () => { const L = live.lieu; if (!L) return; const O = LIEUX;
    Haptics.selectionAsync();
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Où t’entraînes-tu aujourd’hui ?', message: 'Seulement pour cette séance. Ton lieu habituel ne change pas.',
      options: [...O.map(([k, n]) => `${k === L.id ? '✓ ' : ''}${n}${k === L.hab ? ' · habituel' : ''}`), 'Annuler'], cancelButtonIndex: 3 },
      i => { if (i < 3 && O[i][0] !== L.id) call('lieuSet', O[i][0]).catch(() => {}); }); };
  const openDay = () => { if (navOnce()) router.push({ pathname: '/jour-seance', params: { k: live.day } }); };
  const more = () => {
    const items: [string, () => void][] = [];
    if (live.sl?.menu) items.push([`🪶 ${tr(live.sl.menu.t)}, ${tr("juste aujourd'hui")}`, legerJour]);
    if (live.wuMenu) items.push([`🔥 ${tr('Échauffement')}`, () => setTimeout(() => openWu(true), 350)]); // la feuille du menu part d'abord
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
      k => { if (k < T.length) setBarPass(null); if (k < T.length) Rest.start('minuteur', T[k], 'Minuteur'); else if (k === T.length) r(); }); };
  // vus : les exercices de la séance ; à l'écran : sans ceux qui sont reportés (« Finir en 10 minutes », « Moins de temps ») : ils restent dans la séance
  const vus = live.ex.map((e, i) => ({ e, i })).filter(x => !x.e.hidden), shown = vus.filter(x => !x.e.pd?.put);
  const finish = () => {
    chronoStop(focus ? close() : null); // ce qui est tapé et le temps du chrono sont gardés dans leurs lignes
    const L = shown.map(({ i }) => ({ i, n: missing(rowsOf(i)) })).filter(x => x.n > 0), n = L.reduce((a, x) => a + x.n, 0), old = () => finishOld(L, n);
    const go = () => { if (navOnce()) router.push('/terminer'); };
    RappelParti.garde(ko); fsAsk().then(a => { if (!a) { old(); return; } setKo(null);
      if (a.k !== 'go') { go(); return; } // « On s'arrête là ? » ou « Déjà fini ? » : une seule petite fenêtre
      if (navOnce()) finir({ name: a.name, recs: dayRecords(vus.map(({ i }) => exOf(i))) }); }).catch(old);
  };
  // app web publiée plus ancienne (pas de moteur de fin) : la question d'avant
  const finishOld = (L: { i: number; n: number }[], n: number) => {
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
  // ---- ce qui est affiché : une carte par exercice, UNE carte par superset (à la place du premier exercice du groupe) ----
  const exsAll = live.ex.map((_, k) => exOf(k)), rc = new Map<number, Row[]>();
  const R = (k: number) => { let r = rc.get(k); if (!r) { r = rowsOf(k); rc.set(k, r); } return r; };
  const groupOf = (k: number) => { const g = sxGroup(exsAll, k); return g.length >= 2 && g.includes(k) ? g : null; };
  const inCard = new Set<number>(), cards = shown.flatMap(({ i }) => { if (inCard.has(i)) return []; const g = groupOf(i); if (g) g.forEach(k => inCard.add(k)); return [{ i, g }]; });
  // la SÉRIE EN COURS (elle s'allume) : la première ligne pas cochée, en partant du dernier exercice coché ; dans un superset, la
  // première ligne à faire du premier tour pas fini. « Ensuite : » de la barre de repos = l'exercice de cette ligne.
  const curAt = (() => { const ids = shown.map(x => x.i), from = lastI != null ? ids.indexOf(lastI) : -1, order = from >= 0 ? [...ids.slice(from), ...ids.slice(0, from)] : ids;
    for (const k of order) { const e = exsAll[k]; if (e.done) continue; const g = groupOf(k);
      if (g) { const T = sxTours(exsAll, k, j => workRows(R(j)).length).find(x => !x.done), ln = T?.lines.find(x => !x.logged && !exsAll[x.i].done), row = T && ln ? workRows(R(ln.i))[T.t] : null;
        if (ln && row != null) return { i: ln.i, row }; continue; }
      const row = R(k).findIndex(r => !r.logged); if (row >= 0) return { i: k, row }; }
    return null; })();
  const chronoOf = (k: number) => (chi === k && chx ? { row: chronoRow(R(k)), on: !!chr.run, key: chx.key, goal: chx.goal, sec: chr.held?.sec ?? 0 } : null);
  const doneEx = (k: number) => { const res = focus?.i === k ? close() : null; if (chi === k) chronoStop(res); act('done', { i: k }); Haptics.selectionAsync(); };
  const ssList: Pick[] | null = ssPick == null ? null : exsAll.map((ex, k) => ({ i: k, ex, n: workRows(R(k)).length })).filter(x => x.i !== ssPick && !x.ex.hidden && !x.ex.pd?.put && !x.ex.dropped && !x.ex.swapped);
  const fe = focus ? exOf(focus.i) : null, frows = focus ? rowsOf(focus.i) : null, fr = frows && focus ? frows[focus.row] : null;
  const fcol = focus ? colOf(focus.i, focus.field) : null;
  const fpf = focus?.field === 'r' && fr && isMulti(fr.kind) ? 'rp' : fcol?.pf ?? focus?.field ?? 'w', fval = !focus || !fr ? null : pad && !pad.fresh ? cellVal(fpf, pad.text) : fr.vals[focus.field] ?? null; // valeur affichée dans la case ouverte
  const padH = usePadH(), koH = 92, koWait = useRef(false), [hdrH, setHdrH] = useState(0), [vueH, setVueH] = useState(H); // hdrH : bas de l'en-tête, où est « Terminer » ; vueH : hauteur de la séance, sans la barre d'onglets
  // « Cocher » : au-dessus d'« Annuler », du repos et du clavier de chiffres. Clavier ouvert sans la place au-dessus : il attend sa
  // fermeture, et ses 8 secondes partent là ; relu à ce moment (des séries ont pu être cochées). Même règle que le web (fsStack)
  const koB = (focus ? padH : 0) + (undo ? (restH ? restH + space[5] : 84) + undoH + 8 : restH ? restH + space[5] : focus ? 8 : ins.bottom + 10), koAtt = !!ko && !!focus && vueH - koB - koH < Math.max(hdrH, ins.top);
  useEffect(() => { if (!ko) { koWait.current = false; return; } if (koAtt) { koWait.current = true; return; }
    if (koWait.current) { koWait.current = false; call<typeof ko>('fsAgain', ko).then(m => { if (!m) RappelParti.garde(ko); setKo(m || null); }).catch(() => setKo(null)); return; }
    // 8 secondes passées : gardé pour « Annuler » s'il était caché par une fenêtre, ou si son exercice vient d'être repoussé
    const to = setTimeout(() => { setKo(null); if (pdwR.current) RappelParti.garde(ko); else call<typeof ko>('fsAgain', ko).then(m => { if (!m) RappelParti.garde(ko); }).catch(() => {}); }, 8000); return () => clearTimeout(to); }, [ko, koAtt]);
  if (ko && rappelVide(exsAll, ko, k => missing(R(k)) > 0)) setKo(null); // tout coché à la main
  // « Annuler » rend aussi le rappel que le geste avait fait partir ; relu par le moteur, une fois le geste défait
  const koRevient = () => { const c = RappelParti.reprend(); if (c) setTimeout(() => { call<typeof ko>('fsAgain', c).then(m => { if (m) setKo(x => x || m); }).catch(() => {}); }, 400); };
  useEffect(() => { koRevient(); }, [live.id]); // eslint-disable-line react-hooks/exhaustive-deps -- « Terminer » puis « Annuler » : l'écran se rouvre
  const onRemoved = (text: string, run?: () => void) => setUndo({ text, run: run ?? (() => { call('unremoveEx').catch(() => {}); }) });

  return (
    <Reanimated.View onLayout={e => setVueH(Math.round(e.nativeEvent.layout.height))} style={[StyleSheet.absoluteFill, s.sheet, { backgroundColor: L.page, shadowColor: L.bulleOmbre }, sheetSt]} onAccessibilityEscape={reduce}>
      <Glow L={L} />
      <GestureDetector gesture={pan}>
      <View onLayout={e => setHdrH(Math.round(e.nativeEvent.layout.height))} style={[s.hdrWrap, { paddingTop: ins.top }]}>
      {/* poignée : la séance se glisse vers le bas (comme une feuille iOS) */}
      <View style={[s.grab, { backgroundColor: L.bulleTrait }]} />
      <View style={s.hdr}>
        <Pressable onPress={reduce} hitSlop={8} style={s.hBtn} accessibilityRole="button" accessibilityLabel="Réduire la séance (elle continue)" accessibilityHint="Elle reste en bas de l’écran, au-dessus des onglets. On peut aussi glisser l’écran vers le bas.">
          <SymbolView name="chevron.down" size={20} tintColor={L.texte} fallback={<Chevron color={L.texte} size={20} />} />
        </Pressable>
        <Pressable onPress={more} style={s.hMid} accessibilityRole="button" accessibilityLabel={`${live.name}, ${fmtDur(durMs)}. Pause, durée, note, réglages`}>
          <Text style={[s.hTitle, { color: L.texte }]} numberOfLines={1}>{live.name} ▾</Text>
          <Text style={[s.hClock, { color: live.paused ? L.alerte : L.doux }]}>{live.paused ? '❙❙ en pause' : clockOf(durMs)}</Text>
        </Pressable>
        <Pressable onPress={timer} hitSlop={8} style={[s.hBtn, s.hTimer, relief.rond(L)]} accessibilityRole="button" accessibilityLabel="Minuteur de repos">
          <SymbolView name="timer" size={22} tintColor={L.texte} fallback={<Minuteur color={L.texte} size={22} />} />
        </Pressable>
        <Pressable onPress={finish} style={[s.hFinish, relief.bouton(L)]} accessibilityRole="button" accessibilityLabel="Terminer la séance">
          <Text style={[s.hFinishTxt, { color: L.surBouton }]}>Terminer</Text>
        </Pressable>
      </View>
      </View>
      </GestureDetector>
      {/* tirer la liste vers le bas, tout en haut, puis lâcher : la séance se réduit aussi */}
      <ScrollView ref={scroll} contentInsetAdjustmentBehavior="never" keyboardShouldPersistTaps="handled" contentContainerStyle={[s.list, { paddingBottom: (focus ? padH : 0) + restH + 120 }]}
        onScrollEndDrag={e => { if (e.nativeEvent.contentOffset.y < -80) reduce(); }}>
        {!live.ten && <View style={s.pills}>
        {/* séance d'un autre jour : son jour toujours visible (un tap = le changer) */}
        {!!live.day && !!vm!.today && live.day !== vm!.today && (
          <Pressable onPress={openDay} hitSlop={6} style={[s.lieu, relief.bulle(L)]} accessibilityRole="button" accessibilityLabel={`Date de la séance : ${dayLabel(live.day, vm!.today)}. Changer`}>
            <Text style={[s.lieuTxt, { color: L.texte }]}>📅 {dayLabel(live.day, vm!.today)} ▾</Text>
          </Pressable>
        )}
        {!!live.lieu && (
          <Pressable onPress={lieuJour} hitSlop={6} style={[s.lieu, relief.bulle(L)]} accessibilityRole="button" accessibilityLabel={`Lieu d’aujourd’hui : ${live.lieu.txt}. Changer`}>
            <Text style={[s.lieuTxt, { color: L.texte }]}>{LIEU_EMO[live.lieu.id] || ''} Aujourd’hui : {live.lieu.txt} ▾</Text>
          </Pressable>
        )}
        </View>}
        {!live.ten && <View style={s.stats} accessible accessibilityLabel={`Durée ${fmtDur(durMs)}, volume ${isLb() ? `${wVol(tot.raw)} livres` : `${tot.vol} kilos`}, ${tot.n} séries`}>
          <Stat L={L} k="Durée" v={fmtDur(durMs)} /><Stat L={L} k="Volume" v={isLb() ? `${wVol(tot.raw).toLocaleString('fr-FR')} lb` : `${tot.vol.toLocaleString('fr-FR')} kg`} /><Stat L={L} k="Séries" v={String(tot.n)} />
        </View>}
        {live.paused ? (
          <View style={[s.pbanner, relief.bulle(L), { borderColor: L.alerte }]}>
            <View style={{ flex: 1 }}><Text style={[s.pbT, { color: L.texte }]}>❙❙ Séance en pause · {fmtDur(now - live.paused)}</Text><Text style={[s.pbS, { color: L.doux }]}>le chrono de la séance est arrêté · noter une série reprend toute seule</Text></View>
            <Pressable onPress={resume} style={[s.pbBtn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, { color: L.surBouton }]}>Reprendre</Text></Pressable>
          </View>
        ) : ask ? (
          <View style={[s.ask, relief.bulle(L)]}>
            <Text style={[s.pbT, { color: L.texte }]}>Pas de série depuis {fmtDur(ask.min * 60000).replace(/ /g, '\u00a0')}</Text><Text style={[s.pbS, { color: L.doux }]}>On met la séance en pause ?</Text>
            <View style={s.askRow}>
              <Pressable onPress={() => { Haptics.selectionAsync(); call('pause', ask.since).catch(() => {}); }} style={[s.askBtn, relief.bouton(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.surBouton }]}>Pause depuis {fmtDur(ask.min * 60000).replace(/ /g, '\u00a0')}</Text></Pressable>
              <Pressable onPress={() => call('askOff').catch(() => {})} style={[s.askBtn, relief.creux(L)]} accessibilityRole="button"><Text style={[s.pbBtnT, s.askBtnT, { color: L.creuxTexte }]}>Je continue</Text></Pressable>
            </View>
          </View>
        ) : null}
        {!!live.ten && <DixMinutes L={L} end={live.ten.end} now={now} onOff={() => pdAll('tenOff')} />}
        {!!live.sl?.band && <LegereBandeau L={L} t={live.sl.band} />}
        {C.wu ? !!live.wuLine && !live.ten && <WuLigne L={L} line={live.wuLine} onOpen={() => openWu()} onHide={hideWu} /> : !!live.warm && !live.ten && <WarmCard warm={live.warm} L={L} />}
        {cards.map(({ i, g }) => {
          const e = exsAll[i], sep = e.pd?.sep ? <RestesDe L={L} sep={e.pd.sep} /> : null;
          if (g) { // superset : une seule carte, tour par tour
            const members: Member[] = g.map(k => ({ i: k, ex: exsAll[k], rows: R(k), recs: rowRecords({ ...exsAll[k], mt: exsAll[k].mt }), chrono: chronoOf(k), effort: effortOf(k, R(k)) }));
            return (
              <View key={`${live.id}-ss-${g.map(k => `${k}${live.ex[k].id}`).join('-')}`} onLayout={ev => { const y = ev.nativeEvent.layout.y; g.forEach(k => { ys.current[k] = y; }); }}>
                {sep}
                <SupersetCard onPd={C.pd ? openPd : undefined} onCharge={charge} L={L} t={t} members={members} cur={curAt} focus={focus} pad={pad} bubble={bubble}
                  onCell={openCell} onCheck={(k, row) => check(k, row)} onRemove={remove} onNum={openType} onRec={setBubble} onAddTour={() => addTour(g)}
                  onChrono={chronoGo} onChronoStop={() => { chronoStop(focus ? close() : null); }} onDone={doneEx} onRemoved={onRemoved} />
              </View>
            );
          }
          const rows = R(i);
          return (
            <View key={`${live.id}-${i}-${live.ex[i].id}`} onLayout={ev => { ys.current[i] = ev.nativeEvent.layout.y; }}>
              {sep}
              <ExerciseBlock onPd={C.pd ? k => openPd(k, i) : undefined} ex={e} i={i} t={t} L={L} rows={rows} onMontee={(k, row) => montee(i, k, row)} onCharge={k => charge(i, k)} effort={effortOf(i, rows)} recs={rowRecords({ ...e, mt: e.mt })} ssOk={!!C.ss} cur={curAt?.i === i ? curAt.row : null}
                focus={focus?.i === i ? { row: focus.row, field: focus.field } : null} pad={focus?.i === i ? pad : null} bubble={bubble?.i === i ? bubble.row : null}
                chrono={chronoOf(i)} onChrono={row => chronoGo(i, row)} onChronoStop={() => { chronoStop(focus ? close() : null); }}
                onRemoved={onRemoved} onSuperset={() => { if (focus) close(); Haptics.selectionAsync(); setSsPick(i); }}
                onCell={(row, f) => openCell(i, row, f)} onCheck={row => check(i, row)} onRemove={row => remove(i, row)} onAdd={() => add(i)} onRec={row => setBubble(row == null ? null : { i, row })} onNum={row => openType(i, row)} onDone={() => doneEx(i)} />
            </View>
          );
        })}
        {!!live.puts?.length && <Reportes L={L} names={live.puts} onBack={() => pdAll('putBack')} />}
        <Pressable onPress={() => { if (navOnce()) router.push('/ajout-exercice'); }} style={[s.addEx, { borderColor: L.bulleTrait }]} accessibilityRole="button">
          <Text style={[s.addExTxt, { color: L.accent }]}>+ Ajouter un exercice</Text>
        </Pressable>
        {!!live.notes && <Pressable onPress={note} style={[s.ask, relief.bulle(L)]} accessibilityRole="button"><Text style={[s.pbS, { color: L.doux }]}>📝 Note de séance</Text><Text style={{ color: L.texte }}>{live.notes}</Text></Pressable>}
      </ScrollView>
      {focus && fe && fr && fcol && pad && (
        <NumPad L={L} bottom={0} field={fpf} info={fe.mt === 'dist' ? fmtPace(focus.field === 'km' ? fval : fr.vals.km, focus.field === 'sec' ? fval : fr.vals.sec) : null} label={`${fcol.lab} · ${kindName(fr)}`}
          step={padStepOf(fe, focus.field)} kind={fr.kind} go={padAct(colsOf(fe.mt).map(c => c.f), focus.field, fr.logged)} showRir={rirShow(fe)} rir={fr.rir}
          plates={(fe.mt ?? 'wr') === 'wr' && fe.bar && focus.field === 'w' ? { total: pad.fresh ? (isLb() ? wShow(fr.vals.w ?? 0) ?? 0 : fr.vals.w ?? 0) : padNum(pad.text) ?? 0, bar: fe.bar.kg == null ? null : isLb() ? wShow(fe.bar.kg) ?? null : fe.bar.kg } : null}
          onKey={k => { PadGoAt.free(); setPad(p => (p ? padKey(p, k, fpf) : p)); }}
          onStep={d => setPad(p => { if (fpf === 'rp') { const q = parseReps(p && !p.fresh ? p.text : repsTxt(fr.vals.r, fr.vals.rp)), L = q ? q.rp ?? [q.r] : [0]; // − / + : la dernière mini-série
              L[L.length - 1] = Math.max(0, L[L.length - 1] + d); return { text: L.join('+'), fresh: false }; }
            const lb = fpf === 'w' && isLb(), cur = p && !p.fresh ? cellVal(fpf, p.text) : lb ? wShow(fr.vals.w) : fr.vals[focus.field];
            return { text: cellTxt(fpf, stepBy(cur ?? 0, padStep(fpf, padStepOf(fe, focus.field)), d)), fresh: false, man: fpf === 'min' }; })}
          onRir={padRir} onNext={next} onClose={close} />
      )}
      {/* grande barre de repos : seulement ici, dans la séance en grand (ailleurs : la pastille) */}
      <RestBar L={L} bottom={(focus ? padH : 0) + space[3]} next={curAt ? sxShort(exsAll, curAt.i) : null} onHeight={setRestH}
        onMenu={C.pd && curAt ? () => openPd('menu', curAt.i, true) : undefined} undo={barPass ? { name: barPass, run: () => { setBarPass(null); pdUndo(); koRevient(); } } : null} />
      <PendantSheet L={L} t={t} open={pdw} exs={exsAll} ssOk={!!C.ss} onOpen={setPdw} onDone={pdSaid} onSuperset={k => { Haptics.selectionAsync(); setSsPick(k); }} onFini={doneEx} onRemoved={onRemoved} onMontee={i => { mtCall('back', i); }} />
      <MonteeSheet L={L} open={mtw} R={mtw ? live.ex[mtw.i]?.ru ?? null : null} onOpen={setMtw} onSee={i => { setMtw(null); mtCall('open', i); }} onNever={mtNever} onHide={mtHide}
        onKeep={i => mtSaid('keep', i, 'Gardé pour les prochaines fois')} onCalc={i => mtSaid('calc', i, "Calcul de l'appli remis")} onRemove={(i, k) => mtSaid('rm', i, 'Série de montée retirée', k)} />
      <ChargeSheet L={L} open={cdw} onClose={() => setCdw(null)} onPick={(i, k) => { if (k !== 'swap') { chargeDo(i, k); return; } setCdw(null); setTimeout(() => { if (navOnce()) router.push({ pathname: '/remplacer', params: { i: String(i) } }); }, 350); }} />
      <EffortSheet L={L} open={xr} onOpen={setXr} row={xr && exsAll[xr.i] ? rowsOf(xr.i)[xr.k] ?? null : null} mt={xr ? exsAll[xr.i]?.mt ?? 'wr' : 'wr'}
        onSet={v => { if (xr) { Haptics.selectionAsync(); setRir(xr.i, rowsOf(xr.i), xr.k, v); } setXr(null); }} />
      <SupersetSheet L={L} t={t} list={ssList} onLink={link} onClose={() => setSsPick(null)} />
      {banner && (
        <View pointerEvents="none" style={[s.banner, { top: ins.top + 6, backgroundColor: L.record, shadowColor: L.bulleOmbre }]} accessibilityLiveRegion="polite"
          accessibilityLabel={`Nouveau record ! ${banner.name}, ${banner.label}. ${banner.before ? `Avant ${banner.before}, ` : ''}maintenant ${banner.after}`}>
          <Text style={[s.bnT, { color: L.surRecord }]}>🏆 Nouveau record !</Text>
          {/* le type de record reste toujours visible : seul un nom d'exercice trop long est coupé */}
          <View style={s.bnRow}><Text style={[s.bnS, { flexShrink: 1, color: L.surRecord }]} numberOfLines={2}>{banner.name}</Text><Text style={[s.bnS, { color: L.surRecord }]}>· {banner.label}</Text></View>
          {banner.before && <View style={s.bnRow}><Text style={[s.bnK, { color: L.surRecord }]}>avant</Text><View style={[s.bnBar, { width: `${Math.round(banner.ratio * 62)}%`, opacity: 0.55, backgroundColor: L.surRecord }]} /><Text style={[s.bnV, { color: L.surRecord }]}>{banner.before}</Text></View>}
          <View style={s.bnRow}><Text style={[s.bnK, { color: L.surRecord }]}>maintenant</Text><View style={[s.bnBar, { width: '62%', backgroundColor: L.surRecord }]} /><Text style={[s.bnV, { color: L.surRecord }]}>{banner.after}</Text></View>
        </View>
      )}
      {/* « Tout est fait » : toutes les séries prévues sont cochées. Cachée sous le pavé, le repos et le personnage, comme sur le web */}
      <EchauffementSheet L={L} t={t} open={wuw} onOpen={setWuw} onRun={() => { chronoStop(null); Rest.stop(); }} />
      {!!live.allDone && !focus && !restH && !ko && !undo && (
        <View style={[s.done, relief.repos(L), { bottom: ins.bottom + 10 }]} accessibilityLiveRegion="polite">
          <View style={{ flex: 1 }}><Text style={[s.doneT, { color: L.reposTexte }]}>{tr('Tout est fait')}</Text><Text style={[s.doneS, { color: L.reposTexte }]}>{tr(`${live.allDone.n} séries sur ${live.allDone.p}`)}</Text></View>
          <Pressable onPress={finish} style={[s.doneB, relief.reposBouton(L)]} accessibilityRole="button"><Text style={[s.doneBT, { color: L.surReposBouton }]}>{tr('Terminer')}</Text></Pressable>
        </View>
      )}
      {/* le personnage a vu des séries laissées vides : « Cocher » les note avec leurs valeurs ; il part tout seul */}
      {ko && !koAtt && (
        <View style={[s.ko, { bottom: koB }]} accessibilityLiveRegion="polite">
          <View style={s.koK}><Kettle k="content" height={84} /></View>
          <View style={[s.koB, relief.feuille(L), { borderWidth: 1 }]}>
            <View style={{ flex: 1 }}><Text style={[s.koT, { color: L.texte }]}>{tr(ko.nums.length > 1 ? `Séries ${ko.nums.slice(0, -1).join(', ')} et ${ko.nums[ko.nums.length - 1]} faites\u00a0?` : `Série ${ko.nums[0]} faite\u00a0?`)}</Text><Text style={[s.koS, { color: L.doux }]} numberOfLines={1}>{ko.name}</Text></View>
            <Pressable onPress={() => { Haptics.selectionAsync(); tick(ko.i, ko.id, false, ko.T); setKo(null); }} style={[s.koOk, relief.bouton(L), { boxShadow: undefined }]} accessibilityRole="button"><Text style={[s.doneBT, { color: L.surBouton }]}>{tr('Cocher')}</Text></Pressable>
          </View>
        </View>
      )}
      {undo && (
        <View onLayout={e => setUndoH(e.nativeEvent.layout.height)} style={[s.undo, { bottom: (focus ? padH : 0) + (restH ? restH + space[5] : 84), backgroundColor: L.texte }, !!undo.more && { flexWrap: 'wrap', paddingBottom: 2 }]} accessibilityLiveRegion="polite">
          <Text style={[s.undoTxt, { color: L.page }, !!undo.more && { flexBasis: '100%' }]}>{undo.text}</Text>
          <Pressable onPress={() => { undo.run(); setUndo(null); koRevient(); Haptics.selectionAsync(); }} style={!!undo.more && s.undoB2} hitSlop={undo.more ? 0 : 10} accessibilityRole="button"><Text style={[s.undoBtn, { color: L.page }]}>{tr('Annuler')}</Text></Pressable>
          {!!undo.more && <Pressable onPress={() => { undo.more!.run(); setUndo(null); Haptics.selectionAsync(); }} style={s.undoB2} accessibilityRole="button"><Text style={[s.undoBtn, { color: L.page }]}>{tr(undo.more.t)}</Text></Pressable>}
        </View>
      )}
      {cap && <CapScreen L={L} kg={cap.kg} au={cap.au} onClose={() => setCap(null)} />}
    </Reanimated.View>
  );
}

const lieuName = (k: string) => LIEUX.find(x => x[0] === k)?.[1] ?? k;
const clockOf = (ms: number) => { const x = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), sec = x % 60, p = (v: number) => String(v).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`; };
const fmtDur = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
function Stat({ L, k, v }: { L: Look; k: string; v: string }) {
  return <View style={[s.stat, relief.bulle(L)]}><Text style={[s.statK, { color: L.doux }]}>{k}</Text><Text style={[s.statV, { color: L.texte }]} numberOfLines={1} adjustsFontSizeToFit>{v}</Text></View>;
}

// Très gros record (paliers ronds, src/data/record-caps.ts) : plein écran, confettis courts, Continuer / Partager
function CapScreen({ L, kg, au, onClose }: { L: Look; kg: number; au: string; onClose: () => void }) {
  const CONF = [L.record, L.danger, L.fait, L.info, L.accent, L.alerte]; // confettis : les couleurs de la liste
  // confettis tirés une seule fois (initialisation paresseuse de l'état : rien de recalculé à chaque rendu)
  const W = Dimensions.get('window'), [bits] = useState(() => Array.from({ length: 36 }, (_, k) => ({ x: Math.random() * W.width, d: 900 + Math.random() * 900, c: k, r: Math.random() * 360, a: new Animated.Value(0) })));
  useEffect(() => { Animated.stagger(25, bits.map(b => Animated.timing(b.a, { toValue: 1, duration: b.d, easing: Easing.out(Easing.quad), useNativeDriver: true }))).start(); }, [bits]);
  return (
    <View style={[StyleSheet.absoluteFill, s.cap, { backgroundColor: L.reposBas }]} accessibilityViewIsModal>
      {bits.map((b, k) => <Animated.View key={k} style={[s.conf, { left: b.x, backgroundColor: CONF[b.c % CONF.length], transform: [{ translateY: b.a.interpolate({ inputRange: [0, 1], outputRange: [-30, W.height * 0.7] }) }, { rotate: `${b.r}deg` }], opacity: b.a.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }) }]} />)}
      <Text style={[s.capSup, { color: L.record }]}>PREMIÈRE FOIS</Text>
      <Text style={[s.capBig, { color: L.reposTexte }]}>{kg} kg</Text>
      <Text style={[s.capSub, { color: L.reposTexte }]}>{au}</Text>
      <View style={s.capRow}>
        <Pressable onPress={onClose} style={[s.capBtn, { backgroundColor: L.reposBoutonBas }]} accessibilityRole="button"><Text style={[s.capBtnT, { color: L.surReposBouton }]}>Continuer</Text></Pressable>
        <Pressable onPress={() => Share.share({ message: `Première fois : ${kg} kg ${au} 🏆` }).catch(() => {})} style={[s.capBtn, { backgroundColor: L.reposTouche }]} accessibilityRole="button"><Text style={[s.capBtnT, { color: L.reposTexte }]}>Partager</Text></Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: -4 } },
  hdrWrap: { paddingBottom: space[2] },
  grab: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, marginTop: 2, marginBottom: 2 },
  hdr: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[3] },
  hBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  hTimer: { width: 44, height: 44, borderRadius: 22 },
  hMid: { flex: 1, minHeight: 44, justifyContent: 'center' },
  hTitle: { fontSize: font.xl, fontWeight: '800' },
  hClock: { fontSize: font.sm, fontWeight: '600', fontVariant: ['tabular-nums'] },
  hFinish: { borderRadius: radius.pill, paddingHorizontal: space[4], minHeight: 40, justifyContent: 'center' },
  hFinishTxt: { fontSize: font.md, fontWeight: '800' },
  stats: { flexDirection: 'row', gap: space[2] },
  lieu: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: space[3], paddingVertical: 7, minHeight: 40, justifyContent: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  lieuTxt: { fontSize: font.sm, fontWeight: '700' },
  stat: { flex: 1, borderRadius: 18, paddingHorizontal: space[3], paddingVertical: space[2] }, statK: { fontSize: font.xs, fontWeight: '600' }, statV: { fontSize: font.lg, fontWeight: '800', fontVariant: ['tabular-nums'] },
  banner: { position: 'absolute', left: space[3], right: space[3], borderRadius: radius.lg, padding: space[3], gap: 3, shadowOpacity: 0.6, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  bnT: { fontSize: font.lg, fontWeight: '900' }, bnS: { fontSize: font.sm, fontWeight: '600' },
  bnRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] }, bnK: { fontSize: 11, fontWeight: '700', width: 70 },
  bnBar: { height: 8, borderRadius: 4 }, bnV: { fontSize: font.sm, fontWeight: '800' },
  undo: { position: 'absolute', left: space[4], right: space[4], borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[3], flexDirection: 'row', alignItems: 'center' },
  undoB2: { minHeight: 44, justifyContent: 'center', paddingRight: 20 }, undoTxt: { flex: 1, fontSize: font.md, fontWeight: '600' }, undoBtn: { fontSize: font.md, fontWeight: '800' },
  done: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, paddingVertical: 12, paddingLeft: 20, paddingRight: 14, borderRadius: 24 },
  doneT: { fontSize: 19, fontWeight: '800' }, doneS: { fontSize: 15.5, opacity: 0.86 }, doneB: { minHeight: 52, paddingHorizontal: 22, borderRadius: 999, justifyContent: 'center' }, doneBT: { fontSize: 17, fontWeight: '800' },
  ko: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'flex-end' }, koK: { marginRight: -10, marginBottom: -4, zIndex: 1 },
  koB: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72, paddingVertical: 10, paddingLeft: 22, paddingRight: 12, borderRadius: 22 },
  koT: { fontSize: 17, fontWeight: '800', lineHeight: 21 }, koS: { fontSize: 13.5 }, koOk: { minHeight: 48, paddingHorizontal: 20, borderRadius: 999, justifyContent: 'center' },
  cap: { alignItems: 'center', justifyContent: 'center', gap: space[2], zIndex: 10 },
  conf: { position: 'absolute', top: 0, width: 8, height: 14, borderRadius: 2 },
  capSup: { fontSize: font.md, fontWeight: '900', letterSpacing: 2 }, capBig: { fontSize: 64, fontWeight: '900' }, capSub: { fontSize: font.xl, fontWeight: '700' },
  capRow: { flexDirection: 'row', gap: space[3], marginTop: space[6] }, capBtn: { borderRadius: radius.md, paddingVertical: space[3], paddingHorizontal: space[5] }, capBtnT: { fontSize: font.lg, fontWeight: '800' },
  pbanner: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: 18, padding: space[3] },
  pbT: { fontSize: font.md, fontWeight: '700' }, pbS: { fontSize: font.sm, opacity: 0.9, marginTop: 2 },
  pbBtn: { borderRadius: radius.pill, paddingVertical: space[2], paddingHorizontal: space[4] }, pbBtnT: { fontSize: font.md, fontWeight: '700' },
  ask: { borderRadius: 18, padding: space[3], gap: 2 },
  // boutons de réponse (carte « Pas de série depuis… ») : texte centré dans la case, même sur 2 lignes ou avec le gros texte (06/12)
  followHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space[2] },
  askRow: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  askBtn: { flex: 1, minHeight: 48, borderRadius: radius.md, paddingVertical: space[2], paddingHorizontal: space[3], alignItems: 'center', justifyContent: 'center' },
  askBtnT: { textAlign: 'center' },
  chip: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingVertical: space[2], paddingHorizontal: space[4], minHeight: 40, justifyContent: 'center' },
  chipRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 6, maxWidth: '100%' },
  chipTxt: { fontSize: font.md, fontWeight: '700' },
  sup: { fontSize: font.xs, fontWeight: '700', letterSpacing: 0.8, opacity: 0.85 },
  more: { alignSelf: 'center', paddingVertical: space[2] },
  startRow: { flexDirection: 'row', gap: space[2], alignItems: 'stretch' },
  pastBtn: { width: 56, borderRadius: 28, justifyContent: 'center' },
  line: { minHeight: 52, borderRadius: 20, paddingHorizontal: space[4], paddingVertical: space[3], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[2] },
  lineT: { fontSize: font.md, fontWeight: '700' }, lineS: { fontSize: font.sm, fontWeight: '600' },
  genHead: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }, badgeT: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  moreTxt: { fontSize: font.md, fontWeight: '700' },
  gen: { marginBottom: -space[3] },
  past: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: space[3] }, pastTxt: { fontSize: font.sm, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space[3] },
  muted: { fontSize: font.sm },
  list: { padding: space[4], gap: space[3] },
  kcal: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: -space[2] },
  kcalTxt: { flex: 1, fontSize: font.sm, lineHeight: 18 },
  prog: { borderRadius: 26, padding: space[5], gap: space[1] },
  progName: { fontSize: font.xxl, fontWeight: '800' },
  progSub: { fontSize: font.md },
  progLink: { fontWeight: '700', textDecorationLine: 'underline' },
  progLinkHit: { alignSelf: 'flex-start', paddingVertical: 6, marginVertical: -6 }, // zone de toucher ≈ 44 pt de haut sans changer la mise en page
  durHit: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  progBtn: { marginTop: space[4], borderRadius: radius.pill, minHeight: 52, paddingVertical: space[3], alignItems: 'center', justifyContent: 'center' },
  progBtnTxt: { fontSize: font.lg, fontWeight: '800' },
  addEx: { borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', paddingVertical: space[4], alignItems: 'center' },
  addExTxt: { fontSize: font.md, fontWeight: '700' },
  finish: { borderRadius: radius.md, paddingVertical: space[4], alignItems: 'center', marginTop: space[2] },
  finishTxt: { fontSize: font.lg, fontWeight: '700' },
  cancel: { textAlign: 'center', fontSize: font.sm, paddingVertical: space[3] },
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '92%', borderRadius: 24, paddingHorizontal: space[4], paddingVertical: space[3] },
  toastTxt: { fontSize: font.sm, fontWeight: '600' },
});
