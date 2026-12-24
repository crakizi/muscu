// Fabrique, pour l'app web, le même code que l'iPhone : un seul texte pour les deux applis.
//   mobile/src/data/carte-tirage.ts → dev/src/cartetirage.js ; mobile/src/data/carte-couverture.ts → dev/src/cartecouverture.js
// Lancer après chaque changement : node dev/gen_cartetirage.mjs   (--check : dit seulement si les fichiers sont à jour ; joué par testcartes.py)
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
let ok = true;
for (const [from, to, end] of [['carte-tirage', 'cartetirage', ''], ['carte-couverture', 'cartecouverture', 'CD_MODELES.push(COUVERTURE);\n']]) {
  const src = readFileSync(new URL(`../mobile/src/data/${from}.ts`, import.meta.url), 'utf8'), out = new URL(`./src/${to}.js`, import.meta.url);
  const js = `// FICHIER FABRIQUÉ : ne pas le changer ici. Source : mobile/src/data/${from}.ts, puis « node dev/gen_cartetirage.mjs ».\n`
    + stripTypeScriptTypes(src, { mode: 'strip' }).replace(/^import .*$/gm, '').replace(/^export /gm, '').replace(/ {2,}(?=[),;=]|$)/gm, '').replace(/(\S) {2,}/g, '$1 ').replace(/\n{3,}/g, '\n\n') + end;
  if (process.argv.includes('--check')) { try { ok = readFileSync(out, 'utf8') === js && ok; } catch { ok = false; } } else writeFileSync(out, js);
}
process.exit(ok ? 0 : 1);
