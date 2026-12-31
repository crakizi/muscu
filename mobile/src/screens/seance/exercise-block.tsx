import { Button as SButton, Host, Image as SImage, Menu, Section } from '@expo/ui/swift-ui';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Reanimated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { ExThumb } from '@/components/ex-thumb';
import { act, type LiveEx } from '@/data/bridge';
import { Chrono, clockTxt } from '@/data/chrono';
import { tr } from '@/data/i18n';
import { paceLine, type RecKind } from '@/data/measure';
import { navOnce } from '@/data/once';
import { cellTxt, type Field, fmtNum, type PadField, type PadState } from '@/data/pad';
import { recGap, recLine, recordBefore, recSet, REC_WHY } from '@/data/records-live';
import { goalTag } from '@/data/seance-extra';
import { kindSay, moreLastTime, repsTxt, type Row, startLine, variantLine } from '@/data/seance-rows';
import { sxPdc } from '@/data/superset-tours';
import { type EffortCell, EffortPastille, EffortTete, usePetit } from '@/screens/seance/effort';
import { ChargeLigne, type CdVers } from '@/screens/seance/charge';
import { exActions, restTxt } from '@/screens/seance/ex-actions';
import { Coche, Minuteur } from '@/screens/seance/icones';
import { kindLook, type Look, relief } from '@/screens/seance/look';
import { MenuAndroid } from '@/screens/seance/menu-android';
import { MonteeBouton, MonteePanneau, type MonteeVers } from '@/screens/seance/montee';
import { Carnet, JusteAujourdhui, ProchaineFois, Reporte } from '@/screens/seance/pendant';
import { isLb, wNum, wTxt } from '@/data/unites';
import { font, radius, space, type Tokens } from '@/theme';

// Un exercice de la séance (maquette S1 du 06/12, nouvel habillage « en bulles » du lot 1 du 28/12) : petite photo + nom (un tap = la
// fiche), ⋯ à droite (petit menu) ; dessous la pastille de repos et les reps visées ; puis, dans un PANNEAU plus clair, le tableau
// SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓ (largeurs fixes : le numéro et PRÉCÉDENT ne se touchent jamais).
// Cases creusées : gris = proposé (✓ valide tel quel), plein = tapé. La SÉRIE EN COURS (première ligne pas encore cochée) s'allume, avec
// des chiffres plus gros. Séries faites : en vert, sans case ; on les touche, le pavé revient. ▲ si mieux que la même série la dernière
// fois (sinon rien, jamais de rouge). Glisser une ligne à gauche → « Retirer ». « + Ajouter une série » reprend la ligne du dessus.
// Toutes les couleurs viennent de la liste unique (look.ts) : aucune couleur écrite ici.
export type Col = { f: Field; lab: string; pf?: PadField }; // pf : la façon de taper et d'afficher (temps d'une course : min:s)
export function colsOf(mt: LiveEx['mt']): Col[] {
  if (mt === 'r') return [{ f: 'r', lab: 'RÉPS' }];
  if (mt === 'time') return [{ f: 'sec', lab: 'SEC' }];
  if (mt === 'dist') return [{ f: 'km', lab: 'KM' }, { f: 'sec', lab: 'TEMPS', pf: 'min' }];
  return [{ f: 'w', lab: mt === 'lest' ? (isLb() ? '+LB' : '+KG') : mt === 'assist' ? 'AIDE' : isLb() ? 'LB' : 'KG' }, { f: 'r', lab: 'RÉPS' }]; // livres : Profil › Unités
}

