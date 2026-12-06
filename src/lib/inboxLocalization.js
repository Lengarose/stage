import { INBOX_COPY_NL } from '../translations/inboxCopyNl.js';
import { profileText, profileDate } from './profileLocalization.js';

// Presentation only: IDs, metadata, stored English messages and response values stay intact.
export function inboxText(value, language = 'en') {
  if (language !== 'nl' || typeof value !== 'string') return value;
  if (Object.hasOwn(INBOX_COPY_NL, value)) return INBOX_COPY_NL[value];
  const round = value.match(/^(Round|Negotiating - Round) (\d+)$/);
  if (round) return `${round[1] === 'Round' ? 'Ronde' : 'In onderhandeling — ronde'} ${round[2]}`;
  const targets = value.match(/^(\d+) target\(s\)$/);
  if (targets) return `${targets[1]} doelstelling${targets[1] === '1' ? '' : 'en'}`;
  return profileText(value, language);
}

const templates = [
  [/^Tournament fixture time proposed: (.+)$/, (_, fixture) => `Toernooiwedstrijdtijdstip voorgesteld: ${fixture}`],
  [/^(.+) proposed (.+) for (.+)\.$/, (_, name, date, event) => `${name} heeft ${translateEnglishDate(date)} voorgesteld voor ${event}.`],
  [/^💰 STC Wager: (.+) STC each side \(pot: (.+) STC\)\. Funds are locked from both balances when this invite is accepted\.$/, (_, amount, pot) => `💰 STC-inzet: ${amount} STC per partij (pot: ${pot} STC). Bij acceptatie van deze uitnodiging wordt de inzet op beide saldi vastgezet.`],
  [/^Proposed date: (\d{4}-\d{2}-\d{2}) at (\d{2}:\d{2})$/, (_, date, time) => `Voorgestelde datum: ${profileDate(date, 'nl')} om ${time}`],
  [/^Performance targets \((\d+)\):$/, (_, count) => `Prestatiedoelen (${count}):`],
  [/^You have received a match invitation from (.+)\.$/, (_, name) => `Je hebt een wedstrijduitnodiging van ${name} ontvangen.`],
  [/^(.+) has been approved and officially registered for (.+)\.$/, (_, club, event) => `${club} is toegelaten en officieel ingeschreven voor ${event}.`],
  [/^(.+) has been selected and registered by STAGE admin for (.+)\.$/, (_, club, event) => `${club} is door een STAGE-beheerder geselecteerd en ingeschreven voor ${event}.`],
  [/^(.+) selected for (.+)$/, (_, club, event) => `${club} geselecteerd voor ${event}`],
  [/^(.+) is in (.+)$/, (_, club, event) => `${club} neemt deel aan ${event}`],
  [/^Tournament credits charged: (\d+) credits per linked user account\.$/, (_, amount) => `Afgeschreven toernooicredits: ${amount} credits per gekoppeld gebruikersaccount.`],
  [/^Wager: (.+) STC(.*)$/, (_, amount, suffix) => `Inzet: ${amount} STC${suffix}`],
  [/^(Match Time Proposed|Match Confirmed|Match Declined|Tournament withdrawal|Trial Request Declined)([: —]+)(.+)$/, (_, kind, separator, name) => `${({ 'Match Time Proposed':'Wedstrijdtijdstip voorgesteld', 'Match Confirmed':'Wedstrijd bevestigd', 'Match Declined':'Wedstrijduitnodiging geweigerd', 'Tournament withdrawal':'Terugtrekking uit toernooi', 'Trial Request Declined':'Proefcontractverzoek geweigerd' })[kind]}${separator}${name}`],
  [/^(.+) has proposed a time for your upcoming match\.$/, (_, name) => `${name} heeft een tijdstip voor jullie komende wedstrijd voorgesteld.`],
  [/^(.+) has accepted your proposed time\.$/, (_, name) => `${name} heeft je voorgestelde tijdstip geaccepteerd.`],
  [/^(.+) declined your match invitation\.$/, (_, name) => `${name} heeft je wedstrijduitnodiging geweigerd.`],
  [/^(.+) missed the submission window\. Submit the result from GameDay\.$/, (_, name) => `${name} heeft de indieningstermijn gemist. Dien de uitslag in via GameDay.`],
  [/^(.+) confirmed the cancel\. The fixture has been deleted\.$/, (_, name) => `${name} heeft de annulering bevestigd. De wedstrijd is verwijderd.`],
  [/^(.+) declined the cancel\. The fixture stays scheduled\.$/, (_, name) => `${name} heeft de annulering geweigerd. De wedstrijd blijft gepland.`],
  [/^(.+) accepted the proposed tournament fixture time\.$/, (_, name) => `${name} heeft het voorgestelde toernooiwedstrijdtijdstip geaccepteerd.`],
  [/^(.+) declined the proposed tournament fixture time\.$/, (_, name) => `${name} heeft het voorgestelde toernooiwedstrijdtijdstip geweigerd.`],
  [/^Your club has signed up for (.+)\.$/, (_, name) => `Je club is ingeschreven voor ${name}.`],
  [/^Unfortunately, (.+) has decided not to offer you a trial at this time\.$/, (_, name) => `${name} heeft helaas besloten je op dit moment geen proefcontract aan te bieden.`],
  [/^Review the tournament at (.+)\.$/, (_, path) => `Bekijk het toernooi op ${path}.`],
  [/^A place is reserved exclusively for (.+) until (.+) \(UTC\)\. Open the tournament, read and accept the current schedule and rules, then complete normal registration and payment before this deadline\. Joining the waiting list was free\.(.*)$/, (_, club, deadline, suffix) => `Er is tot ${deadline} (UTC) exclusief een plaats gereserveerd voor ${club}. Open het toernooi, lees en accepteer het huidige schema en reglement, en rond vóór deze deadline de normale inschrijving en betaling af. Deelname aan de wachtlijst was gratis.${suffix ? ' Na goedkeuring van de inschrijving moet de organisator de overgenomen wedstrijdplaats bevestigen voordat het toernooi kan starten.' : ''}`],
  [/^(.+) has replaced the withdrawn club in its existing fixture slot\. The group\/bracket position, opponents and kickoff times are unchanged\. Review the tournament and confirm your match squad again\.$/, (_, club) => `${club} heeft de plaats van de teruggetrokken club in het bestaande schema overgenomen. De groeps- of bracketpositie, tegenstanders en aftraptijden zijn ongewijzigd. Bekijk het toernooi en bevestig je wedstrijdselectie opnieuw.`],
  [/^(Management|Player) contract proposal — (.+)$/, (_, role, name) => `${role === 'Management' ? 'Managerscontract' : 'Spelerscontract'} voorgesteld — ${name}`],
  [/^(New kickoff proposal|Kickoff confirmed|Match Invitation|Match invitation|Reschedule Proposal|Match cancelled|Cancel declined|Match Time Declined|Match Scheduled|Match time proposed|Tournament schedule accepted|Tournament schedule declined)([: —]+)(.+)$/, (_, kind, separator, fixture) => `${({ 'New kickoff proposal':'Nieuw aftraptijdstip voorgesteld', 'Kickoff confirmed':'Aftrap bevestigd', 'Match Invitation':'Wedstrijduitnodiging', 'Match invitation':'Wedstrijduitnodiging', 'Reschedule Proposal':'Voorstel om te verplaatsen', 'Match cancelled':'Wedstrijd geannuleerd', 'Cancel declined':'Annulering geweigerd', 'Match Time Declined':'Wedstrijdtijdstip geweigerd', 'Match Scheduled':'Wedstrijd gepland', 'Match time proposed':'Wedstrijdtijdstip voorgesteld', 'Tournament schedule accepted':'Toernooitijdstip geaccepteerd', 'Tournament schedule declined':'Toernooitijdstip geweigerd' })[kind]}${separator}${fixture}`],
  [/^(Counter-Offer|Contract Offer) from (.+)$/, (_, kind, name) => `${kind === 'Counter-Offer' ? 'Tegenvoorstel' : 'Contractaanbod'} van ${name}`],
  [/^Your tournament entry — (.+)$/, (_, name) => `Jouw toernooi-inschrijving — ${name}`],
  [/^Champions — (.+)$/, (_, name) => `Kampioen — ${name}`],
  [/^(.+) has closed — your contract status$/, (_, name) => `${name} is gesloten — jouw contractstatus`],
  [/^(.+) approved for (.+)$/, (_, club, event) => `${club} toegelaten tot ${event}`],
  [/^(.+) registration declined$/, (_, club) => `Inschrijving van ${club} geweigerd`],
  [/^Tournament reserve (invited|expired|replaced|submitted) — (.+)$/, (_, status, name) => `Toernooireserve ${({ invited:'uitgenodigd', expired:'verlopen', replaced:'ingevallen', submitted:'ingediend' })[status]} — ${name}`],
  [/^Dear (.+),$/, (_, name) => `Beste ${name === 'Manager' ? 'manager' : name === 'Manager and players' ? 'manager en spelers' : name === 'Player' ? 'speler' : name === 'Manager and Organizer' ? 'manager en organisator' : name},`],
  [/^(.+) Management$/, (_, name) => `${name} — management`],
  [/^(.+) would like to propose a different kickoff time for (.+)\.$/, (_, name, fixture) => `${name} stelt een ander aftraptijdstip voor ${fixture} voor.`],
  [/^(.+) has accepted the proposed kickoff time\. Your match is now confirmed\.$/, (_, name) => `${name} heeft het voorgestelde aftraptijdstip geaccepteerd. Je wedstrijd is nu bevestigd.`],
  [/^(.+) submitted Home ([\d]+)[–-]Away ([\d]+)\. Is this result correct\?$/, (_, name, home, away) => `${name} heeft de uitslag Thuis ${home}–Uit ${away} ingediend. Klopt deze uitslag?`],
  [/^(.+) has proposed a correction: Home (\d+)[–-]Away (\d+)\.$/, (_, name, home, away) => `${name} heeft een correctie voorgesteld: Thuis ${home}–Uit ${away}.`],
  [/^(The player|The Club Board|Your club) would like you to review a (management|player) agreement with (.+)\.$/, (_, source, role, name) => `${({ 'The player':'De speler', 'The Club Board':'Het clubbestuur', 'Your club':'Je club' })[source]} vraagt je een ${role === 'management' ? 'managerscontract' : 'spelerscontract'} met ${name} te bekijken.`],
  [/^The proposed weekly salary is (.+?) STC\. The signing bonus is (.+?) STC\. Payments are weekly and begin only after accepted service has accrued\.$/, (_, salary, bonus) => `Het voorgestelde weeksalaris is ${salary} STC. De tekenbonus is ${bonus} STC. Betalingen gebeuren wekelijks, nadat je onder het geaccepteerde contract hebt gewerkt.`],
  [/^This is a future agreement starting no earlier than (.+)\. Your current club membership remains unchanged until then; official eligibility is checked again before activation\.$/, (_, date) => `Dit is een toekomstig contract dat niet vóór ${date} ingaat. Tot die tijd blijft je huidige clublidmaatschap ongewijzigd. Vóór activering wordt je officiële speelgerechtigdheid opnieuw gecontroleerd.`],
  [/^Your assessment is (\w+)\. Tournament results do not affect this salary review\. Any new salary requires your acceptance and remains subject to club affordability\.$/, (_, grade) => `Je beoordeling is ${inboxText(grade, 'nl')}. Toernooiresultaten hebben geen invloed op deze salarisbeoordeling. Een nieuw salaris vereist jouw akkoord en moet binnen de financiële mogelijkheden van de club passen.`],
  [/^(.+) sent a counter-offer \(Round (\d+)\)\.$/, (_, name, round) => `${name} heeft een tegenvoorstel verstuurd (ronde ${round}).`],
  [/^(.+) has sent you a (.+) contract offer\.$/, (_, name, role) => `${name} heeft je een contractaanbod gestuurd (${inboxText(role, 'nl')}).`],
  [/^(.+) has been approved for (.+)\.$/, (_, club, event) => `${club} is toegelaten tot ${event}.`],
  [/^(.+) was not approved for (.+)\.$/, (_, club, event) => `${club} is niet toegelaten tot ${event}.`],
  [/^(.+)’s registration for (.+) is (confirmed|awaiting approval|declined)\.$/, (_, club, event, status) => `De inschrijving van ${club} voor ${event} is ${({ confirmed:'bevestigd', 'awaiting approval':'in afwachting van goedkeuring', declined:'geweigerd' })[status]}.`],
  [/^Review the published schedule and rules, including your local match times, at (.+)\.$/, (_, path) => `Lees het gepubliceerde schema en reglement, inclusief jouw lokale wedstrijdtijden, op ${path}.`],
  [/^(.+) has won (.+)\. Every result, every contribution and all the work behind the scenes helped make this achievement possible\. Take a moment to celebrate with your teammates and Manager\.$/, (_, name, event) => `${name} heeft ${event} gewonnen. Elk resultaat, elke bijdrage en al het werk achter de schermen hebben deze prestatie mogelijk gemaakt. Vier dit moment met je teamgenoten en manager.`],
  [/^(.+) has closed and will no longer operate on STAGE\. All of your playing and management contracts with this club have been terminated, and any outstanding offers from it have been cancelled\.$/, (_, name) => `${name} is gesloten en is niet langer actief op STAGE. Al je spelers- en managerscontracten bij deze club zijn beëindigd en alle openstaande aanbiedingen van deze club zijn geannuleerd.`],
  [/^(.+) declined your proposed match time\.$/, (_, name) => `${name} heeft je voorgestelde wedstrijdtijdstip geweigerd.`],
  [/^(.+) would like to reschedule\.$/, (_, name) => `${name} wil de wedstrijd verplaatsen.`],
  [/^Duration: (\d+) games \/ (\d+) days$/, (_, games, days) => `Duur: ${games} wedstrijden / ${days} dagen`],
  [/^Weekly Salary: (.+) STC \/ week$/, (_, salary) => `Weeksalaris: ${salary} STC / week`],
  [/^Signing Bonus: (.+) STC$/, (_, bonus) => `Tekenbonus: ${bonus} STC`],
  [/^The Board cannot accept (.+) STC\. The permitted maximum is (.+) STC per week\. Our current proposal remains available\.$/, (_, salary, maximum) => `Het bestuur kan ${salary} STC niet accepteren. Het toegestane maximum is ${maximum} STC per week. Ons huidige voorstel blijft beschikbaar.`],
];

