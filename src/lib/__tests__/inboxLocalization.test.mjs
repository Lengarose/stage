import test from 'node:test';
import assert from 'node:assert/strict';
import { localizeInboxMessage, inboxText, inboxDate } from '../inboxLocalization.js';

const generated = (subject, body, extra={}) => ({ id:'same-id', is_system:1, subject, body, ...extra });
test('Dutch Inbox translates generated match proposals and keeps match identity, email, time and actions', () => {
  const message = generated('New kickoff proposal — STAGE FC vs Spider-Men FC', 'Dear STAGE FC team,\n\nSpider-Men FC would like to propose a different kickoff time for STAGE FC vs Spider-Men FC.\n\nProposed kickoff: Tuesday 24 November 2026 at 20:40 (Europe/Brussels)\n\nKind regards,\nSpider-Men FC Management', {is_system:0,message_type:'match_invite',action_type:'accept_decline_date',metadata:{match_id:'match-1'},sender_email:'manager@example.test'});
  const nl = localizeInboxMessage(message,'nl');
  assert.match(nl.subject,/Nieuw aftraptijdstip voorgesteld — STAGE FC vs Spider-Men FC/);
  assert.match(nl.body,/stelt een ander aftraptijdstip/);
  assert.match(nl.body,/dinsdag 24 november 2026 om 20:40 \(Europe\/Brussels\)/);
  assert.equal(nl.metadata,message.metadata);
  for(const key of ['id','action_type','sender_email'])assert.equal(nl[key],message[key]);
  assert.equal(message.subject,'New kickoff proposal — STAGE FC vs Spider-Men FC');
});
test('GameDay result messages and admin-review deadlines display in Dutch', () => {
  assert.equal(localizeInboxMessage(generated('Confirm match result','A FC submitted Home 2–Away 2. Is this result correct?'),'nl').body,'A FC heeft de uitslag Thuis 2–Uit 2 ingediend. Klopt deze uitslag?');
  assert.match(localizeInboxMessage(generated('Result awaiting Admin review','The response deadline expired. The result is not confirmed; Admin must review it before standings, statistics or rewards can be finalized.'),'nl').body,/reactietermijn is verstreken/);
  assert.equal(localizeInboxMessage(generated('Result confirmed','STAGE FC 2–2 Other FC'),'nl').body,'STAGE FC 2–2 Other FC');
});
test('Board proposals, tournament entries, awards and closures use Dutch correspondence', () => {
  assert.match(localizeInboxMessage(generated('Management contract proposal — A FC','The Club Board would like you to review a management agreement with A FC.\n\nThe proposed weekly salary is 5,000 STC. The signing bonus is 0 STC. Payments are weekly and begin only after accepted service has accrued.'),'nl').body,/Het clubbestuur vraagt je een managerscontract/);
  assert.match(localizeInboxMessage(generated('Your tournament entry — Cup','A FC’s registration for Cup is confirmed. Your place is confirmed, and we are delighted to see your squad taking part.'),'nl').body,/De inschrijving van A FC voor Cup is bevestigd/);
  assert.match(localizeInboxMessage(generated('Champions — Cup','A FC has won Cup. Every result, every contribution and all the work behind the scenes helped make this achievement possible. Take a moment to celebrate with your teammates and Manager.'),'nl').body,/A FC heeft Cup gewonnen/);
  assert.equal(localizeInboxMessage(generated('A FC has closed — your contract status',''),'nl').subject,'A FC is gesloten — jouw contractstatus');
});
test('personal messages and free-form notes remain verbatim, including English words and brands', () => {
  const personal = {message_type:'general',is_system:0,subject:'Result confirmed',body:'Dear Manager,\n\nPlease call me. STAGE is our club name.'};
  assert.equal(localizeInboxMessage(personal,'nl'),personal);
  const offer = generated('Contract Offer from STAGE FC','STAGE FC has sent you a squad player contract offer.\n\nClub note:\nDear Manager,\n\nResult confirmed\n\nPlease respond using the buttons below. You can accept the offer, send a counter-offer, or decline it.');
  const nl = localizeInboxMessage(offer,'nl');
  assert.match(nl.body,/Clubopmerking:\nDear Manager,\n\nResult confirmed/);
  assert.match(nl.body,/Reageer via de onderstaande acties/);
  assert.match(nl.subject,/STAGE FC/);
  assert.equal(inboxText('STAGE','nl'),'STAGE');
});
test('other languages retain their existing content and Dutch dates and controls are localized', () => {
  const message = generated('Result confirmed','A FC 3–1 B FC');
  for(const lang of ['en','fr','es','pt'])assert.equal(localizeInboxMessage(message,lang),message);
  assert.equal(inboxText('Review request','nl'),'Verzoek bekijken');
  assert.match(inboxDate('2026-11-24T20:00:00Z','nl'),/november/);
  assert.doesNotThrow(()=>localizeInboxMessage({...message,metadata:'invalid JSON'},'nl'));
});

test('legacy escaped system paragraphs are readable without changing escaped user messages', () => {
  const body = 'Dear Manager,\\n\\nThe Club Board would like you to review a management agreement with STAGE FC.\\n\\nThe Club Board';
  const nl = localizeInboxMessage(generated('Management contract proposal — STAGE FC',body),'nl');
  assert.match(nl.body,/Beste manager,\n\nHet clubbestuur/);
  assert.equal(localizeInboxMessage({body,is_system:0,message_type:'general'},'nl').body,body);
});
