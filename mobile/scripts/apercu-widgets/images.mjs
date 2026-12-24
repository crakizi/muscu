// Images d'aperçu des cartes : node scripts/apercu-widgets/images.mjs <dossier de sortie> (dossier hors du projet, rien n'est envoyé nulle part)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { moteur, textes } from './dessin.mjs';
import { cartes, TAILLES, widgets } from './exemples.ts';

const ici = path.dirname(fileURLToPath(import.meta.url)), sortie = path.resolve(process.argv[2] ?? path.join(tmpdir(), 'apercu-widgets')), src = path.join(ici, 'apercu.swift'), outil = path.join(tmpdir(), 'apercu-widgets.outil');
if (!existsSync(outil) || statSync(outil).mtimeMs < statSync(src).mtimeMs) execFileSync('swiftc', ['-O', '-parse-as-library', src, '-o', outil], { stdio: 'inherit' });
const M = moteur(), now = Date.now(), L = [], json = x => JSON.parse(JSON.stringify(x));
const C = textes('src/widgets/carte-activite.tsx').CarteSeance;
for (const [nom, c] of Object.entries(cartes(now))) {
  const n = M.dessiner(C, c, { colorScheme: 'dark' }); L.push({ nom: `carte-${nom}`, n: json(n.banner), w: 353, max: 160, fond: '#1C1C1E', rayon: 24 });
  if (['serie', 'repos', 'pause'].includes(nom)) L.push({ nom: `carte-${nom}-clair`, n: json(M.dessiner(C, c, { colorScheme: 'light' }).banner), w: 353, max: 160, fond: '#FFFFFF', rayon: 24 });
  for (const k of ['compactLeading', 'compactTrailing', 'minimal', 'expandedCenter', 'expandedBottom', 'bannerSmall']) if (['serie', 'repos', 'superset', 'chrono', 'pause', 'fini'].includes(nom) && n[k])
    L.push({ nom: `ile-${nom}-${k}`, n: json(n[k]), w: k === 'expandedBottom' ? 340 : k === 'expandedCenter' ? 190 : k === 'bannerSmall' ? 176 : 60, max: k === 'expandedBottom' ? 98 : k === 'bannerSmall' ? 72 : 37, fond: '#000000', rayon: 12 });
}
const D = textes('src/widgets/tous.tsx').DessinWidget, G = { systemSmall: [155, 155], systemMedium: [329, 155], accessoryCircular: [58, 58], accessoryRectangular: [157, 58] };
const fondDe = n => (n?.props?.modifiers ?? []).find(m => m.$type === 'containerBackground')?.style;
for (const [nom, [w, p]] of Object.entries(widgets(now))) for (const f of TAILLES[w]) for (const [suite, env] of [['', { colorScheme: 'light' }], ...(['D', 'E', 'A'].includes(nom) ? [['-nuit', { colorScheme: 'dark' }], ['-teinte', { colorScheme: 'dark', widgetRenderingMode: 'accented' }]] : []), ...(nom === 'D' && f === 'accessoryCircular' ? [['-montre', { configuration: { montrer: true } }]] : [])]) {
  const n = json(M.dessiner(D, p, { widgetFamily: f, widgetRenderingMode: f.startsWith('acc') ? 'vibrant' : 'fullColor', ...env })), acc = f.startsWith('acc'), c = fondDe(n), plat = acc || suite === '-teinte';
  L.push({ nom: `w-${nom}-${f.replace('system', '').replace('accessory', 'v')}${suite}`, n, w: G[f][0], h: G[f][1], fond: plat ? '#361923' : (c?.color ?? c), rayon: acc ? 8 : 22 });
}
mkdirSync(sortie, { recursive: true }); writeFileSync(path.join(sortie, 'dessins.json'), JSON.stringify(L));
execFileSync(outil, [path.join(sortie, 'dessins.json'), sortie], { stdio: 'inherit' });
