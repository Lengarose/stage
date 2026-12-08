import { updatesCopyNl } from '../translations/updatesCopyNl.js';
import { leisureText } from './leisureLocalization.js';
import { localizeInboxMessage } from './inboxLocalization.js';

export function updatesText(value, language = 'en', params = {}) {
  const template = language === 'nl' && Object.hasOwn(updatesCopyNl, value)
    ? updatesCopyNl[value] : leisureText(value, language);
  return String(template ?? '').replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(params, key) ? String(params[key]) : token);
}

export function updatesRelativeTime(value, language = 'en', now = Date.now()) {
  if (!value) return '';
  const at = new Date(value).getTime();
  if (!Number.isFinite(at)) return '';
  const minutes = Math.floor((now - at) / 60000);
  if (minutes < 1) return language === 'nl' ? 'zojuist' : 'just now';
  if (language === 'nl') {
    const relative = new Intl.RelativeTimeFormat('nl', { numeric: 'always' });
    if (minutes < 60) return relative.format(-minutes, 'minute');
    if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), 'hour');
    if (minutes < 10080) return relative.format(-Math.floor(minutes / 1440), 'day');
  } else {
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
    if (minutes < 10080) return `${Math.floor(minutes / 1440)}d ago`;
  }
  return new Date(at).toLocaleDateString(language === 'nl' ? 'nl-NL' : 'en-GB', { day: 'numeric', month: 'short' });
}

// Translate only system-generated notifications. Personal messages and Admin
// announcements remain the author's own words; IDs, links and read state survive.
export function localizeNotification(notification, language = 'en') {
  if (language !== 'nl' || !notification || /^(announcement|chat)$/.test(notification.type || '')) return notification;
  const message = localizeInboxMessage({ ...notification, subject: notification.title, is_system: true }, language);
  const title = String(message.subject || '').replace(/^(Result confirmed|New message|Match result|Match day vs)([: —]+)(.+)$/, (_, label, separator, value) => `${({'Result confirmed':'Uitslag bevestigd','New message':'Nieuw bericht','Match result':'Wedstrijduitslag','Match day vs':'Wedstrijddag tegen'})[label]}${separator}${value}`)
    .replace(/^(.+) confirmed the kickoff$/, (_, name) => `${name} heeft de aftrap bevestigd`);
  return { ...notification, title: updatesText(title, language), body: notification.type === 'message' ? notification.body : updatesText(message.body, language) };
}

const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
function newsKickoff(value) {
  // The server already rendered this in the user's zone. Translate calendar
  // words without parsing the wall-clock string or shifting the kickoff.
  return value.replace(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g, day => ['maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag','zondag'][days.indexOf(day)])
    .replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g, month => ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'][months.indexOf(month)])
    .replace(/ at /g, ' om ');
}

export function localizeNewsStory(story, language = 'en') {
  if (language !== 'nl' || !story) return story;
  let { title, body } = story;
  // Stored kickoff articles predate synthetic feed IDs. Match the complete
  // generated template and title together; never translate arbitrary editorial prose.
  if (story.kind === 'tournament' && story.tournament_id) {
    const kickoff = String(body || '').match(/^(.+) has kicked off with (\d+) participating (clubs|players)(?: from (\d+) countr(?:y|ies)( \([A-Z, ]+\))?)?\.(?: The cup on the line is (.+?)\.)? The field is set and the first round is live\.$/);
    if (kickoff && title === `${kickoff[1]} is underway`) {
      const [, name, entries, who, countries, codes, trophy] = kickoff;
      title = `${name} is begonnen`;
      body = `${name} is begonnen met ${entries} deelnemende ${who === 'clubs' ? 'clubs' : 'spelers'}${countries ? ` uit ${countries} ${countries === '1' ? 'land' : 'landen'}${codes || ''}` : ''}.${trophy ? ` De inzet is de ${trophy}.` : ''} Het deelnemersveld is compleet en de eerste ronde is begonnen.`;
    }
  }
  // Synthetic projection IDs distinguish generated news from authored articles.
  if (String(story.id).startsWith('match:')) {
    if (body === 'The result is confirmed. Open the match for the final score and recorded performance.') body = 'De uitslag is bevestigd. Open de wedstrijd voor de eindstand en geregistreerde prestaties.';
    else body = String(body || '').replace(/^Your next match is on the calendar\. Kickoff: (.+)\. Open GameDay to prepare your squad and review match details\.$/, (_, kickoff) => `Je volgende wedstrijd staat op de kalender. Aftrap: ${newsKickoff(kickoff)}. Open GameDay om je selectie voor te bereiden en de wedstrijdgegevens te bekijken.`);
  } else if (String(story.id).startsWith('signing:')) {
    title = String(title || '').replace(/^(.+) signed for (.+)$/, (_, player, club) => `${player} tekent bij ${club}`);
    body = String(body || '').replace(/^(.+) welcomed (.+) to the squad\. Explore their player and club profiles\. Contract terms remain private\.$/, (_, club, player) => `${club} verwelkomt ${player} in de selectie. Bekijk het spelers- en clubprofiel. Contractvoorwaarden blijven privé.`);
  } else if (String(story.id).startsWith('edition:')) {
    const status = String(title || '').match(/^(.*) · (registration|active|completed|in progress|season update)$/);
    title = String(title || '').replace(/^(.+) wins (.+)$/, (_, club, league) => `${club} wint ${league === 'the season' ? 'het seizoen' : league}`);
    if (status) title = `${status[1]} · ${updatesText(status[2], language)}`;
    body = String(body || '').replace(/^Follow the actual season, fixtures, standings and rewards\.(?: Season (\d+)\.)?$/, (_, season) => `Volg het huidige seizoen, de wedstrijden, standen en beloningen.${season ? ` Seizoen ${season}.` : ''}`);
  }
  return { ...story, title, body };
}
