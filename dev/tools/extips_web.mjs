// Copie pour l'app web des « Erreurs fréquentes » et « Pourquoi ça marche » validés le 06/12 (source unique :
// mobile/src/data/ex-tips.ts). Écrit dev/src/extips.js. Lancer : cd dev && node tools/extips_web.mjs
// « --check » : vérifie seulement que dev/src/extips.js est à jour (utilisé par testcatalogue.py).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { EX_TIPS } = await import(pathToFileURL(join(here, '..', '..', 'mobile', 'src', 'data', 'ex-tips.ts')).href);
const out = join(here, '..', 'src', 'extips.js');
const js = `// « Erreurs fréquentes » et « Pourquoi ça marche » validés le 06/12. GÉNÉRÉ par dev/tools/extips_web.mjs depuis
// mobile/src/data/ex-tips.ts (la source) : ne pas modifier ici.
window.EX_TIPS = ${JSON.stringify(EX_TIPS)};
// même règle que tipsFor() de l'app iPhone : les textes de l'exercice, sinon ceux de l'exercice d'origine s'ils vont à cette variante
window.exTipsFor = function (id, rootId) { var own = EX_TIPS[id]; if (own) return { err: own.err, why: own.why };
  var r = rootId && rootId !== id ? EX_TIPS[rootId] : null; return r && r.vars && r.vars.indexOf(id) >= 0 ? { err: r.err, why: r.why } : null; };
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(out, 'utf8'); } catch {}
  if (cur !== js) { console.error('dev/src/extips.js n\'est pas à jour : lancer node tools/extips_web.mjs'); process.exit(1); }
  console.log('extips.js à jour');
} else { writeFileSync(out, js); console.log('extips.js écrit : ' + Object.keys(EX_TIPS).length + ' exercices'); }
