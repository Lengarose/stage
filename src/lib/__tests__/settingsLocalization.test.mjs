import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settingsText} from '../settingsLocalization.js';
import {NOTIFICATION_SETTINGS,NOTIFICATION_CHANNELS,TEST_TOAST_SAMPLES} from '../notificationTypes.js';

test('Every notification category, channel and sample has Dutch copy without mutating persisted keys',()=>{
  const original=JSON.stringify(NOTIFICATION_SETTINGS);
  for(const row of [...NOTIFICATION_SETTINGS,...NOTIFICATION_CHANNELS,...TEST_TOAST_SAMPLES]){
    for(const field of ['label','description','title','message']){
      if(!row[field])continue;
      assert.notEqual(settingsText(row[field],'nl'),row[field],row[field]);
      assert.equal(settingsText(row[field],'en'),row[field]);
    }
  }
  assert.equal(JSON.stringify(NOTIFICATION_SETTINGS),original);
});
test('Dutch settings covers existing security, appearance and account-role namespaces',()=>{
  const nl=JSON.parse(readFileSync(new URL('../../translations/packs/nl.settingsPage.json',import.meta.url)));
  const en=JSON.parse(readFileSync(new URL('../../translations/packs/en.settingsPage.json',import.meta.url)));
  for(const key of Object.keys(en)) assert.ok(nl[key],key);
  assert.equal(nl.stgTypeToConfirm,'Typ DELETE om te bevestigen:');
  assert.match(nl.roleUpgradePlayerDesc,/managerrol/);
  assert.equal(settingsText('Dark Red','nl'),'Donkerrood');
  assert.equal(settingsText('Custom customer text','nl'),'Custom customer text');
});
