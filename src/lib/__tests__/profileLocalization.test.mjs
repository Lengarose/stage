import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profileText, profileDate, profileNumber } from '../profileLocalization.js';
import { PROFILE_COPY_NL } from '../../translations/profileCopyNl.js';

test('Dutch profile UI covers tabs, editing and Club Office', () => {
  for (const label of ['Overview','Career','Trophies','Squad','Fixtures','Club Office','Player agreement','Signing bonus','Change logo']) {
    assert.ok(PROFILE_COPY_NL[label],label);
    assert.notEqual(profileText(label,'nl'),label,label);
    assert.equal(profileText(label,'en'),label);
    assert.equal(profileText(label,'fr'),label);
  }
  assert.equal(profileText('STAGE','nl'),'STAGE');
  assert.equal(profileText('Preview FC','nl'),'Preview FC');
  assert.equal(profileText(undefined,'nl'),undefined);
});

test('Dutch dates, ratings and known dynamic labels use the selected language', () => {
  assert.equal(profileNumber(1234.5,'nl',1),'1.234,5');
  assert.equal(profileNumber(7.5,'nl',2),'7,5');
  assert.match(profileDate('2026-03-05','nl'),/mrt/);
  assert.equal(profileText('3 copies available.','nl'),'3 exemplaren beschikbaar.');
  assert.match(profileText('Next published season — ends 2026-03-05','nl'),/^Volgende gepubliceerde seizoen — eindigt op .*mrt/);
  assert.equal(profileText('Next published season — ends 2026-03-05','en'),'Next published season — ends 2026-03-05');
});

test('translated country/region labels and contract actions retain canonical values', () => {
  const profile=readFileSync(new URL('../../pages/Profile.jsx',import.meta.url),'utf8');
  const edit=readFileSync(new URL('../../components/club/ClubProfileEdit.jsx',import.meta.url),'utf8');
  const offer=readFileSync(new URL('../../components/contracts/OfferContractDialog.jsx',import.meta.url),'utf8');
  assert.match(profile,/value=\{c\.name\}/);
  assert.match(edit,/value=\{r\}/);
  assert.match(profile,/status: contract\.status === "active" \? "terminated" : "cancelled"/);
  assert.match(offer,/isNegotiation\?'amendment':'signing'/);
  assert.doesNotMatch(offer,/const purpose=[^;]*pt\(/);
});
