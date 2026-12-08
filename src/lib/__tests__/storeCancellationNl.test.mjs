import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const nl = JSON.parse(readFileSync(new URL('../../translations/packs/nl.commonPages.json', import.meta.url)));
const en = JSON.parse(readFileSync(new URL('../../translations/packs/en.commonPages.json', import.meta.url)));
test('Dutch Store cancellation copy covers the button, dialog and response states', () => {
  for (const key of Object.keys(en).filter(key=>key.startsWith('storeCancel'))) {
    assert.ok(nl[key], `Missing Dutch copy: ${key}`);
    assert.notEqual(nl[key], en[key], key);
  }
  assert.equal(nl.storeCancelSubscription,'Abonnement opzeggen');
  assert.ok(nl.storeCancelConfirm.includes('{date}'));
});
