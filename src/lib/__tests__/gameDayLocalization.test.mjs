import test from 'node:test';
import assert from 'node:assert/strict';
import {gameDayText,localizedSideClaim} from '../gameDayLocalization.js';
import {gameDayStatus,gameDayNextStep} from '../gameDayWorkspace.js';
import {getCoreTranslations} from '../../translations/coreTranslations.js';

test('GameDay templates insert user names after translation and preserve default English',()=>{
  assert.equal(gameDayText('Waiting for {name} to submit','nl',{name:'STAGE Home FC'}),'Wachten tot STAGE Home FC de uitslag indient');
  assert.equal(gameDayText('Scorer for goal {number}','nl',{number:2}),'Doelpuntenmaker bij doelpunt 2');
  assert.equal(gameDayText('Waiting for {name} to submit','en',{name:'STAGE Home FC'}),'Waiting for STAGE Home FC to submit');
  assert.equal(gameDayText('Custom chat: good luck, STAGE!','nl'),'Custom chat: good luck, STAGE!');
  assert.equal(gameDayText('STAGE','nl'),'STAGE');
});
test('localized status and next action never change domain state or eligibility',()=>{
  const match={status:'scheduled'},before=JSON.stringify(match);
  assert.equal(gameDayStatus(match),'Scheduled');
  assert.equal(gameDayText(gameDayStatus(match),'nl'),'Gepland');
  const step=gameDayNextStep({game:match,clubMatch:true,preparation:{}});
  assert.equal(step.target,'squad');
  assert.equal(gameDayText(step.label,'nl'),'Selectie en gereedmelding bekijken');
  assert.equal(JSON.stringify(match),before);
});
test('away-side score orientation is retained in Dutch result instructions',()=>{
  const claim={own_score:2,opponent_score:3};
  assert.equal(localizedSideClaim(claim,'away','nl'),'Thuis 3–Uit 2');
  assert.equal(localizedSideClaim(claim,'away','en'),'Home 3–Away 2');
});
test('existing GameDay translation keys resolve in Dutch',()=>{
  const nl=getCoreTranslations('nl');
  assert.equal(nl.matchFlow.updateResult,'Uitslag bijwerken');
  assert.equal(nl.matchFlow.confirmResult,'Uitslag bevestigen');
  assert.equal(nl.matchFlow.stats,'Statistieken');
  for(const label of ['Match Squad','AI player','No assist','Goalkeeper for the full match','Confirm squad','Draw — Refunded','No stream links added yet.'])assert.notEqual(gameDayText(label,'nl'),label);
});