function templateText(text) {
  const exact = inboxText(text, 'nl');
  if (exact !== text) return exact;
  // Icons are decoration, not part of a name or the template's meaning.
  const icon = text.match(/^([✅❌⚽🔄🏆📅⚠️]+\s*)(.+)$/u);
  if (icon) return icon[1] + templateText(icon[2]);
  for (const [pattern, render] of templates) {
    if (pattern.test(text)) return text.replace(pattern, render);
  }
  return text;
}

const labels = { 'Proposed date':'Voorgestelde datum', 'Prize money':'Prijzengeld', Trophy:'Trofee', 'Charged accounts':'Belaste accounts', Date:'Datum', 'Scheduling deadline':'Uiterste plandatum', Tournament:'Toernooi', Platform:'Platform', League:'Competitie', Region:'Regio', Division:'Divisie', Start:'Start', 'Published start':'Gepubliceerde start', 'Prize pool':'Prijzenpot', 'Admin note':'Toelichting van de beheerder', 'Trophy cabinet':'Trofeeënkast', Results:'Resultaten', Match:'Wedstrijd', 'Proposed kickoff':'Voorgestelde aftrap', Proposed:'Voorgesteld', 'Confirmed date':'Bevestigde datum', Deadline:'Deadline' };
const generatedTypes = /^(match_(invite|invite_response|result|dispute|scheduled|reminder|result_requested|completed|result_submitted|result_confirmed)|contract_(offer|accepted|rejected|terminated|expired|completed|update)|league_schedule|tournament_(registration|start|complete|announcement)|trial_request)$/;

