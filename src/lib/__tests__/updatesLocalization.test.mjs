import test from 'node:test';
import assert from 'node:assert/strict';
import { updatesText, updatesRelativeTime, localizeNewsStory, localizeNotification } from '../updatesLocalization.js';

test('Store benefits and amounts localize without changing English or custom copy', () => {
  assert.equal(updatesText('Buy {v0} credits', 'nl', {v0:150}), 'Koop 150 credits');
  assert.equal(updatesText('Subscribe — €{v0}/{v1}', 'nl', {v0:'4,99',v1:'maand'}), 'Abonneren — €4,99/maand');
  assert.equal(updatesText('Your club. Your competitions.', 'en'), 'Your club. Your competitions.');
  assert.equal(updatesText('STAGE custom editorial copy', 'nl'), 'STAGE custom editorial copy');
});
test('Generated news localizes dates and sentences while retaining identities, score and links', () => {
  const story = {id:'match:1',title:'Today vs Player',link:'/game-day?match=1',body:'Your next match is on the calendar. Kickoff: Monday 16 November 2026 at 20:00 (Europe/Brussels). Open GameDay to prepare your squad and review match details.'};
  const translated = localizeNewsStory(story,'nl');
  assert.match(translated.body,/maandag 16 november 2026 om 20:00 \(Europe\/Brussels\)/);
  assert.equal(translated.title,story.title);
  assert.equal(translated.link,story.link);
  assert.ok(story.body.startsWith('Your next'));
  assert.equal(localizeNewsStory(story,'en'),story);
  assert.equal(localizeNewsStory({...story,id:'authored-article'},'nl').body,story.body);
  assert.equal(localizeNewsStory({id:'signing:1',title:'Player signed for Today United',body:''},'nl').title,'Player tekent bij Today United');
});
test('Notification localization preserves authored content, read state and links', () => {
  const authored={id:'n',type:'announcement',title:'Result confirmed',body:'My own words',read:false,link:'/inbox'};
  assert.equal(localizeNotification(authored,'nl'),authored);
  const system={...authored,type:'result',title:'Result confirmed — Today vs Player'};
  const result=localizeNotification(system,'nl');
  assert.notEqual(result.title,system.title);
  assert.equal(result.link,system.link);
  assert.equal(result.read,false);
});
test('Relative times use Dutch without mutating global date settings', () => {
  const now=Date.parse('2026-12-08T12:00:00Z');
  assert.equal(updatesRelativeTime('2026-12-08T11:58:00Z','nl',now),'2 minuten geleden');
  assert.equal(updatesRelativeTime('2026-12-08T11:58:00Z','en',now),'2m ago');
  assert.equal(updatesRelativeTime('invalid','nl',now),'');
});

test('Stored tournament kickoff articles translate, preserving tournament and trophy names', () => {
  const story = {id:'persisted-uuid',type:'tournament',kind:'tournament',tournament_id:'cup',title:'The G.O.A.T. 2027 is underway',body:'The G.O.A.T. 2027 has kicked off with 16 participating clubs from 15 countries (BE, BR, CA, CD, DE, DZ, FR, GB, HR, IE, JP, MA). The cup on the line is STAGE Champions Cup. The field is set and the first round is live.'};
  const nl = localizeNewsStory(story,'nl');
  assert.equal(nl.title,'The G.O.A.T. 2027 is begonnen');
  assert.equal(nl.body,'The G.O.A.T. 2027 is begonnen met 16 deelnemende clubs uit 15 landen (BE, BR, CA, CD, DE, DZ, FR, GB, HR, IE, JP, MA). De inzet is de STAGE Champions Cup. Het deelnemersveld is compleet en de eerste ronde is begonnen.');
  assert.equal(localizeNewsStory(story,'en'),story);
  assert.equal(localizeNewsStory({...story,kind:'announcement',type:'announcement'},'nl').body,story.body);
  const players={...story,title:'Player Cup is underway',body:'Player Cup has kicked off with 2 participating players from 1 country (BE). The field is set and the first round is live.'};
  assert.match(localizeNewsStory(players,'nl').body,/2 deelnemende spelers uit 1 land \(BE\)/);
});
