import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleText, scheduleDate } from '../scheduleLocalization.js';
import { calendarDate, calendarDay, groupCalendarEvents, CALENDAR_SCOPES } from '../scheduleCalendar.js';
import { getCoreTranslations } from '../../translations/coreTranslations.js';
import { penaltyOutcome } from '../penaltyOutcome.js';

test('Dutch schedule includes fixture filters, details and scheduling dialogs', () => {
  const {matchFlow,commonPages}=getCoreTranslations('nl');
  assert.equal(matchFlow.agendaAllCompetitions,'Alle competities');
  assert.equal(matchFlow.contractExpiringSoon,'Contract verloopt binnenkort');
  assert.equal(matchFlow.pendingConfirm,'Wacht op bevestiging');
  assert.equal(commonPages.agdSendInvitation,'Uitnodiging versturen');
  assert.equal(commonPages.fspSendProposal,'Voorstel versturen');
  assert.equal(scheduleText('View match: {home} vs {away}','nl',{home:'STAGE FC',away:'Today United'}),'Wedstrijd bekijken: STAGE FC vs Today United');
  assert.equal(scheduleText('No {scope} fixtures scheduled for this day.','nl',{scope:'GOST'}),'Er zijn geen wedstrijden voor GOST gepland op deze dag.');
});
test('selected language controls dates independently of browser locale without changing calendar identity', () => {
  assert.equal(calendarDate('2026-11-24',{weekday:'long',month:'long',day:'numeric',year:'numeric'},'nl'),'dinsdag 24 november 2026');
  assert.match(scheduleDate('2026-11-24T20:00:00Z','nl',{timeZone:'Europe/Brussels',dateStyle:'full',timeStyle:'short'}),/dinsdag 24 november 2026.*21:00/);
  assert.equal(scheduleDate('invalid','nl'),'—');
  const events=[{id:'unchanged',startsAt:'2026-11-24T23:30:00Z'}];
  assert.equal(calendarDay(events[0].startsAt,'Europe/Brussels'),'2026-11-25');
  assert.equal(groupCalendarEvents(events,'Europe/Brussels').get('2026-11-25')[0],events[0]);
  assert.deepEqual(CALENDAR_SCOPES.map(s=>s.id),['general','gost','regional','regional_cup','tournament','friendly']);
});
test('penalty summaries translate only display copy and preserve names and results', () => {
  const match={status:'completed',stats_processed:1,home_score:2,away_score:2,decided_on_penalties:1,penalty_winner_side:'home',home_club_name:'STAGE Today FC'};
  const before=JSON.stringify(match);
  assert.equal(penaltyOutcome(match,undefined,'nl'),'STAGE Today FC won na strafschoppen.');
  assert.equal(penaltyOutcome(match),'STAGE Today FC won on penalties.');
  assert.equal(penaltyOutcome({...match,status:'awaiting_confirmation',stats_processed:0},[3,3],'nl'),'Voorgesteld: 3 - 3 over beide wedstrijden · STAGE Today FC won na strafschoppen.');
  assert.equal(JSON.stringify(match),before);
  assert.equal(scheduleText('STAGE Today FC','nl'),'STAGE Today FC');
  assert.equal(scheduleText('Regional Cups','en'),'Regional Cups');
});
