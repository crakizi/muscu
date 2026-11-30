// « Modifier la séance en cours » (livraison 4 du bloc Exercices, maquette B choisie par Vuthy le 29/11) :
// règles communes à l'app iPhone et au web (jumeau : dev/src/seanceedit.js ; mêmes cas : seance-edit.cases.json).
// Un exercice retiré qui a des séries reste dans la séance mais caché (hidden) : ses séries sont enregistrées à « Terminer ».
export type EditEx = { hidden?: boolean; done?: boolean; sets?: readonly unknown[] };

// places réelles (dans la séance) des exercices qu'on voit
export function visibleIdx(ex: readonly EditEx[]): number[] {
  return ex.map((_, i) => i).filter(i => !ex[i].hidden);
}

// nouvel ordre complet après avoir glissé la ligne visible « from » à la place visible « to »
// (« to » compté avant le retrait, comme onMove de SwiftUI : 0…nombre de lignes) ; les cachés passent à la fin.
// Rien à faire (place hors limites, lâchée à sa place) → l'ordre actuel.
export function orderAfterMove(ex: readonly EditEx[], from: number, to: number): number[] {
  const same = ex.map((_, i) => i), vis = visibleIdx(ex);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= vis.length || to < 0 || to > vis.length || to === from || to === from + 1) return same;
  const v = vis.slice(); const [m] = v.splice(from, 1); v.splice(to > from ? to - 1 : to, 0, m);
  return [...v, ...same.filter(i => ex[i].hidden)];
}

// « − » : pas pour un exercice terminé ; avec des séries il est caché (séries gardées), sans série il quitte la séance
export function removeInfo(e: EditEx): { can: boolean; kind: 'hide' | 'drop'; n: number } {
  const n = (e.sets || []).length;
  return { can: !e.done, kind: n > 0 ? 'hide' : 'drop', n };
}

// confirmation (maquette : « Retirer Curl Bayesian ? Tes 2 séries faites restent notées. »)
export function removeText(name: string, n: number): { title: string; msg: string } {
  return { title: `Retirer ${name} ?`, msg: n > 1 ? `Tes ${n} séries faites restent notées.` : n === 1 ? 'Ta série faite reste notée.' : '' };
}
