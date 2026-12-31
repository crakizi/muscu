import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { ActionSheetIOS, Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ExThumb } from '@/components/ex-thumb';
import { act, type LiveEx } from '@/data/bridge';
import { Haptics } from '@/data/feel';
import { tr } from '@/data/i18n';
import type { RecKind } from '@/data/measure';
import type { Field, PadState } from '@/data/pad';
import { recSet, REC_WHY } from '@/data/records-live';
import { goalTag } from '@/data/seance-extra';
import { kindSay, moreLastTime, type Row, startLine, variantLine } from '@/data/seance-rows';
import { sxNomLong, sxShort, sxTours, type TourEx } from '@/data/superset-tours';
import { isLb, wTxt } from '@/data/unites';
import { Chevron } from '@/screens/seance/chevron';
import { exActions, restTxt } from '@/screens/seance/ex-actions';
import { Coche } from '@/screens/seance/icones';
import type { EffortCell } from '@/screens/seance/effort';
import { ChargeLigne, type CdVers } from '@/screens/seance/charge';
import { type ChronoOn, ExInfo, RecBubble, RemoveAction, RowCells } from '@/screens/seance/exercise-block';
import { kindLook, type Look, relief } from '@/screens/seance/look';
import { font, radius, space, type Tokens } from '@/theme';

// Superset TOUR PAR TOUR (lot 1 du 28/12, maquettes 5 à 9 et 11) : une seule carte pour le groupe, à la place des cartes reliées.
// Un tour = une ligne par exercice (vignette, nom, « précédent » sous le nom, cases, ✓). Le repos part une seule fois, à la fin du
// tour (règles : src/data/superset-tours.ts, les mêmes que l'app web). Les tours finis se plient sur une ligne (« ✓ Tour 1  82,5 × 6
// 60 × 12 ⌄ », « 3 séries » à trois exercices et plus) ; on touche pour déplier et changer un chiffre. Tous les tours à venir sont
// affichés. « + Ajouter un tour » ajoute une série à chaque exercice. Un exercice qui a une série de plus : le dernier tour n'a
// qu'une ligne. Les séries d'échauffement ne sont pas dans les tours : elles sont au-dessus, avec leur repos d'aujourd'hui.
// Ce qu'on faisait sur une ligne normale reste là : toucher la vignette ou le nom d'une ligne = la feuille « Type de série » (type,
// record, retirer la série) ; glisser la ligne à gauche = retirer ; ▶ pour un exercice en durée. Le menu ⋯ du groupe liste les
// exercices : chacun ouvre son menu (fiche, remplacer, retirer du superset, note, barre, fini, ne plus proposer, retirer).
// Les données ne changent pas (ex[i].ss = la lettre du groupe) : les vieux supersets se lisent tels quels.
export type Member = { i: number; ex: LiveEx; rows: Row[]; recs: (RecKind | null)[]; chrono: ChronoOn | null; effort?: (row: number) => EffortCell };
type At = { i: number; row: number };
type Props = {
  L: Look; t: Tokens; members: Member[]; cur: At | null; focus: (At & { field: Field }) | null; pad: PadState | null; bubble: At | null;
  onCell: (i: number, row: number, f: Field) => void; onCheck: (i: number, row: number) => void; onRemove: (i: number, row: number) => void;
  onCharge?: (i: number, k: Parameters<CdVers>[0]) => void; // conseil de charge (lot 7)
  onNum: (i: number, row: number) => void; onRec: (at: At | null) => void; onAddTour: () => void;
  onChrono: (i: number, row: number) => void; onChronoStop: () => void; onDone: (i: number) => void; onRemoved?: (text: string) => void;
  onPd?: (k: 'menu' | 'rest' | 'book', i: number) => void; // pendant la séance (lot 4) : le même menu « C'est pris ? » que les autres exercices
};
// les lignes de travail d'un exercice, dans l'ordre : la n° t est celle du tour t
export const workRows = (rows: Row[]) => rows.map((r, k) => (r.kind !== 'w' ? k : -1)).filter(k => k >= 0);
export const supersetTitle = (n: number) => (n === 2 ? tr('Superset, repos après les deux') : n === 3 ? tr('Superset, repos après les trois') : tr(`Superset, repos après les ${n}`));

