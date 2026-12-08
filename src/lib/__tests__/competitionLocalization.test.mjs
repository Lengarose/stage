import test from 'node:test';
import assert from 'node:assert/strict';
import { competitionText, competitionLabel, competitionPathwayText } from '../competitionLocalization.js';
import { getCoreTranslations } from '../../translations/coreTranslations.js';
import { renderTournamentRules, resolveTournamentRules, listTournamentRuleTemplates, normalizeRuleLocale } from '../tournamentRuleTemplates.js';
import { buildTournamentStages } from '../tournamentStages.js';

test('Dutch UI templates interpolate names after translation and preserve STAGE', () => {
  assert.equal(competitionText('Hosted by {v0}', 'nl', {v0:'Today STAGE United'}), 'Georganiseerd door Today STAGE United');
  assert.equal(competitionText('This tournament requires {v0} eligible human players. Your club has {v1}. No entry fee has been charged.', 'nl', {v0:6,v1:4}), 'Dit toernooi vereist 6 speelgerechtigde menselijke spelers. Je club heeft er 4. Er zijn geen inschrijfkosten afgeschreven.');
  assert.equal(competitionText('My own STAGE tournament rules', 'nl'), 'My own STAGE tournament rules');
  assert.equal(competitionText('Hosted by {v0}', 'en', {v0:'STAGE Captain'}), 'Hosted by STAGE Captain');
});
test('round and edition labels localize without changing sporting IDs', () => {
  const tournament={type:'group_stage', max_teams:16};
  const stages=buildTournamentStages(tournament, []);
  assert.deepEqual(stages.map(s=>s.id), ['group','qf','sf','third','final']);
  assert.deepEqual(stages.map(s=>competitionLabel(s.label,'nl')), ['Groepsfase','Kwartfinales','Halve finales','Wedstrijd om de derde plaats','Finale']);
  assert.equal(competitionLabel('Series 1 · Season 2','nl'), 'Reeks 1 · Seizoen 2');
  assert.equal(competitionLabel('Group A · Matchday 3','nl'), 'Groep A · Speeldag 3');
  assert.equal(competitionLabel('Quarterfinal · Leg 2','nl'), 'Kwartfinale · Wedstrijd 2');
  assert.equal(competitionLabel('Quarterfinal · Leg 2','en'), 'Quarterfinal · Leg 2');
});
test('Dutch tournament validation keys resolve without replacing prior schedule translations', () => {
  const nl=getCoreTranslations('nl'), en=getCoreTranslations('en');
  assert.equal(nl.tournamentDetail.saveRules, 'Opslaan');
  assert.match(nl.tournamentDetail.standingsTied, /sportieve criteria/);
  assert.equal(en.tournamentDetail.saveRules, 'Save');
  assert.notEqual(nl.matchFlow, undefined);
});
test('all built-in rules support Dutch with stable template IDs and no unfilled tokens', () => {
  assert.equal(normalizeRuleLocale('nl-BE'),'nl');
  for(const entry of listTournamentRuleTemplates('nl')){
    const result=renderTournamentRules(entry.id,{name:'Today STAGE United Cup',type:'group_stage',participant_type:'club',creator_gamertag:'Final Manager',entry_fee_stc:1000,entry_credits:50,max_teams:16,start_date:'2026-12-20T20:00:00'},'nl');
    assert.equal(result.templateId,entry.id);
    assert.match(result.body,/Today STAGE United Cup/);
    assert.match(result.body,/Final Manager/);
    assert.match(result.body,/Groepsfase/);
    assert.doesNotMatch(result.body,/\{\{|undefined/);
    assert.equal(result.acceptanceLabel,'Ik heb de regels van Today STAGE United Cup gelezen en ga ermee akkoord.');
  }
});
test('custom and captured rulebooks remain verbatim while their surrounding labels translate', () => {
  const body='STAGE rules written by the organizer. Do not translate this custom text.';
  for(const data of [{custom_rules:body},{rules_text:body}]){
    const rules=resolveTournamentRules({...data,name:'STAGE Cup',rules_file_url:'/original.pdf'},'nl');
    assert.equal(rules.body,body);
    assert.equal(rules.rulesFileUrl,'/original.pdf');
    assert.equal(rules.fileLabel,'Reglementbestand');
    assert.equal(rules.title,'Regels');
  }
});

test('pathway summaries preserve club and competition names while translating system copy', () => {
  assert.equal(competitionPathwayText({text:'Today STAGE United: no applicable regional season is available.'}, 'nl'), 'Today STAGE United: er is geen passend regionaal seizoen beschikbaar.');
  assert.equal(competitionPathwayText({text:'Confirmed qualification: Supreme League.'}, 'nl'), 'Bevestigde kwalificatie: Supreme League.');
  assert.equal(competitionPathwayText({text:'Final position: 2. Supreme League pathway; qualification not yet confirmed.', position:2, final:true, destination:'Supreme League'}, 'nl'), 'Eindklassering: 2. Route naar Supreme League; kwalificatie nog niet bevestigd.');
});
