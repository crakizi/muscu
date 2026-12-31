import { type ReactNode, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Kettle } from '@/components/kettle';
import { call, type PdDone, type SlCard, type SlInfo } from '@/data/bridge';
import { Haptics } from '@/data/feel';
import { tr } from '@/data/i18n';
import { Croix } from '@/screens/seance/echauffement';
import { type Look, relief } from '@/screens/seance/look';
import { Fenetre, Grand, Lien, pdS, Titre } from '@/screens/seance/pendant';

// LA SEMAINE LÉGÈRE (lot 5, 31/12/2026) : la carte de l'onglet Séance, « Une semaine légère » (le i), « Encore 5 jours », le bandeau dans la séance.
// Mêmes mots et mêmes règles que l'app web : le moteur est là-bas (SLX, dev/src/legere.js), ici on dessine seulement.
export const sl = <T,>(name: string, ...a: unknown[]) => call<T | null>('sl', name, ...a).catch(() => null);

// say : ce qui vient d'être fait, avec « Annuler »
export function SemaineLegere({ L, card, onSaid }: { L: Look; card: SlCard; onSaid: (r: PdDone) => void }) {
  const petit = useWindowDimensions().width < 361; const [info, setInfo] = useState<SlInfo | null>(null), [open, setOpen] = useState(false);
  const go = (k: 'start' | 'stop' | 'more' | 'snooze') => { setInfo(null); setOpen(false); if (k === 'start') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); else Haptics.selectionAsync(); sl<PdDone>(k).then(onSaid); };
  const N = card.now;
  const vert = [s.carte, relief.bulle(L), { backgroundImage: undefined, backgroundColor: L.faitFond }];
  return (<>
    {N ? (
      <Pressable onPress={() => { Haptics.selectionAsync(); setOpen(true); }} style={[vert, s.ligne]} accessibilityRole="button" accessibilityLabel={`${tr('Semaine légère')}, ${tr(N.t)}`}>
        <Kettle k="content" height={84} /><View style={{ flex: 1 }}><Text style={[s.h, { color: L.texte }]}>{tr('Semaine légère')}</Text><Text style={[s.p, { color: L.texte }]}>{tr(N.t)} ›</Text><Traits L={L} n={N.days} day={N.day} /></View>
      </Pressable>
    ) : card.ask ? (
      <View style={vert}>
        <View style={s.ligne}><Kettle k="content" height={petit ? 66 : 92} />
          <View style={s.titre}><Text style={[s.h, { color: L.texte, flexShrink: 1 }, petit && { fontSize: 16 }]} accessibilityRole="header">{tr('On se repose un peu ?')}</Text>
            <Pressable onPress={() => { Haptics.selectionAsync(); sl<SlInfo>('info').then(setInfo); }} style={s.i} accessibilityRole="button" accessibilityLabel={tr('Pourquoi une semaine légère')}><View style={[s.iR, { borderColor: L.texte }]}><Text style={[s.iT, { color: L.texte }]}>i</Text></View></Pressable></View>
          <View style={{ alignSelf: 'flex-start' }}><Croix L={L} label="Pas maintenant" onPress={() => go('snooze')} /></View>
        </View>
        <View style={s.trois}>{card.ask.map(([i, a]) => <View key={a} style={[s.mot, { backgroundColor: L.panneauPlein }]}><Text style={[s.ico, { color: L.texte }]}>{i}</Text><Text style={[s.motA, { color: L.texte }]}>{tr(a)}</Text></View>)}</View>
        <Grand L={L} t="Semaine légère" onPress={() => go('start')} />
      </View>
    ) : null}
    <Modal visible={!!info || (open && !!N)} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={() => { setInfo(null); setOpen(false); }}>
      {info && <Fenetre L={L} forme="bas" onClose={() => setInfo(null)}>
        <Titre L={L} t="Une semaine légère" />
        <Raison L={L} i="🏋️" a={info.kg ? '40 % de kilos en moins' : 'Mêmes kilos'} b={info.kg ? 'Tu ne forces pas' : 'Tu gardes tes charges'} />
        {info.kg ? <Raison L={L} i="=" a="Mêmes séries" b="Ta séance dure pareil" /> : <Raison L={L} i="½" a="Moitié moins de séries" b={info.sets ? `${info.sets.a} série${info.sets.a > 1 ? 's' : ''} deviennent ${info.sets.b}` : 'Au moins une par exercice'} />}
        {!!info.min && <Raison L={L} i="⏱" a="Plus court" b={`Ta séance de ${info.min.a} passe à environ ${info.min.b}`} />}
        {info.why.length > 0 && <Text style={[s.p, { color: L.texte }]}><Text style={{ fontWeight: '800' }}>{tr('Pourquoi maintenant :')}</Text> {info.why.map(x => tr(x)).join(', ')}.</Text>}
        <Text style={[s.p, { color: L.texte }]}>{tr('Pendant 7 jours. Après, tout revient comme avant.')}</Text>
        {!info.on && <Grand L={L} t="C'est parti" onPress={() => go('start')} />}
      </Fenetre>}
      {!info && open && N && <Fenetre L={L} forme="bas" onClose={() => setOpen(false)}>
        <Titre L={L} t="Semaine légère" /><Text style={[s.p, { color: L.texte }]}>{tr(`${N.left}.`)} {tr(N.back)}</Text><Traits L={L} n={N.days} day={N.day} />
        <Grand L={L} t="Continuer" onPress={() => setOpen(false)} /><Grand L={L} t="Finir plus tôt" second onPress={() => go('stop')} /><Lien L={L} t="Ajouter 3 jours" onPress={() => go('more')} />
      </Fenetre>}
    </Modal>
  </>);
}
const Traits = ({ L, n, day }: { L: Look; n: number; day: number }) => <View style={s.traits} accessible={false}>{Array.from({ length: n }, (_, k) => <View key={k} style={[s.trait, { backgroundColor: L.fait, opacity: k < day ? 1 : 0.26 }]} />)}</View>;
const Raison = ({ L, i, a, b }: { L: Look; i: string; a: string; b: string }): ReactNode => (
  <View style={[pdS.r, relief.bulle(L)]}><Text style={[s.ico, s.icoL, { color: L.texte }]}>{i}</Text><View style={pdS.rT}><Text style={[pdS.rN, { color: L.texte }]}>{tr(a)}</Text><Text style={[s.motB, { color: L.texte }]}>{tr(b)}</Text></View></View>
);
// dans la séance : un bandeau, une croix
export function LegereBandeau({ L, t }: { L: Look; t: string }) {
  return (
    <View style={[s.bandeau, relief.bulle(L), { backgroundImage: undefined, backgroundColor: L.faitFond }]}>
      <View style={{ flex: 1, paddingVertical: 8 }}><Text style={[pdS.rN, { color: L.faitTexte, fontSize: 17 }]}>{tr(t)}</Text><Text style={[s.motB, { color: L.texte, fontSize: 15 }]}>{tr('Garde 3 reps en réserve')}</Text></View>
      <Croix L={L} label="Cacher ce message" onPress={() => { Haptics.selectionAsync(); sl('band'); }} />
    </View>
  );
}

const s = StyleSheet.create({
  carte: { borderRadius: 24, padding: 12, gap: 10 }, ligne: { flexDirection: 'row', alignItems: 'center', gap: 10 }, titre: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  h: { fontSize: 18, fontWeight: '800' }, p: { fontSize: 16, opacity: 0.85 },
  i: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, iR: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.6, alignItems: 'center', justifyContent: 'center' }, iT: { fontSize: 13, fontWeight: '800', lineHeight: 16 },
  trois: { flexDirection: 'row', gap: 8 }, mot: { flex: 1, alignItems: 'center', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 4, gap: 1 }, ico: { fontSize: 20, lineHeight: 26, fontWeight: '800' }, icoL: { width: 40, textAlign: 'center' },
  motA: { fontSize: 15, fontWeight: '800', textAlign: 'center' }, motB: { fontSize: 14, opacity: 0.78 }, traits: { flexDirection: 'row', gap: 5, marginTop: 8 }, trait: { flex: 1, height: 7, borderRadius: 7 },
  bandeau: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderRadius: 20, paddingLeft: 16, paddingRight: 4 },
});