function metadataOf(message) {
  try { return typeof message.metadata === 'string' ? JSON.parse(message.metadata) || {} : message.metadata || {}; } catch { return {}; }
}

function translateEnglishDate(text) {
  // Format the existing displayed time; do not reinterpret a wall-clock time in another zone.
  const date = text.match(/^(?:(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),? )?(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})(.*)$/);
  if (!date) return text;
  const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return `${date[1] ? ['maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag','zondag'][days.indexOf(date[1])] + ' ' : ''}${date[2]} ${['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'][months.indexOf(date[3])]} ${date[4]}${date[5].replace(' at ', ' om ')}`;
}

function translateLine(line) {
  if (!line.trim()) return line;
  const padding = line.match(/^\s*/)[0];
  const text = line.trim();
  const full = templateText(text);
  if (full !== text) return padding + full;
  const labelled = text.match(/^([^:]+):\s*(.*)$/);
  if (labelled && labels[labelled[1]]) return `${padding}${labels[labelled[1]]}: ${['Proposed date', 'Proposed kickoff', 'Proposed', 'Date', 'Start', 'Published start', 'Confirmed date', 'Scheduling deadline'].includes(labelled[1]) ? translateEnglishDate(labelled[2]) : labelled[2]}`;
  if (labelled && templateText(labelled[2]) !== labelled[2]) return `${padding}${labelled[1]}: ${templateText(labelled[2])}`;
  const date = translateEnglishDate(text);
  if (date !== text) return padding + date;
  // Translate only complete known generated sentences, never individual words in prose.
  const parts = line.split(/(?<=[.!?])(\s+)(?=[A-Z])/);
  for (let i = 0; i < parts.length; i += 2) {
    for (let end = parts.length - 1; end >= i; end -= 2) {
      const source = parts.slice(i, end + 1).join('');
      const translated = templateText(source.trim());
      if (translated !== source.trim()) {
        parts.splice(i, end - i + 1, source.match(/^\s*/)[0] + translated + source.match(/\s*$/)[0]);
        break;
      }
    }
  }
  return parts.join('');
}