export type ChronoOn = { row: number; on: boolean; key: string; goal: number; sec: number };
type Props = {
  ex: LiveEx; i: number; t: Tokens; L: Look; rows: Row[]; recs: (RecKind | null)[]; ssOk: boolean;
  cur: number | null; // la série en cours de la séance, si elle est dans cet exercice (elle s'allume)
  focus: { row: number; field: Field } | null; pad: PadState | null; bubble: number | null;
  onCell: (row: number, field: Field) => void; onCheck: (row: number) => void; onRemove: (row: number) => void; onAdd: () => void; onRec: (row: number | null) => void;
  onNum: (row: number) => void; // toucher le numéro : feuille « Type de série » (décision Séance 8 du 18/12)
  onDone: () => void; // « Exercice fini » (menu ⋯) : la carte se replie
  onSuperset: () => void; // « Superset avec… » (menu ⋯) : la feuille où l'on coche les exercices à relier
  // exercice en durée (17/12) : la ligne du chrono (en marche, ou arrêté et prêt à reprendre)
  chrono: ChronoOn | null; onChrono: (row: number) => void; onChronoStop: () => void;
  onPd?: (k: 'menu' | 'book' | 'day' | 'rest') => void; // pendant la séance (lot 4) ; absent avec une app web plus ancienne : le menu et le repos d'avant
  onRemoved?: (text: string) => void; // exercice retiré de la séance : bandeau « Annuler » 5 s (décision 7, 18/12)
  onMontee?: MonteeVers; // la montée en charge (lot 6) : ce qu'on touche dans le bouton et le panneau
  onCharge?: CdVers; // conseil de charge (lot 7) : les boutons de la ligne « 3 séances sans progrès »
  effort?: (row: number) => EffortCell; // mode expert (lot 6) : la colonne RIR ; absent = pas de colonne
};
export function ExerciseBlock({ ex, i, t, L, rows, recs, ssOk, cur, focus, pad, bubble, onCell, onCheck, onRemove, onAdd, onRec, onNum, onDone, onSuperset, chrono, onChrono, onChronoStop, onRemoved, onPd, effort, onMontee, onCharge }: Props) {
  const mt = ex.mt ?? 'wr', cols = colsOf(mt), A = exActions(ex, i, onRemoved);
  // « Retirer » : la ligne se referme d'abord, puis elle est retirée. Retirée tout de suite, elle disparaissait pendant que
  // le geste de glissement était encore en cours, et plus aucune ligne ne se laissait glisser ensuite (jusqu'au redémarrage)
  const swipes = useRef<Record<string, SwipeableMethods | null>>({});
  const removeRow = (key: string, k: number) => { swipes.current[key]?.close(); setTimeout(() => onRemove(k), 250); };
  const serre = usePetit(), valP = effort ? s.cValP : s.cValS;
  const fmt = (s: { w?: number; r?: number; sec?: number; km?: number }) => recSet(s as never, mt);
  const extra = moreLastTime(rows, ex.prev?.sets ?? null, fmt), vline = variantLine(ex.sib, ex.eq, ex.prev?.sets ?? null, fmt);
  const sline = startLine(ex.start, mt, ex.sets, ex.prev?.sets ?? null, isLb() ? wTxt : undefined); // remplaçant jamais fait : son poids de départ « environ » (10/12)
  const pace = mt === 'dist' ? paceLine(ex.sets) : null;
  const worked = ex.sets.filter(z => !z.wu), tag = goalTag(ex.hint, ex.sets);
  const todo = rows.filter(r => !r.logged).map(r => rows.indexOf(r)), nextTodo = chrono && chrono.row >= 0 ? chrono.row : todo[0];

  // « Exercice fini » : une seule ligne, un toucher la rouvre (le « Fini » / « Modifier » du web)
  if (ex.done && worked.length) return (
    <Pressable onPress={() => { Haptics.selectionAsync(); act('reopen', { i }); }} style={[s.card, s.folded, relief.bulle(L)]}
      accessibilityRole="button" accessibilityLabel={`${ex.name}, fini, ${worked.length} série${worked.length > 1 ? 's' : ''}. Rouvrir`}>
      <View style={[s.okDot, relief.fait(L)]}><Coche color={L.surFait} size={14} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[s.name, { color: L.texte }]} numberOfLines={3}>{ex.name}</Text>
        <Text style={[s.subTxt, { color: L.faitTexte }]} numberOfLines={1}>{worked.length} série{worked.length > 1 ? 's' : ''} · {worked.map(z => fmt(z as never)).join(' · ')}</Text>
      </View>
      <Text style={[s.subTxt, { color: L.accent, fontWeight: '700' }]}>Modifier</Text>
    </Pressable>
  );

  return (
    <View style={[s.card, relief.bulle(L)]}>
      <View style={s.head}>
        <Pressable onPress={A.openSheet} style={s.headMain} accessibilityRole="button" accessibilityLabel={`${ex.name} : ouvrir la fiche`}>
          <ExThumb size={44} uri={ex.img} exId={ex.id} t={t} />
          <Text style={[s.name, { color: L.accent }]}>{ex.name}</Text>
        </Pressable>
        {onPd ? (<>
          <Carnet L={L} on={!!ex.pd?.book} onPress={() => onPd('book')} />
          <Pressable onPress={() => onPd('menu')} style={s.dots} hitSlop={4} accessibilityRole="button" accessibilityLabel={`Options de ${ex.name}`}><Text style={[s.dotsT, { color: L.texte }]}>⋯</Text></Pressable>
        </>) : Platform.OS !== 'ios' ? (
          <MenuAndroid L={L} title={ex.name} groups={[[
            { label: 'Réorganiser', onPress: A.reorder }, { label: 'Remplacer…', onPress: A.replace },
            ...(ssOk ? [{ label: ex.ss ? 'Retirer du superset' : 'Superset avec…', onPress: ex.ss ? A.unlink : onSuperset }] : []),
            { label: 'Repos de cet exercice', onPress: () => A.setRest() }, { label: A.note ? 'Modifier la note' : 'Ajouter une note', onPress: A.addNote },
            ...(A.barLabel ? [{ label: A.barLabel, onPress: A.askBar }] : []), ...(worked.length ? [{ label: 'Exercice fini', onPress: onDone }] : []),
          ], [{ label: 'Ne plus me le proposer', onPress: A.hide }, { label: 'Retirer de la séance', onPress: A.removeEx, danger: true }]]} />
        ) : (
        <Host matchContents style={s.menuHost}>
          {/* C5 (maquette validée par Vuthy, 06/12 et 09/12) : le nom en titre ; « Voir la fiche » retiré (la fiche s'ouvre en touchant
              la photo ou le nom) ; à part, en bas : « Ne plus me le proposer » (C7) et « Retirer de la séance » */}
          <Menu label={<SImage systemName="ellipsis" size={20} color={L.texte} />}>
            <Section title={ex.name}>
              <SButton label="Réorganiser" systemImage="arrow.up.arrow.down" onPress={A.reorder} />
              <SButton label="Remplacer…" systemImage="arrow.left.arrow.right" onPress={A.replace} />
              {ssOk ? <SButton label={ex.ss ? 'Retirer du superset' : tr('Superset avec…')} systemImage="link" onPress={ex.ss ? A.unlink : onSuperset} /> : <></>}
              <SButton label="Repos de cet exercice" systemImage="timer" onPress={() => A.setRest()} />
              <SButton label={A.note ? 'Modifier la note' : 'Ajouter une note'} systemImage="note.text" onPress={A.addNote} />
              {A.barLabel ? <SButton label={A.barLabel} systemImage="scalemass" onPress={A.askBar} /> : <></>}
              {worked.length ? <SButton label="Exercice fini" systemImage="checkmark.circle" onPress={onDone} /> : <></>}
            </Section>
            <Section>
              <SButton label="Ne plus me le proposer" systemImage="eye.slash" onPress={A.hide} />
              <SButton label="Retirer de la séance" systemImage="xmark" role="destructive" onPress={A.removeEx} />
            </Section>
          </Menu>
        </Host>
        )}
      </View>
      <View style={s.sub}>
        <Pressable onPress={() => (onPd ? onPd('rest') : A.setRest())} style={[s.pill, s.pillRow, relief.pastille(L)]} accessibilityRole="button" accessibilityLabel={`Repos ${restTxt(ex.rest)}. Changer`}>
          <Minuteur color={L.pastilleTexte} size={14} /><Text style={[s.pillTxt, { color: L.pastilleTexte }]}>{restTxt(ex.rest)}</Text>
        </Pressable>
        {!!onMontee && !!ex.ru && <MonteeBouton L={L} R={ex.ru} go={onMontee} />}
        {!!onPd && ex.pd?.tag && <JusteAujourdhui L={L} onPress={() => onPd('day')} />}
        {!!ex.pd?.later && <Reporte L={L} txt={ex.pd.later} />}
        {mt !== 'time' && mt !== 'dist' && <Text style={[s.subTxt, { color: L.doux }]}>{ex.rr[0]} à {ex.rr[1]} reps visées{tag ? ` · ${tag}` : ''}</Text>}
        {!!pace && <Text style={[s.subTxt, { color: L.doux }]}>{pace}</Text>}
      </View>
      <ExInfo ex={ex} L={L} onReplace={A.replace} onNote={onPd && (() => onPd('book'))} />
      <ChargeLigne ex={ex} L={L} go={onCharge} />

      {!!onMontee && !!ex.ru && <MonteePanneau L={L} R={ex.ru} go={onMontee} />}
      {rows.length > 0 && <View style={[s.panel, relief.panneau(L)]}>
        <View style={[s.tr, s.th]}>
          <Text style={[s.thTxt, s.cNum, serre && s.cNumP, { color: L.doux }]} numberOfLines={1}>SÉRIE</Text>
          <Text style={[s.thTxt, s.cPrev, serre && s.cPrevP, { color: L.doux }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>PRÉCÉDENT</Text>
          {cols.map(c => <Text key={c.f} style={[s.thTxt, mt === 'time' ? s.cValTime : cols.length === 1 ? s.cValWide : effort ? s.cValX : s.cVal, serre && cols.length > 1 && valP, { color: L.doux, textAlign: 'center' }]}>{c.lab}</Text>)}
          {mt === 'time' && <View style={s.cGo} />}
          {!!effort && <EffortTete L={L} />}
          <View style={[s.cOk, serre && !!effort && s.cOkP, s.thOk]}><Coche color={L.doux} size={12} /></View>
        </View>
        {rows.map((row, k) => {
          const ch = chrono && chrono.row === k ? chrono : null, on = cur === k && !row.logged;
          const rec = row.logged ? recs[row.idx] : null, kc = kindLook(row.kind, L);
          const prevTxt = row.prev ? fmt(row.prev) : '—', key = `${row.logged ? 'l' : 'p'}${row.idx}`;
          const a11yRow = `${kindSay(row).replace("'", '’')}. La dernière fois : ${row.prev ? prevTxt : 'rien'}.`;
          return (
            <View key={key}>
              <ReanimatedSwipeable ref={r => { swipes.current[key] = r; }} friction={2} rightThreshold={40} overshootRight={false}
                renderRightActions={progress => <RemoveAction L={L} progress={progress} label={`Retirer la série ${row.label}`} onPress={() => removeRow(key, k)} />}>
                {/* la ligne laisse voir le fondu du panneau ; « Retirer », dessous, ne se montre que pendant qu'on glisse (RemoveAction) */}
                <View><View style={[s.tr, s.row, on && s.rowOn, on && relief.enCours(L)]} accessibilityLabel={a11yRow} accessibilityState={{ selected: on }}>
                  <Pressable onPress={() => onNum(k)} style={[s.cNum, serre && s.cNumP]} hitSlop={4}
                    accessibilityRole="button" accessibilityLabel={`${a11yRow}${rec ? ` Record : ${REC_WHY[rec]}.` : ''} Type de série${rec ? ' et record' : ''}`}>
                    <View style={[s.num, row.kind !== 'n' && relief.pastille(L)]}>
                      <Text style={[s.numTxt, { color: row.kind === 'n' ? L.texte : kc }, row.label.length > 1 && !rec && s.numTxt2]}>{rec ? '🏆' : row.label}</Text>
                    </View>
                  </Pressable>
                  <Text style={[s.cPrev, serre && s.cPrevP, s.prev, serre && s.prevP, serre && !!effort && prevTxt.length > 8 && { fontSize: prevTxt.length > 9 ? 10 : 11, letterSpacing: -0.4 }, { color: L.doux }]} numberOfLines={1} adjustsFontSizeToFit={serre} minimumFontScale={0.8}>{prevTxt}</Text>
                  <RowCells L={L} row={row} mt={mt} on={on} effort={effort?.(k)} plus={mt === 'wr' && !!ex.sug.up && !row.fol && row.kind === 'n'} focus={focus?.row === k ? focus.field : null} pad={pad} ch={ch} go={k === nextTodo}
                    onCell={f => onCell(k, f)} onCheck={() => onCheck(k)} onChrono={() => onChrono(k)} onChronoStop={onChronoStop} />
                </View></View>
              </ReanimatedSwipeable>
              {bubble === k && rec && <RecBubble L={L} ex={ex} i={i} row={row} kind={rec} onClose={() => onRec(null)} />}
            </View>
          );
        })}
      </View>}
      {!!sline && <Text style={[s.grey, { color: L.doux }]}>{sline}</Text>}
      {!!vline && <Text style={[s.grey, { color: L.doux }]}>{vline}</Text>}
      {!!extra && <Text style={[s.grey, { color: L.doux }]}>{extra}</Text>}
      {!!ex.pd?.next && todo.length === 0 && <ProchaineFois L={L} txt={ex.pd.next.txt} why={ex.pd.next.why} />}
      <Pressable onPress={onAdd} style={s.add} accessibilityRole="button" accessibilityLabel="Ajouter une série">
        <Text style={[s.addTxt, { color: L.accent }]}>+ Ajouter une série</Text>
      </Pressable>
      {todo.length === 0 && rows.length === 0 && !extra && !vline && <Text style={[s.grey, { color: L.doux }]}>Aucune série prévue</Text>}
    </View>
  );
}

// Lignes d'information d'un exercice : douleur déclarée (4c, 09/12), « pas faisable dans le lieu du jour » (Ma salle, lot D, 11/12),
// note épinglée. name : dans la carte d'un superset, on dit de quel exercice on parle.
export function ExInfo({ ex, L, onReplace, name, onNote }: { ex: LiveEx; L: Look; onReplace: () => void; name?: string; onNote?: () => void }) {
  const note = ex.pd && !ex.pd.book ? '' : ex.note || ex.lastNote || '', pre = name ? `${name} · ` : '';
  if (!ex.risk && !ex.nf && !note) return null;
  return (<>
    {!!ex.risk && (
      <Pressable onPress={onReplace} style={[s.risk, { backgroundColor: L.alerteFond }]} accessibilityRole="button" accessibilityLabel={`${pre}Peut charger ${ex.risk}. Remplacer`}>
        <Text style={[s.riskTxt, { color: L.alerte, flexShrink: 1 }]}>⚠ {pre}Peut charger {ex.risk}</Text><Text style={[s.riskTxt, { color: L.alerte, fontWeight: '700' }]}>Remplacer ›</Text>
      </Pressable>
    )}
    {!!ex.nf && (
      <Pressable onPress={onReplace} style={[s.risk, relief.creux(L)]} accessibilityRole="button" accessibilityLabel={`${pre}${ex.nf}. Remplacer`}>
        <Text style={[s.riskTxt, { color: L.creuxTexte, flexShrink: 1 }]}>{pre}{ex.nf}</Text><Text style={[s.riskTxt, { color: L.creuxTexte, fontWeight: '700' }]}>Remplacer ›</Text>
      </Pressable>
    )}
    {!!note && <Text onPress={onNote} accessibilityRole={onNote ? 'button' : undefined} style={[s.note, { color: L.doux }]} numberOfLines={2}>✎ {pre}{note}</Text>}
  </>);
}

// bouton rouge caché sous une ligne qu'on glisse à gauche
// « Retirer » est caché sous la ligne. Les lignes n'ont plus de fond plein (on voit le fondu du panneau) : le bouton reste donc
// invisible tant qu'on ne glisse pas la ligne (progress = 0), comme sur le web.
export function RemoveAction({ L, label, progress, onPress }: { L: Look; label: string; progress: SharedValue<number>; onPress: () => void }) {
  const st = useAnimatedStyle(() => ({ opacity: progress.value > 0.01 ? 1 : 0 }));
  return (
    <Reanimated.View style={st}>
      <Pressable onPress={onPress} style={[s.del, { backgroundColor: L.danger }]} accessibilityRole="button" accessibilityLabel={label}>
        <Text style={[s.delTxt, { color: L.surDanger }]}>Retirer</Text>
      </Pressable>
    </Reanimated.View>
  );
}

// Les cases d'une série (kg, reps, secondes, km…), le bouton du chrono d'un exercice en durée et le ✓ : la même écriture pour la
// ligne d'un exercice et pour la ligne d'un tour de superset.
// plus : la charge proposée est plus lourde que la dernière fois (petite flèche, lot 4) ; on : la série en cours (chiffres plus gros, ✓ entouré) ; go : la ligne qui porte ▶ (la prochaine à faire d'un exercice en durée)
export function RowCells({ L, row, mt, on, focus, pad, ch, go, tight, plus, effort, onCell, onCheck, onChrono, onChronoStop }: {
  L: Look; row: Row; mt: LiveEx['mt']; on: boolean; focus: Field | null; pad: PadState | null; ch: ChronoOn | null; go: boolean; tight?: boolean; plus?: boolean; effort?: EffortCell;
  onCell: (f: Field) => void; onCheck: () => void; onChrono: () => void; onChronoStop: () => void }) {
  const cols = colsOf(mt), held = !!ch && !ch.on && row.vals.sec === ch.sec;
  const petit = usePetit(), serre = petit && !!effort, wide = mt === 'time' ? s.cValTime : cols.length === 1 ? s.cValWide : serre ? s.cValP : petit && !tight ? s.cValS : effort ? s.cValX : tight ? s.cValTight : s.cVal;
  return (<>
    {cols.map((c, ci) => {
      const v = row.vals[c.f];
      const cellOn = focus === c.f, typed = row.logged || row.typed[c.f];
      const shown = ch?.on ? fmtNum(ch.goal || v) : cellOn && pad && !pad.fresh ? pad.text : sxPdc(mt, c.f, v) ? 'PDC' : c.f === 'r' && row.vals.rp ? repsTxt(v, row.vals.rp) : c.f === 'w' && isLb() ? (v == null ? '' : wNum(v)) : cellTxt(c.pf ?? c.f, v); // chrono en marche : l'objectif ; « 6+3+2 »
      // la série en cours a ses chiffres pleins, même proposés (comme le web) ; les lignes d'après restent grises
      const color = row.logged && !cellOn ? L.faitTexte : typed || on || (cellOn && pad && !pad.fresh) ? L.creuxTexte : L.creuxTexteDoux;
      return (
        <Pressable key={c.f} onPress={() => onCell(c.f)} disabled={!!ch?.on} style={wide} accessibilityRole="button"
          accessibilityLabel={`${c.lab} : ${shown === 'PDC' ? 'poids du corps' : shown || 'vide'}${typed ? '' : ', proposé'}. Toucher pour taper`}>
          <View style={[s.box, on && !tight && s.boxOn, row.logged && !cellOn ? s.boxDone : relief.creux(L), cellOn && relief.choisi(L)]}>
            {ch?.on ? <LiveSec L={L} c={ch} /> : <Text style={[s.val, ((on && !tight) || row.logged) && s.valOn, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{shown || '–'}</Text>}
            {row.up && ci === cols.length - 1 && <Text style={[s.up, { color: L.fait }]} accessibilityLabel="mieux que la dernière fois">▲</Text>}
            {plus && c.f === 'w' && !typed && !cellOn && <Text style={[s.up, { color: L.fait }]} accessibilityLabel="plus lourd que la dernière fois">▲</Text>}
          </View>
        </Pressable>
      );
    })}
    {/* ▶ sur la prochaine ligne à faire seulement ; ■ arrête et garde le temps dans la ligne */}
    {mt === 'time' && (!ch?.on && !go ? <View style={s.cGo} /> : (
      <Pressable onPress={() => (ch?.on ? onChronoStop() : onChrono())} style={s.cGo} hitSlop={{ top: 8, bottom: 8, left: 6 }} accessibilityRole="button" accessibilityLabel={ch?.on ? 'Arrêter le chrono' : held ? 'Reprendre le chrono' : 'Lancer le chrono'}>
        <View style={[s.check, { backgroundColor: L.boutonBas }]}><SymbolView name={ch?.on ? 'stop.fill' : 'play.fill'} size={14} tintColor={L.surBouton} fallback={<Text style={{ color: L.surBouton }}>{ch?.on ? '■' : '▶'}</Text>} /></View>
      </Pressable>))}
    {!!effort && <EffortPastille L={L} row={row} x={effort} />}
    <Pressable onPress={onCheck} style={[s.cOk, serre && s.cOkP]} hitSlop={6} accessibilityRole="checkbox" accessibilityState={{ checked: row.logged }}
      accessibilityLabel={row.logged ? 'Série validée. Toucher pour la remettre à faire' : ch?.on ? 'Arrêter le chrono et noter la série' : 'Valider cette série telle quelle'}>
      <View style={[s.check, row.logged ? relief.fait(L) : on ? { borderColor: L.enCoursTrait, borderWidth: 1.5 } : relief.rond(L)]}>
        <Coche color={row.logged ? L.surFait : on ? L.texte : L.rondTexte} />
      </View>
    </Pressable>
  </>);
}

// Chrono en marche : le temps qui passe dans la case de la ligne (le gros temps et les boutons sont dans la barre du bas, choix B du 17/12)
function LiveSec({ L, c }: { L: Look; c: ChronoOn }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(iv); }, [c.key]);
  const sec = Chrono.elapsed(c.key, now), hit = !!c.goal && sec >= c.goal;
  return <Text style={[s.val, { color: hit ? L.fait : L.creuxTexte }]} numberOfLines={1} accessibilityRole="timer">{clockTxt(sec)}</Text>;
}

// Bulle d'un record (tap sur 🏆) : le type en clair, « 85 × 8 (18 nov.) → 87,5 × 8 », l'écart, Voir l'historique, Partager.
// Fermée à la validation suivante (écran Séance).
export function RecBubble({ L, ex, i, row, kind, onClose }: { L: Look; ex: LiveEx; i: number; row: Row; kind: RecKind; onClose: () => void }) {
  const mt = ex.mt ?? 'wr', s0 = ex.sets[row.idx];
  const before = recordBefore(kind, ex.best?.all ?? null, [...(ex.dayOther ?? []), ...ex.sets.slice(0, row.idx).filter(x => ex.wuStats || !x.wu)]);
  const label = kind === 'charge' ? 'Charge max' : kind === 'one' ? '1 rep (vrai 1RM)' : kind === 'reps' ? 'Reps max' : kind === 'volume' ? 'Volume max (série)' : kind === 'aid' ? 'Moins d’aide' : kind === 'time' ? 'Durée max' : 'Distance max';
  const line = recLine(before, s0, mt), gap = recGap(kind, before, s0);
  return (
    <View style={[s.bubble, { backgroundColor: L.panneauPlein, borderColor: L.record }]}>
      <View style={[s.bubbleTip, { borderBottomColor: L.record }]} />
      <Text style={[s.bT, { color: L.texte }]}>🏆 {label}</Text>
      <Text style={[s.bS, { color: L.doux }]}>{REC_WHY[kind]}</Text>
      <Text style={[s.bL, { color: L.texte }]}>{line}{gap ? <Text style={{ color: L.faitTexte, fontWeight: '700' }}>{`  ${gap}`}</Text> : null}</Text>
      <View style={s.bRow}>
        <Pressable onPress={() => { onClose(); if (navOnce()) router.push({ pathname: '/exercice', params: { i: String(i), tab: 'hist' } }); }} style={[s.bBtn, relief.creux(L)]} accessibilityRole="button">
          <Text style={[s.bBtnT, { color: L.creuxTexte }]}>Voir l’historique</Text>
        </Pressable>
        <Pressable onPress={() => Share.share({ message: `Nouveau record 🏆 ${ex.name} · ${label.toLowerCase()} : ${line}` }).catch(() => {})} style={[s.bBtn, relief.creux(L)]} accessibilityRole="button">
          <Text style={[s.bBtnT, { color: L.creuxTexte }]}>Partager</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 24, paddingVertical: space[3] },
  folded: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4] },
  okDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[3], gap: space[2] },
  headMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  name: { flex: 1, fontSize: font.lg + 1, fontWeight: '800' },
  menuHost: { width: 44, height: 44 },
  risk: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[2], borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: 7, marginTop: space[2], marginHorizontal: space[3] },
  riskTxt: { fontSize: font.sm, fontWeight: '600' },
  dots: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -8 }, dotsT: { fontSize: 24, fontWeight: '800', lineHeight: 26 },
  sub: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2], paddingHorizontal: space[3], marginTop: space[2] },
  pill: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: 5 },
  pillRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pillTxt: { fontSize: font.sm, fontWeight: '800', fontVariant: ['tabular-nums'] },
  subTxt: { fontSize: font.sm },
  note: { fontSize: font.sm, paddingHorizontal: space[3], marginTop: space[1] },
  panel: { marginHorizontal: space[2], marginTop: space[3], borderRadius: 18, overflow: 'hidden', paddingBottom: space[1] },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[2] },
  th: { marginTop: space[2], marginBottom: space[1] },
  thOk: { alignItems: 'flex-end', paddingRight: 11 },
  thTxt: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  row: { minHeight: 46, paddingVertical: 3, marginHorizontal: 4, borderRadius: radius.md, borderWidth: 1.5, borderColor: 'transparent', paddingHorizontal: 4 },
  rowOn: { minHeight: 54 },
  cNum: { width: 40 }, cPrev: { flex: 1, paddingLeft: space[2], paddingRight: space[1] },
  cVal: { width: 66, paddingHorizontal: 3 }, cValX: { width: 58, paddingHorizontal: 2 }, cValP: { width: 50, paddingHorizontal: 1 }, cValS: { width: 55, paddingHorizontal: 2 }, cNumP: { width: 34 }, cPrevP: { paddingLeft: 2, paddingRight: 1 }, cOkP: { width: 37 }, prevP: { fontSize: 12 }, cValTight: { width: 60, paddingHorizontal: 3 }, cValWide: { width: 132, paddingHorizontal: 3 }, cValTime: { width: 88, paddingHorizontal: 3 }, cGo: { width: 44, alignItems: 'flex-end' }, cOk: { width: 44, alignItems: 'flex-end' },
  num: { width: 32, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  numTxt: { fontSize: font.md, fontWeight: '800' },
  numTxt2: { fontSize: font.sm }, // « RP » : deux lettres dans la même case
  prev: { fontSize: 13, fontWeight: '500' },
  box: { height: 36, borderRadius: 10, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  boxOn: { height: 42, borderRadius: 12 },
  boxDone: { backgroundColor: 'transparent' },
  val: { fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  valOn: { fontSize: 20, fontWeight: '800' },
  up: { position: 'absolute', right: 2, top: 0, fontSize: 10, fontWeight: '800' },
  check: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  del: { flex: 1, justifyContent: 'center', alignItems: 'center', width: 96 },
  delTxt: { fontSize: font.md, fontWeight: '700' },
  grey: { fontSize: font.sm, paddingHorizontal: space[3], marginTop: space[2], lineHeight: 18 },
  add: { marginHorizontal: space[3], marginTop: space[1], minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  addTxt: { fontSize: font.md, fontWeight: '800' },
  bubble: { marginHorizontal: space[3], marginVertical: space[1], borderRadius: radius.md, borderWidth: 1.5, padding: space[3], gap: 2 },
  bubbleTip: { position: 'absolute', top: -8, left: 18, width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  bT: { fontSize: font.md, fontWeight: '800' }, bS: { fontSize: font.sm }, bL: { fontSize: font.md, fontWeight: '600', marginTop: space[1] },
  bRow: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  bBtn: { flex: 1, borderRadius: radius.sm, paddingVertical: space[2], alignItems: 'center' }, bBtnT: { fontSize: font.sm, fontWeight: '700' },
});
