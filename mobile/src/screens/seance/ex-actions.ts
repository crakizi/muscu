// Les actions du menu ⋯ d'un exercice de la séance (fiche, remplacer, repos, note, poids de la barre, retirer…), écrites une seule
// fois : la carte d'un exercice (exercise-block.tsx) et la carte d'un superset (superset-card.tsx) s'en servent toutes les deux.
import { router } from 'expo-router';
import { ActionSheetIOS, Alert } from 'react-native';

import { act, call, type LiveEx } from '@/data/bridge';
import { Haptics } from '@/data/feel';
import { navOnce } from '@/data/once';
import { isLb, wIn, wNum, wTxt } from '@/data/unites';
import { BAR_LABEL } from '@/screens/seance/plate-bar';

export const restTxt = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`);
export const REST_OPTS = [60, 90, 105, 120, 150, 180, 240];

export function exActions(ex: LiveEx, i: number, onRemoved?: (text: string) => void) {
  const go = (pathname: string, params?: Record<string, string>) => { if (navOnce()) router.push(params ? { pathname: pathname as never, params } : (pathname as never)); };
  const note = ex.note || ex.lastNote || '';
  return {
    go, note,
    openSheet: () => go('/exercice', { i: String(i) }),
    replace: () => go('/remplacer', { i: String(i) }),
    reorder: () => go('/modifier-seance'),
    hide: () => go('/masquer', { i: String(i), name: ex.name, id: ex.id, ...(ex.img ? { img: ex.img } : {}) }),
    // title : « Repos du superset » quand le repos vaut pour tout le groupe
    setRest: (title?: string, message?: string) => ActionSheetIOS.showActionSheetWithOptions({ title: title ?? `Repos après ${ex.name}`, message: message ?? 'Pour cet exercice, à chaque séance', options: [...REST_OPTS.map(restTxt), 'Annuler'], cancelButtonIndex: REST_OPTS.length },
      k => { if (k < REST_OPTS.length) call('setRest', i, REST_OPTS[k]).catch(() => {}); }),
    addNote: () => Alert.prompt('Note de l’exercice', 'Elle revient à la prochaine séance (ex. siège cran 4, prise neutre)', [{ text: 'Annuler', style: 'cancel' },
      { text: 'Enregistrer', onPress: (v?: string) => act('note', { i, note: String(v ?? '').trim() }) }], 'plain-text', note),
    removeEx: () => Alert.alert(`Retirer ${ex.name} ?`, ex.sets.length ? 'Ses séries déjà notées sont gardées dans la séance.' : undefined, [{ text: 'Annuler', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: () => { call<{ kind: string } | null>('removeEx', i).then(r => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); if (r) onRemoved?.(r.kind === 'hide' ? `${ex.name} retiré · séries gardées` : `${ex.name} retiré`); }).catch(() => {}); } }]),
    unlink: () => { call('ssUnlink', i).catch(() => {}); },
    // poids de la barre (type de barre de cet exercice) : sert aux disques et à l'échauffement proposé ; même réglage que le Profil web
    barLabel: ex.bar && (ex.mt ?? 'wr') === 'wr' ? `Poids de la ${BAR_LABEL[ex.bar.kind]}${ex.bar.kg ? ` : ${isLb() ? wTxt(ex.bar.kg) : `${String(ex.bar.kg).replace('.', ',')} kg`}` : ''}` : null,
    askBar: () => { const b = ex.bar; if (!b) return;
      Alert.prompt(`Poids de la ${BAR_LABEL[b.kind]}`, `En ${isLb() ? 'livres' : 'kilos'}, barre seule. 0 si tu ne sais pas : on compte alors juste les disques.`, [{ text: 'Annuler', style: 'cancel' },
        { text: 'Enregistrer', onPress: (v?: string) => { const x = parseFloat(String(v ?? '').replace(',', '.')), kg = wIn(x) ?? x; if (kg >= 0 && kg <= 60) act('bar', { kind: b.kind, kg }); } }], 'plain-text', b.kg != null ? (isLb() ? wNum(b.kg) : String(b.kg).replace('.', ',')) : '', 'decimal-pad'); },
  };
}
