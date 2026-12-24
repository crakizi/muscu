import { Button as SButton, Host, Image as SImage, Menu, Section } from '@expo/ui/swift-ui';
import { Haptics } from '@/data/feel'; // vibration des boutons : Profil › Sons et vibrations (19/12)
import { router } from 'expo-router';
import { ActionSheetIOS, Alert, Pressable, Share, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ExThumb } from '@/components/ex-thumb';
import { act, call, echec, type LiveEx } from '@/data/bridge';
import { Chrono, clockTxt } from '@/data/chrono';
import { paceLine, type RecKind } from '@/data/measure';
import { navOnce } from '@/data/once';
import { cellTxt, type Field, fmtNum, type PadField, type PadState } from '@/data/pad';
import { recGap, recLine, recordBefore, recSet, REC_WHY } from '@/data/records-live';
import { goalTag } from '@/data/seance-extra';
import { kindSay, moreLastTime, repsTxt, type Row, startLine, variantLine } from '@/data/seance-rows';
import { kindColor } from '@/screens/seance/numpad';
import { BAR_LABEL } from '@/screens/seance/plate-bar';
import { isLb, wIn, wNum, wTxt } from '@/data/unites';
import { font, radius, space, type Tokens } from '@/theme';

// Un exercice de la séance, façon Hevy (maquette S1 validée par Vuthy, 06/12) : petite photo + nom (un tap = la fiche), ⋯ à droite
// (petit menu, option B) ; dessous la pastille de repos et les reps visées ; puis le tableau SÉRIE | PRÉCÉDENT | KG | RÉPS | ✓
// (largeurs fixes : le numéro et PRÉCÉDENT ne se touchent jamais). Cases grises = proposées (✓ les valide telles quelles),
// noires = tapées ou notées. Ligne validée en vert ; ▲ verte si mieux que la même série la dernière fois (sinon rien, jamais de rouge).
// Glisser une ligne à gauche → « Retirer » (rouge = supprimer). « + Ajouter une série » reprend en gris la ligne du dessus.
export type Col = { f: Field; lab: string; pf?: PadField }; // pf : la façon de taper et d'afficher (temps d'une course : min:s)
export function colsOf(mt: LiveEx['mt']): Col[] {
  if (mt === 'r') return [{ f: 'r', lab: 'RÉPS' }];
  if (mt === 'time') return [{ f: 'sec', lab: 'SEC' }];
  if (mt === 'dist') return [{ f: 'km', lab: 'KM' }, { f: 'sec', lab: 'TEMPS', pf: 'min' }];
  return [{ f: 'w', lab: mt === 'lest' ? (isLb() ? '+LB' : '+KG') : mt === 'assist' ? 'AIDE' : isLb() ? 'LB' : 'KG' }, { f: 'r', lab: 'RÉPS' }]; // livres : Profil › Unités
}
const restTxt = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`);
const REST_OPTS = [60, 90, 105, 120, 150, 180, 240];

type Props = {
  ex: LiveEx; i: number; t: Tokens; rows: Row[]; recs: (RecKind | null)[]; all: LiveEx[]; ssOk: boolean;
  focus: { row: number; field: Field } | null; pad: PadState | null; bubble: number | null;
  onCell: (row: number, field: Field) => void; onCheck: (row: number) => void; onRemove: (row: number) => void; onAdd: () => void; onRec: (row: number | null) => void;
  onNum: (row: number) => void; // toucher le numéro : feuille « Type de série » (décision Séance 8 du 18/12)
  onDone: () => void; // « Exercice fini » (menu ⋯) : la carte se replie
  // exercice en durée (17/12) : la ligne du chrono (en marche, ou arrêté et prêt à reprendre)
  chrono: ChronoOn | null; onChrono: (row: number) => void; onChronoStop: () => void; onChronoCancel: () => void;
  onRemoved?: (text: string) => void; // exercice retiré de la séance : bandeau « Annuler » 5 s (décision 7, 18/12)
};
type ChronoOn = { row: number; on: boolean; key: string; goal: number; sec: number };
export function ExerciseBlock({ ex, i, t, rows, recs, all, ssOk, focus, pad, bubble, onCell, onCheck, onRemove, onAdd, onRec, onNum, onDone, chrono, onChrono, onChronoStop, onChronoCancel, onRemoved }: Props) {
  const mt = ex.mt ?? 'wr', cols = colsOf(mt), dark = useColorScheme() === 'dark';
  // « Retirer » : la ligne se referme d'abord, puis elle est retirée. Retirée tout de suite, elle disparaissait pendant que
  // le geste de glissement était encore en cours, et plus aucune ligne ne se laissait glisser ensuite (jusqu'au redémarrage)
  const swipes = useRef<Record<string, SwipeableMethods | null>>({});
  const removeRow = (key: string, k: number) => { swipes.current[key]?.close(); setTimeout(() => onRemove(k), 250); };
  const fmt = (s: { w?: number; r?: number; sec?: number; km?: number }) => recSet(s as never, mt);
  const extra = moreLastTime(rows, ex.prev?.sets ?? null, fmt), vline = variantLine(ex.sib, ex.eq, ex.prev?.sets ?? null, fmt);
  const sline = startLine(ex.start, mt, ex.sets, ex.prev?.sets ?? null, isLb() ? wTxt : undefined); // remplaçant jamais fait : son poids de départ « environ » (10/12)
  const pace = mt === 'dist' ? paceLine(ex.sets) : null;
  const note = ex.note || ex.lastNote || '';
  const openSheet = () => { if (navOnce()) router.push({ pathname: '/exercice', params: { i: String(i) } }); };
  const setRest = () => ActionSheetIOS.showActionSheetWithOptions({ title: `Repos après ${ex.name}`, message: 'Pour cet exercice, à chaque séance', options: [...REST_OPTS.map(restTxt), 'Annuler'], cancelButtonIndex: REST_OPTS.length },
    k => { if (k < REST_OPTS.length) call('setRest', i, REST_OPTS[k]).catch(echec); });
  const superset = () => {
    if (ex.ss) { call('ssUnlink', i).catch(echec); return; }
    const L = all.map((e, j) => ({ e, j })).filter(({ e, j }) => j !== i && !e.hidden && !e.dropped && !e.swapped);
    if (!L.length) { Alert.alert('Superset', 'Aucun autre exercice dans la séance.'); return; }
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Ajouter à un superset avec…', message: 'On enchaîne les deux ; le repos se lance après le dernier.', options: [...L.map(({ e }) => e.name + (e.ss ? `  (superset ${e.ss})` : '')), 'Annuler'], cancelButtonIndex: L.length },
      k => { if (k < L.length) call('ssLink', i, L[k].j).then(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(echec); });
  };
  const addNote = () => Alert.prompt('Note de l’exercice', 'Elle revient à la prochaine séance (ex. siège cran 4, prise neutre)', [{ text: 'Annuler', style: 'cancel' },
    { text: 'Enregistrer', onPress: (v?: string) => act('note', { i, note: String(v ?? '').trim() }) }], 'plain-text', ex.note || ex.lastNote || '');
  const removeEx = () => Alert.alert(`Retirer ${ex.name} ?`, ex.sets.length ? 'Ses séries déjà notées sont gardées dans la séance.' : undefined, [{ text: 'Annuler', style: 'cancel' },
    { text: 'Retirer', style: 'destructive', onPress: () => { call<{ kind: string } | null>('removeEx', i).then(r => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); if (r) onRemoved?.(r.kind === 'hide' ? `${ex.name} retiré · séries gardées` : `${ex.name} retiré`); }).catch(echec); } }]);
  const go = (pathname: string, params?: Record<string, string>) => { if (navOnce()) router.push(params ? { pathname: pathname as never, params } : (pathname as never)); };
  // poids de la barre (type de barre de cet exercice) : sert aux disques et à l'échauffement proposé ; même réglage que le Profil web
  const askBar = () => { const b = ex.bar; if (!b) return;
    Alert.prompt(`Poids de la ${BAR_LABEL[b.kind]}`, `En ${isLb() ? 'livres' : 'kilos'}, barre seule. 0 si tu ne sais pas : on compte alors juste les disques.`, [{ text: 'Annuler', style: 'cancel' },
      { text: 'Enregistrer', onPress: (v?: string) => { const x = parseFloat(String(v ?? '').replace(',', '.')), kg = wIn(x) ?? x; if (kg >= 0 && kg <= 60) act('bar', { kind: b.kind, kg }); } }], 'plain-text', b.kg != null ? (isLb() ? wNum(b.kg) : String(b.kg).replace('.', ',')) : '', 'decimal-pad'); };
  const worked = ex.sets.filter(z => !z.wu), tag = goalTag(ex.hint, ex.sets);
  const todo = rows.filter(r => !r.logged).map(r => rows.indexOf(r)), nextTodo = chrono && chrono.row >= 0 ? chrono.row : todo[0];

  // « Exercice fini » : une seule ligne, un toucher la rouvre (le « Fini » / « Modifier » du web)
  if (ex.done && worked.length) return (
    <Pressable onPress={() => { Haptics.selectionAsync(); act('reopen', { i }); }} style={[s.card, s.folded, { backgroundColor: t.card }, ex.ss ? { borderLeftWidth: 4, borderLeftColor: t.roles.soft } : null]}
      accessibilityRole="button" accessibilityLabel={`${ex.name}, fini, ${worked.length} série${worked.length > 1 ? 's' : ''}. Rouvrir`}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[s.name, { color: t.text }]} numberOfLines={1}><Text style={{ color: t.fn.ok }}>✓ </Text>{ex.name}</Text>
        <Text style={[s.subTxt, { color: t.muted }]} numberOfLines={1}>{worked.length} série{worked.length > 1 ? 's' : ''} · {worked.map(z => fmt(z as never)).join(' · ')}</Text>
      </View>
      <Text style={[s.subTxt, { color: t.accent, fontWeight: '700' }]}>Modifier</Text>
    </Pressable>
  );

  return (
    <View style={[s.card, { backgroundColor: t.card }, ex.ss ? { borderLeftWidth: 4, borderLeftColor: t.roles.soft } : null]}>
      {!!ex.ss && <Text style={[s.ssTag, { color: t.accent }]}>⛓ Superset {ex.ss}{ex.ssNext ? ` · puis ${ex.ssNext}` : ' · repos après celui-ci'}</Text>}
      <View style={s.head}>
        <Pressable onPress={openSheet} style={s.headMain} accessibilityRole="button" accessibilityLabel={`${ex.name} : ouvrir la fiche`}>
          <ExThumb size={40} uri={ex.img} exId={ex.id} t={t} />
          <Text style={[s.name, { color: t.accent }]} numberOfLines={2}>{ex.name}</Text>
        </Pressable>
        <Host matchContents style={s.menuHost}>
          {/* C5 (maquette validée par Vuthy, 06/12 et 09/12, idée de Hevy et Alpha) : le nom en titre ; « Voir la fiche » retiré
              (la fiche s'ouvre en touchant la photo ou le nom) ; à part, en bas : « Ne plus me le proposer » (C7) et « Retirer de la séance » */}
          <Menu label={<SImage systemName="ellipsis" size={20} color={t.muted} />}>
            <Section title={ex.name}>
              <SButton label="Réorganiser" systemImage="arrow.up.arrow.down" onPress={() => go('/modifier-seance')} />
              <SButton label="Remplacer…" systemImage="arrow.left.arrow.right" onPress={() => go('/remplacer', { i: String(i) })} />
              {ssOk ? <SButton label={ex.ss ? 'Retirer du superset' : 'Ajouter à un superset'} systemImage="link" onPress={superset} /> : <></>}
              <SButton label="Repos de cet exercice" systemImage="timer" onPress={setRest} />
              <SButton label={note ? 'Modifier la note' : 'Ajouter une note'} systemImage="note.text" onPress={addNote} />
              {ex.bar && mt === 'wr' ? <SButton label={`Poids de la ${BAR_LABEL[ex.bar.kind]}${ex.bar.kg ? ` : ${isLb() ? wTxt(ex.bar.kg) : `${String(ex.bar.kg).replace('.', ',')} kg`}` : ''}`} systemImage="scalemass" onPress={askBar} /> : <></>}
              {worked.length ? <SButton label="Exercice fini" systemImage="checkmark.circle" onPress={onDone} /> : <></>}
            </Section>
            <Section>
              <SButton label="Ne plus me le proposer" systemImage="eye.slash" onPress={() => go('/masquer', { i: String(i), name: ex.name, id: ex.id, ...(ex.img ? { img: ex.img } : {}) })} />
              <SButton label="Retirer de la séance" systemImage="xmark" role="destructive" onPress={removeEx} />
            </Section>
          </Menu>
        </Host>
      </View>
      <View style={s.sub}>
        <Pressable onPress={setRest} hitSlop={{ top: 9, bottom: 9, left: 4, right: 4 }} style={[s.pill, { backgroundColor: t.soft }]} accessibilityRole="button" accessibilityLabel={`Repos ${restTxt(ex.rest)}. Changer`}>
          <Text style={[s.pillTxt, { color: dark ? t.accent : t.roles.hero }]}>⏱ {restTxt(ex.rest)}</Text>
        </Pressable>
        {mt !== 'time' && mt !== 'dist' && <Text style={[s.subTxt, { color: t.muted }]}>{ex.rr[0]}-{ex.rr[1]} reps visées{tag ? ` · ${tag}` : ''}</Text>}
        {!!pace && <Text style={[s.subTxt, { color: t.muted }]}>{pace}</Text>}
      </View>
      {/* 4c (09/12) : ligne ambre si l'exercice peut charger une douleur déclarée ; elle ouvre « Remplacer » */}
      {!!ex.risk && (
        <Pressable onPress={() => go('/remplacer', { i: String(i) })} style={[s.risk, { backgroundColor: t.fn.warnFill + '26' }]} accessibilityRole="button" accessibilityLabel={`Peut charger ${ex.risk}. Remplacer`}>
          <Text style={[s.riskTxt, { color: t.fn.warn }]}>⚠ Peut charger {ex.risk}</Text><Text style={[s.riskTxt, { color: t.fn.warn, fontWeight: '700' }]}>Remplacer ›</Text>
        </Pressable>
      )}
      {/* « Ma salle », lot D (11/12) : l'exercice ne se fait pas dans le lieu du jour ; la ligne ouvre « Remplacer » (rien n'est remplacé tout seul) */}
      {!!ex.nf && (
        <Pressable onPress={() => go('/remplacer', { i: String(i) })} style={[s.risk, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel={`${ex.nf}. Remplacer`}>
          <Text style={[s.riskTxt, { color: t.text }]}>{ex.nf}</Text><Text style={[s.riskTxt, { color: t.text, fontWeight: '700' }]}>Remplacer ›</Text>
        </Pressable>
      )}
      {!!note && <Text style={[s.note, { color: t.muted }]} numberOfLines={2}>✎ {note}</Text>}

      {/* en-tête du tableau seulement s'il y a des lignes (exercice vidé : la ligne grise « La dernière fois… » suffit) */}
      {rows.length > 0 && <View style={[s.tr, s.th]}>
        <Text style={[s.thTxt, s.cNum, { color: t.muted }]}>SÉRIE</Text>
        <Text style={[s.thTxt, s.cPrev, { color: t.muted }]}>PRÉCÉDENT</Text>
        {cols.map(c => <Text key={c.f} style={[s.thTxt, mt === 'time' ? s.cValTime : cols.length === 1 ? s.cValWide : s.cVal, { color: t.muted, textAlign: 'center' }]}>{c.lab}</Text>)}
        {mt === 'time' && <View style={s.cGo} />}
        <Text style={[s.thTxt, s.cOk, { color: t.muted, textAlign: 'center' }]}>✓</Text>
      </View>}
      {rows.map((row, k) => {
        const ch = chrono && chrono.row === k ? chrono : null, held = !!ch && !ch.on && row.vals.sec === ch.sec;
        const rec = row.logged ? recs[row.idx] : null, kc = kindColor(row.kind, t), on = focus?.row === k;
        const prevTxt = row.prev ? fmt(row.prev) : '—';
        const a11yRow = `${kindSay(row).replace("'", '’')}. La dernière fois : ${row.prev ? prevTxt : 'rien'}.`;
        return (
          <View key={`${row.logged ? 'l' : 'p'}${row.idx}`}>
            <ReanimatedSwipeable ref={r => { swipes.current[`${row.logged ? 'l' : 'p'}${row.idx}`] = r; }} friction={2} rightThreshold={40} overshootRight={false}
              renderRightActions={() => (
                <Pressable onPress={() => removeRow(`${row.logged ? 'l' : 'p'}${row.idx}`, k)} style={[s.del, { backgroundColor: t.fn.err }]} accessibilityRole="button" accessibilityLabel={`Retirer la série ${row.label}`}>
                  <Text style={s.delTxt}>Retirer</Text>
                </Pressable>
              )}>
              {/* fond opaque (carte) sous la teinte verte : le bouton « Retirer » ne doit pas se voir à travers la ligne */}
              <View style={{ backgroundColor: t.card }}><View style={[s.tr, s.row, { backgroundColor: row.logged ? t.fn.ok + '2E' : t.card }]} accessibilityLabel={a11yRow}>
                <Pressable onPress={() => onNum(k)} style={s.cNum} hitSlop={{ top: 8, bottom: 8 }}
                  accessibilityRole="button" accessibilityLabel={`${a11yRow}${rec ? ` Record : ${REC_WHY[rec]}.` : ''} Type de série${rec ? ' et record' : ''}`}>
                  <View style={[s.num, row.kind !== 'n' && { backgroundColor: kc + '26' }]}>
                    <Text style={[s.numTxt, { color: row.kind === 'n' ? t.text : kc }, row.label.length > 1 && !rec && s.numTxt2]}>{rec ? '🏆' : row.label}</Text>
                  </View>
                </Pressable>
                <Text style={[s.cPrev, s.prev, { color: t.muted }]} numberOfLines={1}>{prevTxt}</Text>
                {cols.map((c, ci) => {
                  const v = row.vals[c.f];
                  const cellOn = on && focus?.field === c.f, typed = row.logged || row.typed[c.f];
                  const shown = ch?.on ? fmtNum(ch.goal || v) : cellOn && pad && !pad.fresh ? pad.text : c.f === 'r' && row.vals.rp ? repsTxt(v, row.vals.rp) : c.f === 'w' && isLb() ? (v == null ? '' : wNum(v)) : cellTxt(c.pf ?? c.f, v); // chrono en marche : l'objectif ; « 6+3+2 »
                  return (
                    <Pressable key={c.f} onPress={() => onCell(k, c.f)} disabled={!!ch?.on} hitSlop={{ top: 5, bottom: 5 }} style={mt === 'time' ? s.cValTime : cols.length === 1 ? s.cValWide : s.cVal} accessibilityRole="button"
                      accessibilityLabel={`${c.lab} : ${shown || 'vide'}${typed ? '' : ', proposé'}. Toucher pour taper`}>
                      <View style={[s.box, { backgroundColor: row.logged ? 'transparent' : t.sunken, borderColor: cellOn ? t.accent : 'transparent' }]}>
                        {ch?.on ? <LiveSec t={t} c={ch} /> : <Text style={[s.val, { color: typed || (cellOn && pad && !pad.fresh) ? t.text : t.muted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{shown || '–'}</Text>}
                        {row.up && ci === cols.length - 1 && <Text style={[s.up, { color: t.fn.ok }]} accessibilityLabel="mieux que la dernière fois">▲</Text>}
                      </View>
                    </Pressable>
                  );
                })}
                {/* ▶ sur la prochaine ligne à faire seulement ; ■ arrête et garde le temps dans la ligne */}
                {mt === 'time' && (!ch?.on && k !== nextTodo ? <View style={s.cGo} /> : (
                  <Pressable onPress={() => (ch?.on ? onChronoStop() : onChrono(k))} style={s.cGo} hitSlop={{ top: 8, bottom: 8, left: 6 }} accessibilityRole="button" accessibilityLabel={ch?.on ? 'Arrêter le chrono' : held ? 'Reprendre le chrono' : 'Lancer le chrono'}>
                    <View style={[s.check, { backgroundColor: t.action }]}><SymbolView name={ch?.on ? 'stop.fill' : 'play.fill'} size={14} tintColor={t.onAction} fallback={<Text style={{ color: t.onAction }}>{ch?.on ? '■' : '▶'}</Text>} /></View>
                  </Pressable>))}
                <Pressable onPress={() => onCheck(k)} style={s.cOk} hitSlop={{ top: 7, bottom: 7, right: 6 }} accessibilityRole="checkbox" accessibilityState={{ checked: row.logged }}
                  accessibilityLabel={row.logged ? 'Série validée. Toucher pour la remettre à faire' : ch?.on ? 'Arrêter le chrono et noter la série' : 'Valider cette série telle quelle'}>
                  <View style={[s.check, { backgroundColor: row.logged ? t.fn.ok : t.sunken }]}><Text style={[s.checkTxt, { color: row.logged ? '#fff' : t.muted }]}>✓</Text></View>
                </Pressable>
              </View></View>
            </ReanimatedSwipeable>
            {bubble === k && rec && <RecBubble t={t} ex={ex} i={i} row={row} kind={rec} onClose={() => onRec(null)} />}
          </View>
        );
      })}
      {!!sline && <Text style={[s.grey, { color: t.muted }]}>{sline}</Text>}
      {!!vline && <Text style={[s.grey, { color: t.muted }]}>{vline}</Text>}
      {!!extra && <Text style={[s.grey, { color: t.muted }]}>{extra}</Text>}
      <Pressable onPress={onAdd} style={[s.add, { backgroundColor: t.sunken }]} accessibilityRole="button" accessibilityLabel="Ajouter une série">
        <Text style={[s.addTxt, { color: t.text }]}>+ Ajouter une série</Text>
      </Pressable>
      {todo.length === 0 && rows.length === 0 && !extra && !vline && <Text style={[s.grey, { color: t.muted }]}>Aucune série prévue</Text>}
    </View>
  );
}

// Chrono en marche : le temps qui passe dans la case de la ligne (le gros temps et les boutons sont dans la barre du bas, choix B du 17/12)
function LiveSec({ t, c }: { t: Tokens; c: ChronoOn }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(iv); }, [c.key]);
  const sec = Chrono.elapsed(c.key, now), hit = !!c.goal && sec >= c.goal;
  return <Text style={[s.val, { color: hit ? t.fn.ok : t.text }]} numberOfLines={1} accessibilityRole="timer">{clockTxt(sec)}</Text>;
}

// Bulle d'un record (tap sur 🏆) : le type en clair, « 85 × 8 (18 nov.) → 87,5 × 8 », l'écart, Voir l'historique, Partager.
// Fermée à la validation suivante (écran Séance).
function RecBubble({ t, ex, i, row, kind, onClose }: { t: Tokens; ex: LiveEx; i: number; row: Row; kind: RecKind; onClose: () => void }) {
  const mt = ex.mt ?? 'wr', s0 = ex.sets[row.idx];
  const before = recordBefore(kind, ex.best?.all ?? null, [...(ex.dayOther ?? []), ...ex.sets.slice(0, row.idx).filter(x => ex.wuStats || !x.wu)]);
  const label = kind === 'charge' ? 'Charge max' : kind === 'one' ? '1 rep (vrai 1RM)' : kind === 'reps' ? 'Reps max' : kind === 'volume' ? 'Volume max (série)' : kind === 'aid' ? 'Moins d’aide' : kind === 'time' ? 'Durée max' : 'Distance max';
  const line = recLine(before, s0, mt), gap = recGap(kind, before, s0);
  return (
    <View style={[s.bubble, { backgroundColor: t.card, borderColor: t.fn.record }]}>
      <View style={[s.bubbleTip, { borderBottomColor: t.fn.record }]} />
      <Text style={[s.bT, { color: t.text }]}>🏆 {label}</Text>
      <Text style={[s.bS, { color: t.muted }]}>{REC_WHY[kind]}</Text>
      <Text style={[s.bL, { color: t.text }]}>{line}{gap ? <Text style={{ color: t.fn.ok, fontWeight: '700' }}>{`  ${gap}`}</Text> : null}</Text>
      <View style={s.bRow}>
        <Pressable onPress={() => { onClose(); if (navOnce()) router.push({ pathname: '/exercice', params: { i: String(i), tab: 'hist' } }); }} style={[s.bBtn, { backgroundColor: t.sunken }]} accessibilityRole="button">
          <Text style={[s.bBtnT, { color: t.text }]}>Voir l’historique</Text>
        </Pressable>
        <Pressable onPress={() => Share.share({ message: `Nouveau record 🏆 ${ex.name} · ${label.toLowerCase()} : ${line}` }).catch(() => {})} style={[s.bBtn, { backgroundColor: t.sunken }]} accessibilityRole="button">
          <Text style={[s.bBtnT, { color: t.text }]}>Partager</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.lg, paddingVertical: space[3], overflow: 'hidden' },
  folded: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4] },
  ssTag: { fontSize: font.xs, fontWeight: '700', paddingHorizontal: space[3], marginBottom: space[1] },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[3], gap: space[2] },
  headMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  name: { flex: 1, fontSize: font.lg, fontWeight: '700' },
  menuHost: { width: 44, height: 44 },
  risk: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: radius.sm, paddingHorizontal: space[3], paddingVertical: 7, marginTop: space[2] },
  riskTxt: { fontSize: font.sm, fontWeight: '600' },
  sub: { flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[3], marginTop: space[2] },
  pill: { borderRadius: radius.pill, paddingHorizontal: space[3], paddingVertical: 4 },
  pillTxt: { fontSize: font.sm, fontWeight: '700' },
  subTxt: { fontSize: font.sm },
  note: { fontSize: font.sm, paddingHorizontal: space[3], marginTop: space[1] },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[3] },
  th: { marginTop: space[3], marginBottom: space[1] },
  thTxt: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  row: { minHeight: 44, paddingVertical: 3 },
  cNum: { width: 44 }, cPrev: { flex: 1, paddingLeft: space[2], paddingRight: space[1] },
  cVal: { width: 66, paddingHorizontal: 3 }, cValWide: { width: 132, paddingHorizontal: 3 }, cValTime: { width: 88, paddingHorizontal: 3 }, cGo: { width: 44, alignItems: 'flex-end' }, cOk: { width: 44, alignItems: 'flex-end' },
  num: { width: 32, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  numTxt: { fontSize: font.md, fontWeight: '800' },
  numTxt2: { fontSize: font.sm }, // « RP » : deux lettres dans la même case
  prev: { fontSize: 13, fontWeight: '500' },
  box: { height: 34, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  val: { fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  up: { position: 'absolute', right: 2, top: 0, fontSize: 10, fontWeight: '800' },
  check: { width: 34, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  checkTxt: { fontSize: font.md, fontWeight: '900' },
  chr: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginHorizontal: space[3], marginVertical: space[1], borderRadius: radius.md, paddingHorizontal: space[4], paddingVertical: space[2] },
  chrT: { fontSize: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }, chrG: { flex: 1, fontSize: font.sm, fontWeight: '600' }, chrB: { fontSize: font.sm, fontWeight: '700', textAlign: 'right' },
  del: { justifyContent: 'center', alignItems: 'center', width: 96 },
  delTxt: { color: '#fff', fontSize: font.md, fontWeight: '700' },
  grey: { fontSize: font.sm, paddingHorizontal: space[3], marginTop: space[2], lineHeight: 18 },
  add: { marginHorizontal: space[3], marginTop: space[2], borderRadius: radius.sm, paddingVertical: space[2], alignItems: 'center' },
  addTxt: { fontSize: font.md, fontWeight: '700' },
  bubble: { marginHorizontal: space[3], marginVertical: space[1], borderRadius: radius.md, borderWidth: 1.5, padding: space[3], gap: 2 },
  bubbleTip: { position: 'absolute', top: -8, left: 18, width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  bT: { fontSize: font.md, fontWeight: '800' }, bS: { fontSize: font.sm }, bL: { fontSize: font.md, fontWeight: '600', marginTop: space[1] },
  bRow: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  bBtn: { flex: 1, borderRadius: radius.sm, paddingVertical: space[2], alignItems: 'center' }, bBtnT: { fontSize: font.sm, fontWeight: '700' },
});
