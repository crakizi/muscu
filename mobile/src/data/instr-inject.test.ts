/// <reference types="node" />
// Fiche › Instructions, maquette B (09/12) : copie injectée par le pont. Lancer depuis mobile/ : node --test src/data/instr-inject.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

import { INSTR_JS } from './instr-inject.ts';

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
function page() {
  const EX: Record<string, any> = {
    bench_press: { id: 'bench_press', name: 'Développé couché barre', fam: 'Développé couché', fiche: {
      desc: 'Le grand classique.', tips: ['Coudes à 45°'], errs: ['Rebondir'], syn: ['DC', 'développé couché', 'bench', 'bench press', 'Barbell Bench Press', 'BP'],
      alts: ['f_Pushups', 'v_incline_press_machine_barre_inclinee', 'inconnu'], vars: ['v_bench_press_halteres', 'f_cat_dc_pause', 'f_cat_spoto', 'bench_press'] } },
    incline_press_machine: { id: 'incline_press_machine', name: 'Développé incliné machine' },
    f_Pushups: { id: 'f_Pushups', name: 'Pompes', img: 'Pushups' },
    f_cat_dc_pause: { id: 'f_cat_dc_pause', name: 'Développé couché avec pause (barre)', fam: 'Développé couché' },
    f_cat_spoto: { id: 'f_cat_spoto', name: 'Spoto press (barre)', fam: 'Spoto' },
    perso: { id: 'perso', name: 'Mon exercice' },
  };
  const EX_DB: Record<string, any> = { bench_press: ['libre', 'Barbell_Bench', [['libre', 'Haltères', '', '', 'Dumbbell_Bench_Press']]],
    incline_press_machine: ['machine', null, [['libre', 'Barre inclinée', '', '', 'Barbell_Incline_Bench_Press_-_Medium_Grip']]] };
  const ctx: Record<string, any> = { EX, EX_DB, EX_CAT: {},
    getEx: (id: string) => EX[id] || { id, name: id }, customEx: () => ({}), exImgOf: (id: string) => (EX[id] && EX[id].img) || null,
    varKey: (p: string, v: any[]) => v[3] || 'v_' + p + '_' + slug(v[1]), exFicheOf: (id: string) => (EX[id] && EX[id].fiche) || (id === 'v_incline_press_machine_barre_inclinee' ? { nom: 'Développé incliné (barre)' } : null) };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(INSTR_JS, ctx); return ctx;
}

test('aussi appelé : 4 au plus, sans le nom de l\'exercice', () => {
  const f = JSON.parse(JSON.stringify(page().exInstrInfo('bench_press')));
  assert.deepEqual(f.syn, ['DC', 'bench', 'bench press', 'Barbell Bench Press']);
  assert.equal(f.desc, 'Le grand classique.');
});

test('variantes : nom court, variante pas encore créée, jamais l\'exercice lui-même', () => {
  const f = JSON.parse(JSON.stringify(page().exInstrInfo('bench_press')));
  assert.deepEqual(f.vars.map((v: any) => [v.id, v.short]), [['v_bench_press_halteres', 'Haltères'], ['f_cat_dc_pause', 'Avec pause (barre)'], ['f_cat_spoto', 'Spoto press (barre)']]);
});

test('alternatives : nom de la fiche du catalogue, vignette, sans « variante de … », inconnues écartées', () => {
  const f = JSON.parse(JSON.stringify(page().exInstrInfo('bench_press')));
  assert.deepEqual(f.alts.map((a: any) => [a.id, a.name, a.img, a.sub]), [['f_Pushups', 'Pompes', 'Pushups', ''],
    ['v_incline_press_machine_barre_inclinee', 'Développé incliné (barre)', 'Barbell_Incline_Bench_Press_-_Medium_Grip', '']]);
});

test('sans fiche (exercice perso) : rien', () => { assert.equal(page().exInstrInfo('perso'), null); });

test('nom court', () => {
  const p = page();
  assert.equal(p.exShortName('Développé couché', 'Développé couché (haltères)'), 'Haltères');
  assert.equal(p.exShortName('Développé couché', 'Développé couché prise serrée (barre)'), 'Prise serrée (barre)');
  assert.equal(p.exShortName('Développé couché', 'Spoto press'), 'Spoto press');
  assert.equal(p.exShortName('Curl', 'Curls marteau'), 'Curls marteau');
  assert.equal(p.exShortName('', 'Pompes'), 'Pompes');
});

test('déjà dans l\'app web publiée : la copie ne remplace rien', () => {
  const ctx: Record<string, any> = { exInstrInfo: () => 'web' }; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(INSTR_JS, ctx);
  assert.equal(ctx.exInstrInfo(), 'web');
});