export function SupersetCard({ L, t, members, cur, focus, pad, bubble, onCell, onCheck, onRemove, onNum, onRec, onAddTour, onChrono, onChronoStop, onDone, onRemoved, onPd, onCharge }: Props) {
  const [open, setOpen] = useState<number[]>([]); // tours finis dépliés
  const swipes = useRef<Record<string, SwipeableMethods | null>>({});
  const byI = new Map(members.map(m => [m.i, m])), exs: TourEx[] = [], noms: { name?: string | null; ss?: string | null }[] = []; members.forEach(m => { exs[m.i] = m.ex; noms[m.i] = m.ex; });
  const work = new Map(members.map(m => [m.i, workRows(m.rows)]));
  const tours = sxTours(exs, members[0].i, k => work.get(k)?.length ?? 0);
  const title = supersetTitle(members.length), last = members[members.length - 1];
  const fmtOf = (m: Member) => (s: { w?: number; r?: number; sec?: number; km?: number }) => recSet(s as never, m.ex.mt ?? 'wr');

  // menu ⋯ du groupe : les exercices (chacun ouvre son menu), le repos du superset, réorganiser
  const exMenu = (m: Member) => { const A = exActions(m.ex, m.i, onRemoved), worked = m.ex.sets.some(z => !z.wu), tag = goalTag(m.ex.hint, m.ex.sets);
    const items: [string, () => void][] = [[tr('Voir la fiche'), A.openSheet], ['Remplacer…', A.replace], ['Retirer du superset', A.unlink], [A.note ? 'Modifier la note' : 'Ajouter une note', A.addNote]];
    if (A.barLabel) items.push([A.barLabel, A.askBar]);
    if (m.ex.done) items.push([tr('Rouvrir l’exercice'), () => act('reopen', { i: m.i })]); else if (worked) items.push(['Exercice fini', () => onDone(m.i)]);
    items.push(['Ne plus me le proposer', A.hide], ['Retirer de la séance', A.removeEx]);
    const mt = m.ex.mt ?? 'wr';
    ActionSheetIOS.showActionSheetWithOptions({ title: m.ex.name, message: mt !== 'time' && mt !== 'dist' ? `${m.ex.rr[0]} à ${m.ex.rr[1]} reps visées${tag ? ` · ${tag}` : ''}` : undefined,
      options: [...items.map(x => x[0]), 'Annuler'], destructiveButtonIndex: items.length - 1, cancelButtonIndex: items.length }, k => { if (k < items.length) items[k][1](); }); };
  const menu = () => { Haptics.selectionAsync(); const A = exActions(last.ex, last.i);
    const items: [string, () => void][] = [...members.map((m): [string, () => void] => [m.ex.name, () => setTimeout(() => { if (onPd && !m.ex.done) onPd('menu', m.i); else exMenu(m); }, 350)]),
      [`${tr('Repos du superset')} : ${restTxt(last.ex.rest)}`, () => setTimeout(() => onPd ? onPd('rest', last.i) : A.setRest(tr('Repos du superset'), tr('Après chaque tour, à chaque séance')), 350)], ['Réorganiser', A.reorder]];
    ActionSheetIOS.showActionSheetWithOptions({ title, options: [...items.map(x => x[0]), 'Annuler'], cancelButtonIndex: items.length }, k => { if (k < items.length) items[k][1](); }); };

  // une ligne : un exercice dans un tour (ou une série d'échauffement, au-dessus des tours)
  const line = (m: Member, k: number) => {
    const row = m.rows[k], mt = m.ex.mt ?? 'wr', on = cur?.i === m.i && cur.row === k && !row.logged, key = `${m.i}-${row.logged ? 'l' : 'p'}${row.idx}`;
    const rec = row.logged ? m.recs[row.idx] : null, fmt = fmtOf(m), ch = m.chrono && m.chrono.row === k ? m.chrono : null;
    const todo = m.rows.findIndex(r => !r.logged), go = k === (m.chrono && m.chrono.row >= 0 ? m.chrono.row : todo);
    const sub = row.prev ? fmt(row.prev) : mt === 'time' || mt === 'dist' ? '—' : `${m.ex.rr[0]}-${m.ex.rr[1]} reps`;
    const long = !!m.effort || sxNomLong(tr(sxShort(noms, m.i)));
    const say = `${m.ex.name}. ${kindSay(row).replace("'", '’')}. La dernière fois : ${row.prev ? fmt(row.prev) : 'rien'}.`;
    return (
      <View key={key}>
        <ReanimatedSwipeable ref={r => { swipes.current[key] = r; }} friction={2} rightThreshold={40} overshootRight={false}
          renderRightActions={progress => <RemoveAction L={L} progress={progress} label={`Retirer la série ${row.label} de ${m.ex.name}`} onPress={() => { swipes.current[key]?.close(); setTimeout(() => onRemove(m.i, k), 250); }} />}>
          <View><View style={[s.line, long && s.lineLong, on && relief.enCours(L)]} accessibilityLabel={say} accessibilityState={{ selected: on }}>
            <Pressable onPress={() => onNum(m.i, k)} style={[s.who, long && s.whoLong]} accessibilityRole="button"
              accessibilityLabel={`${say}${rec ? ` Record : ${REC_WHY[rec]}.` : ''} Type de série${rec ? ' et record' : ''}, retirer la série`}>
              <ExThumb size={40} uri={m.ex.img} exId={m.ex.id} t={t} />
              <View style={s.whoTxt}>
                <Text style={[s.name, { color: L.texte }]}>{sxShort(noms, m.i)}</Text>
                <Text style={[s.prev, { color: L.doux }]} numberOfLines={1}>
                  {rec ? '🏆 ' : ''}{row.kind !== 'n' && <Text style={{ color: kindLook(row.kind, L), fontWeight: '800' }}>{row.label} · </Text>}{sub}
                </Text>
              </View>
            </Pressable>
            <RowCells L={L} row={row} mt={mt} on={on} tight effort={m.effort?.(k)} focus={focus && focus.i === m.i && focus.row === k ? focus.field : null} pad={pad} ch={ch} go={go}
              onCell={f => onCell(m.i, k, f)} onCheck={() => onCheck(m.i, k)} onChrono={() => onChrono(m.i, k)} onChronoStop={onChronoStop} />
          </View></View>
        </ReanimatedSwipeable>
        {bubble && bubble.i === m.i && bubble.row === k && rec && <RecBubble L={L} ex={m.ex} i={m.i} row={row} kind={rec} onClose={() => onRec(null)} />}
      </View>
    );
  };
  const warm = members.flatMap(m => m.rows.map((r, k) => ({ m, k, r })).filter(x => x.r.kind === 'w'));

  return (
    <View style={[s.card, relief.bulle(L)]}>
      <View style={s.head}>
        <Text style={[s.title, { color: L.accent }]} accessibilityRole="header">{title}</Text>
        <Pressable onPress={menu} hitSlop={10} style={s.more} accessibilityRole="button" accessibilityLabel={`${title}. Options des exercices`}>
          <SymbolView name="ellipsis" size={18} tintColor={L.texte} fallback={<Text style={{ color: L.texte, fontSize: 18 }}>⋯</Text>} />
        </Pressable>
      </View>
      {members.map(m => <ExInfo key={m.i} ex={m.ex} L={L} name={m.ex.name} onReplace={exActions(m.ex, m.i).replace} onNote={onPd && (() => onPd('book', m.i))} />)}
      {members.map(m => <ChargeLigne key={m.i} ex={m.ex} L={L} name={sxShort(noms, m.i)} go={onCharge && (k => onCharge(m.i, k))} />)}
      <View style={s.body}>
        <View style={[s.rail, { backgroundColor: L.accent }]} />
        <View style={s.tours}>
          {warm.length > 0 && (
            <View style={[s.tour, relief.panneau(L)]}>
              <Text style={[s.tourT, { color: L.doux }]}>Échauffement</Text>
              {warm.map(x => line(x.m, x.k))}
            </View>
          )}
          {tours.map(T => {
            // un exercice « Fini » ne montre plus ses lignes pas faites
            const lines = T.lines.map(l => ({ m: byI.get(l.i)!, k: work.get(l.i)![T.t] })).filter(x => x.m && x.k != null && (x.m.rows[x.k].logged || !x.m.ex.done));
            if (!lines.length) return null;
            const n = T.t + 1, done = lines.every(x => x.m.rows[x.k].logged), isOpen = open.includes(T.t);
            const toggle = () => { Haptics.selectionAsync(); setOpen(o => (o.includes(T.t) ? o.filter(v => v !== T.t) : [...o, T.t])); };
            const ici = !!focus && lines.some(x => x.m.i === focus.i && x.k === focus.row); // série notée depuis le pavé : le tour reste ouvert tant qu'on y est
            if (done && !isOpen && !ici) {
              const sum = members.length >= 3 ? tr(`${lines.length} série${lines.length > 1 ? 's' : ''}`) : lines.map(x => fmtOf(x.m)(x.m.ex.sets[x.m.rows[x.k].idx])).join('   ');
              return (
                <Pressable key={T.t} onPress={toggle} style={[s.fold, { backgroundColor: L.faitFond }]} accessibilityRole="button" accessibilityState={{ expanded: false }}
                  accessibilityLabel={`${tr(`Tour ${n}`)}, fini : ${sum}. Toucher pour déplier et changer un chiffre`}>
                  <View style={[s.okDot, relief.fait(L)]}><Coche color={L.surFait} size={12} /></View>
                  <Text style={[s.foldT, { color: L.texte }]}>{tr(`Tour ${n}`)}</Text>
                  <Text style={[s.foldS, { color: L.faitTexte }]} numberOfLines={1}>{sum}</Text>
                  <Chevron color={L.doux} />
                </Pressable>
              );
            }
            return (
              <View key={T.t} style={[s.tour, relief.panneau(L)]}>
                {done
                  ? <Pressable onPress={toggle} style={s.tourHead} hitSlop={6} accessibilityRole="button" accessibilityState={{ expanded: true }} accessibilityLabel={`${tr(`Tour ${n}`)}. Replier`}>
                      <Text style={[s.tourT, { color: L.doux, flex: 1 }]}>{tr(`Tour ${n}`)}</Text><View style={s.chevUp}><Chevron color={L.doux} up /></View>
                    </Pressable>
                  : <Text style={[s.tourT, { color: L.doux }]}>{tr(`Tour ${n}`)}</Text>}
                {lines.map(x => line(x.m, x.k))}
              </View>
            );
          })}
          {members.map(m => { const fmt = fmtOf(m), mt = m.ex.mt ?? 'wr', prev = m.ex.prev?.sets ?? null;
            const L3 = [startLine(m.ex.start, mt, m.ex.sets, prev, isLb() ? wTxt : undefined), variantLine(m.ex.sib, m.ex.eq, prev, fmt), moreLastTime(m.rows, prev, fmt)].filter(Boolean);
            return L3.map((x, k) => <Text key={`${m.i}-${k}`} style={[s.grey, { color: L.doux }]}>{m.ex.name} · {x}</Text>); })}
          <Pressable onPress={onAddTour} style={s.add} accessibilityRole="button" accessibilityLabel={tr('+ Ajouter un tour')}>
            <Text style={[s.addTxt, { color: L.accent }]}>{tr('+ Ajouter un tour')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 24, paddingVertical: space[3] },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: space[4], paddingRight: space[2], minHeight: 36 },
  title: { flex: 1, fontSize: font.sm, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase' },
  more: { width: 44, height: 36, alignItems: 'center', justifyContent: 'center' },
  body: { flexDirection: 'row', paddingLeft: space[2], paddingRight: space[2], marginTop: space[1] },
  rail: { width: 4, borderRadius: 2, marginRight: space[2], marginVertical: space[1] },
  tours: { flex: 1, gap: space[2] },
  fold: { flexDirection: 'row', alignItems: 'center', gap: space[2], borderRadius: 16, paddingHorizontal: space[3], minHeight: 48 },
  okDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  foldT: { fontSize: font.md, fontWeight: '800' },
  foldS: { flex: 1, textAlign: 'right', fontSize: font.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  chevUp: { paddingRight: space[3], paddingBottom: space[1] },
  tour: { borderRadius: 18, overflow: 'hidden', paddingVertical: space[2] },
  tourHead: { flexDirection: 'row', alignItems: 'center' },
  tourT: { fontSize: font.sm, fontWeight: '700', paddingHorizontal: space[3], paddingBottom: space[1] },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 56, marginHorizontal: 4, paddingHorizontal: 4, paddingVertical: 4, borderRadius: radius.md, borderWidth: 1.5, borderColor: 'transparent' },
  who: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 44 },
  whoTxt: { flex: 1, minWidth: 0 },
  name: { fontSize: font.md - 1, fontWeight: '800', lineHeight: 18 },
  // nom long : sa propre ligne, jamais coupé (31/12) ; les cases passent dessous, à droite
  lineLong: { flexWrap: 'wrap', justifyContent: 'flex-end' }, whoLong: { flexGrow: 0, flexShrink: 0, flexBasis: '100%' },
  prev: { fontSize: font.xs, fontWeight: '500' },
  grey: { fontSize: font.sm, lineHeight: 18, paddingHorizontal: space[1] },
  add: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  addTxt: { fontSize: font.md, fontWeight: '800' },
});