export function localizeInboxMessage(message = {}, language = 'en') {
  if (language !== 'nl') return message;
  const generated = message.is_system === true || Number(message.is_system) === 1 || generatedTypes.test(message.message_type || '') || ['club_contract_proposal', 'trophy_award', 'club_dissolution', 'trial_request'].includes(message.related_entity_type);
  if (!generated) return message;
  const meta = metadataOf(message);
  const notes = [meta.note, meta.message, meta.reason, meta.offer_note, meta.counter_note].filter(value => typeof value === 'string' && value);
  let protectedNote = false;
  const storedBody = String(message.body || '');
  // Some existing system writers persisted literal \n separators. Decode only
  // that generated, fully escaped form; personal correspondence is never decoded.
  const sourceBody = !storedBody.includes('\n') && storedBody.includes('\\n\\n')
    ? storedBody.replaceAll('\\n', '\n') : storedBody;
  const withdrawalReason = String(message.subject || '').startsWith('Tournament withdrawal — ')
    ? sourceBody.split('\n\n')[2] : null;
  const body = sourceBody.split('\n').map(line => {
    // Free-form notes can span paragraphs; the remainder is deliberately preserved.
    if (/^(Note|Message|Reason|Explanation|Club note|Player note|Manager note):\s*/i.test(line)) {
      protectedNote = true;
      return line.replace(/^[^:]+:/, prefix => ({ 'Note:':'Opmerking:', 'Message:':'Bericht:', 'Reason:':'Reden:', 'Explanation:':'Toelichting:', 'Club note:':'Clubopmerking:', 'Player note:':'Spelersopmerking:', 'Manager note:':'Managersopmerking:' })[prefix] || prefix);
    }
    if (line === 'Please respond using the buttons below. You can accept the offer, send a counter-offer, or decline it.') protectedNote = false;
    if (protectedNote || (withdrawalReason && withdrawalReason.split('\n').includes(line)) || notes.some(note => note.includes(line.trim()) && line.trim())) return line;
    return translateLine(line);
  }).join('\n');
  return { ...message, subject: templateText(String(message.subject || '')), body };
}

export function inboxDate(value, language = 'en') {
  return profileDate(value, language, { dateStyle:'long', timeStyle:'short' });
}
