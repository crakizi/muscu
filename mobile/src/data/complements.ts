// Compléments (Nutrition, nuit du 19/12, décision de Vuthy : Q56 A · Q57 B modifié · rappel créatine) : écrans natifs.
// Fonction « Pro (essai) » : rien n'est visible sans l'interrupteur caché en bas du Profil (page web) ni sans « Suivre mes compléments ».
// Le moteur web décide de tout (dev/src/complements.js : liste, cases du jour, whey comptée comme une vraie entrée, carte créatine)
// et envoie ses textes par le pont (« day ».su, suState, vm.creat) : mêmes mots et mêmes chiffres que le web (dev/testcomplements.py).
// Ici : seulement les types et le petit texte d'affichage (testés dans complements.test.ts). Aucun conseil de dose.

export type SuItem = { id: string; kind: string; name: string; done: boolean; sub: string; mult?: number; kcal?: number; p?: number };
// une journée : null si la fonction est éteinte, jour à venir, liste vide ou app web publiée plus ancienne
export type SuDay = { k: string; items: SuItem[]; n: number; nDone: number; all: boolean; names: string; title: string; allBtn: string; doneTitle: string };
export type SuCfgItem = { id: string; kind: string; name: string; dose: number | null; remind: boolean | null; sub: string };
export type SuState = { pro: boolean; on: boolean; list: SuCfgItem[]; ex: { kind: string; name: string }[]; note: string };
export type SuPatch = { on: boolean } | { add: string; name?: string } | { del: string } | { id: string; dose?: number | string; remind?: boolean };
export type SuCreat = { id: string; title: string; ok: string; later: string };

// doses de whey proposées dans le journal (comme le web) : ½, 1 dose, ×2
export const SU_MULTS: [number, string][] = [[0.5, '½'], [1, '1 dose'], [2, '×2']];

// sous-titre de la ligne du journal : « 1 sur 3 · Créatine, whey, vitamine D » (le compte seulement si une partie est cochée)
export function suHeadSub(d: SuDay) { return `${d.nDone && !d.all ? `${d.nDone} sur ${d.n} · ` : ''}${d.names}`; }
// la ligne est petite (« 💊 Compléments ✓ ») quand tout est pris et que le détail est fermé
export const suSmall = (d: SuDay, open: boolean) => d.all && !open;
// dose de whey allumée (seulement si la whey est cochée)
export const suMultOn = (x: SuItem, m: number) => x.done && x.mult === m;
// dose tapée dans les réglages : « 30 », « 27,5 » → nombre, sinon null (vide, zéro, plus de 500 g)
export function suDoseIn(s: string) { const v = parseFloat(String(s).replace(',', '.')); return v > 0 && v <= 500 ? Math.round(v * 10) / 10 : null; }
export const suFmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
