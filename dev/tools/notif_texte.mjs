// Texte exact des notifications de l'app iPhone, avec son vrai code (planNotifs, notifTxt, i18n-core) et son vrai dictionnaire (i18n-dicts.json).
// Lancé par i18n_test.py --restes. Entrée : [{ lang, d, now }] en JSON, d = ce que la page web envoie (notifData) ; sortie : [[{ id, title, body }]].
import { readFileSync } from "node:fs";
const M = new URL("../../mobile/src/data/", import.meta.url);
const dicts = JSON.parse(readFileSync(new URL("i18n-dicts.json", M), "utf8")); globalThis.I18N_DICTS = dicts;
const core = await import(new URL("i18n-core.ts", M)), { planNotifs, notifTxt } = await import(new URL("sons.ts", M));
const out = JSON.parse(readFileSync(0, "utf8")).map(({ lang, d, now }) => { // comme tr() de i18n.ts
  const chain = core.i18nChain(lang, dicts), tr = s => (!chain.length || !s ? s : core.i18nTr0(s.trim(), chain, lang, 0) ?? s);
  return planNotifs(d, now).map(n => ({ id: n.id, title: notifTxt(tr, n.title), body: notifTxt(tr, n.body) })); });
process.stdout.write(JSON.stringify(out));
