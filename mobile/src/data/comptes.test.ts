import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anonSlot, bootSlot, isUnknown, keysOf, slotFor, slotIds, type Slot } from './comptes.ts';

const m = (o: object = {}) => ({ upd: {}, dirty: {}, lastPull: null, ...o });
const A: Slot = { s: '', meta: m({ own: 'a', lastPull: 'x' }) };

test('les espaces de l’appareil : celui d’origine existe toujours', () => {
  assert.deepEqual(slotIds(['muscu_v1', 'muscu_sess']), ['']);
  assert.deepEqual(slotIds(['muscu_meta', 'muscu_meta@b', 'muscu_v1@b']), ['', '@b']);
  assert.deepEqual(keysOf('@b'), { docs: 'muscu_v1@b', meta: 'muscu_meta@b' });
});
test('première connexion : les données notées sans compte vont dans le compte', () => assert.equal(slotFor('a', [{ s: '', meta: m() }]), ''));
test('un autre compte a son espace, jamais celui du premier', () => { assert.equal(slotFor('b', [A]), '@b'); assert.equal(slotFor('a', [A, { s: '@b', meta: m({ own: 'b' }) }]), ''); });
test('notes sans compte sur un appareil déjà utilisé par un compte : pas données au suivant', () => assert.equal(slotFor('b', [A, { s: '@z', meta: m() }]), '@b'));
test('ancienne version : connecté = son espace ; déconnecté = propriétaire inconnu, rien n’est donné', () => {
  const old: Slot = { s: '', meta: m({ lastPull: 'x', firstSync: false }) };
  assert.equal(isUnknown(old.meta), true); assert.equal(bootSlot('a', null, [old], 1), ''); assert.equal(bootSlot(null, null, [old], 1), ''); assert.equal(slotFor('b', [old]), '@b');
});
test('session expirée : on garde l’espace ouvert ; déconnecté : un espace sans compte', () => { assert.equal(bootSlot(null, '', [A], 1), ''); assert.equal(anonSlot([A], 36), '@10'); assert.equal(anonSlot([A, { s: '@z', meta: m() }], 36), '@z'); });
