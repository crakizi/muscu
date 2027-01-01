// Dessiner les cartes et les widgets sans iPhone, avec le même outil que lui : la fonction 'widget' est transformée en texte par le
// réglage Babel d'Expo (comme dans l'app), puis jouée dans le petit moteur d'expo-widgets. Sert aux tests et aux images d'aperçu.
import { transformFileSync } from '@babel/core';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url);

// le texte de chaque fonction 'widget' d'un fichier : { CarteSeance: 'function(props,env){…}' }
/** @returns {Record<string, string>} */
export function textes(fichier) {
  const { code } = transformFileSync(path.join(RACINE, fichier), {
    cwd: RACINE, babelrc: false, configFile: false, presets: [[require.resolve('babel-preset-expo'), { reactCompiler: { compilationMode: 'infer' } }]],
    caller: { name: 'metro', bundler: 'metro', platform: 'ios', engine: 'hermes', isDev: false, projectRoot: RACINE, supportsStaticESM: true, supportsReactCompiler: true },
  });
  /** @type {Record<string, string>} */ const out = {}; for (const m of code.matchAll(/(?:var|const) (\w+) ?= ?(`function(?:[^`\\]|\\[\s\S])*`)/g)) out[m[1]] = vm.runInNewContext(m[2]); return out;
}
// le petit moteur d'expo-widgets, fabriqué une fois (quelques secondes) et gardé hors du projet
export function moteur(sortie = path.join(tmpdir(), `ExpoWidgets.apercu.${require('expo-widgets/package.json').version}.bundle`)) {
  if (!existsSync(sortie)) execFileSync(process.execPath, [path.join(RACINE, 'node_modules/expo-widgets/scripts/build-bundle.mjs'), RACINE, 'ios', sortie], { cwd: RACINE, stdio: 'ignore', env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_OFFLINE: '1' } });
  const c = vm.createContext({ console }); vm.runInContext('globalThis.global = globalThis; globalThis.self = globalThis;', c); vm.runInContext(readFileSync(sortie, 'utf8'), c);
  const poser = (texte, props, env) => { c.__p = JSON.stringify(props); c.__e = JSON.stringify(env); vm.runInContext(`globalThis.__expoWidgetLayout = (${texte}); __e = JSON.parse(__e); __p = JSON.parse(__p);`, c); };
  return {
    dessiner(texte, props, env = {}) { poser(texte, props, env); return vm.runInContext('__expoWidgetRender(__p, __e)', c); },
    toucher(texte, props, env = {}) { poser(texte, props, env); return vm.runInContext('__expoWidgetHandlePress(__p, __e)', c); },
  };
}
