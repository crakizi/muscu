import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Kettle } from '@/components/kettle';
import { goWeb, topInfo, useWebVersion } from '@/data/bridge';
import { useT } from '@/data/i18n';
import { space, type Tokens } from '@/theme';

// Haut d'un onglet (rangement lot A, 31/12/2026), comme la page web (rangement.js, tabHeadHTML) :
// à gauche les grands mots de l'onglet (« Journal · Cuisine », « Séance · Progrès ») : celui ouvert en grand avec un trait dessous,
// l'autre pâle ; à droite, toujours dans cet ordre et au même endroit : cloche (seulement s'il y a quelque chose à voir),
// roue (Réglages), photo (le profil ; le personnage tant qu'il n'y a pas de photo). Zones de toucher de 44 points.
export type HeadWord = { label: string; on: boolean; onPress?: () => void };

export function TabHead({ words, t, sub }: { words: HeadWord[]; t: Tokens; sub?: string }) {
  const ins = useSafeAreaInsets();
  const tt = useT();
  return (
    <View style={[s.wrap, { paddingTop: ins.top + space[2] }]}>
      <Text style={s.sr} accessibilityRole="header">{tt((words.find(w => w.on) || words[0]).label)}</Text>
      <View style={s.words} accessibilityRole="tablist">
        {words.map(w => (
          <Pressable key={w.label} onPress={w.on ? undefined : w.onPress} hitSlop={6} accessibilityRole="tab" accessibilityState={{ selected: w.on }} style={s.word}>
            <Text style={[s.wTxt, { color: w.on ? t.text : t.muted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{tt(w.label)}</Text>
            {w.on && <View style={[s.bar, { backgroundColor: t.accent }]} />}
          </Pressable>
        ))}
      </View>
      <TopIcons t={t} />
      {!!sub && <Text style={[s.sub, { color: t.muted }]}>{tt(sub)}</Text>}
    </View>
  );
}

export function TopIcons({ t }: { t: Tokens }) {
  const tt = useT();
  const ver = useWebVersion();
  const [bell, setBell] = useState(0), [nNew, setNew] = useState(0);
  useEffect(() => { let on = true; topInfo().then(x => { if (on) { setBell(x.bell); setNew(x.n ?? x.bell); } }, () => {}); return () => { on = false; }; }, [ver]);
  const c = t.text;
  return (
    <View style={s.icons}>
      {bell > 0 && (
        <Pressable onPress={() => goWeb('bell')} style={s.ib} accessibilityRole="button" accessibilityLabel={nNew ? `${tt('À voir')} : ${nNew}` : tt('À voir')}>
          <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" stroke={c} strokeWidth={2} fill="none" strokeLinejoin="round" /><Path d="M10 20.5a2.2 2.2 0 0 0 4 0" stroke={c} strokeWidth={2} fill="none" strokeLinecap="round" /></Svg>
          {nNew > 0 && <View style={[s.badge, { backgroundColor: t.fn.err }]}><Text style={s.badgeTxt}>{nNew > 9 ? '9+' : nNew}</Text></View>}
        </Pressable>
      )}
      <Pressable onPress={() => goWeb('reglages')} style={s.ib} accessibilityRole="button" accessibilityLabel={tt('Réglages')}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx={12} cy={12} r={3} />
          <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.9 2.9l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.9l.1-.1A1.7 1.7 0 0 0 3.1 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1A2 2 0 1 1 7 4.2l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1A2 2 0 1 1 19.8 7l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </Svg>
      </Pressable>
      <Pressable onPress={() => goWeb('profil')} style={s.ib} accessibilityRole="button" accessibilityLabel={tt('Mon profil')}>
        <View style={[s.me, { borderColor: t.line, backgroundColor: t.card }]}><Kettle k="content" height={30} /></View>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingHorizontal: space[4], paddingBottom: space[2] },
  words: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: space[4], minWidth: 0 },
  word: { flexShrink: 1, paddingBottom: 6 },
  wTxt: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  bar: { position: 'absolute', left: 0, bottom: 0, width: 34, height: 4, borderRadius: 2 },
  sr: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', color: 'transparent' }, // titre lu par VoiceOver (opacity 0 le cacherait aussi à VoiceOver)
  sub: { width: '100%', fontSize: 13, marginTop: 2 },
  icons: { flexDirection: 'row', alignItems: 'center', marginRight: -6 },
  ib: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 6, right: 4, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center' },
  badgeTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  me: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
});
