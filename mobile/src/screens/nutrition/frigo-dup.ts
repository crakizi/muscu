import { Alert } from 'react-native';

import { call } from '@/data/bridge';

// « Déjà noté depuis le frigo ? » (25/12) : l'aliment ajouté a déjà été marqué « Mangé » dans le frigo aujourd'hui.
// Mêmes mots et même règle que l'app web (dev/src/frigovue.js, fgDupSheet) ; une question par aliment, puis on continue.
export function askDup(dup: string[] | undefined, done: () => void, i = 0) {
  if (!dup || i >= dup.length) { done(); return; }
  const rep = (same: boolean) => { call('fgDup', i, same).catch(() => {}).finally(() => askDup(dup, done, i + 1)); };
  Alert.alert('Déjà noté depuis le frigo ?', dup[i], [
    { text: 'C’est le même, ne pas recompter', onPress: () => rep(true) },
    { text: 'Non, c’est un autre repas', onPress: () => rep(false) },
  ], { cancelable: false });
}
