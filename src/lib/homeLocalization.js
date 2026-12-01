import { HOME_FAQ } from './homePageCopy.js';

// Admin copy is authored in English. Localized defaults change the presentation,
// never the saved artwork, links, contact address, or editorial source.
const DUTCH_COPY = {
  hero_title: 'Welkom bij',
  hero_description: 'Jouw voetbalverhaal begint hier. Speel voor een club, leid je team als Manager en maak van wedstrijdavonden een seizoen om nooit te vergeten.',
  hero_cta_1_label: 'Competities',
  hero_cta_2_label: 'GameDay',
  hero_cta_3_label: 'Lifestyle',
  section1_title: 'Wat is STAGE?',
  section1_text: 'Jouw spel. Jouw club. Jouw verhaal. STAGE geeft structuur aan je virtuele voetbalwereld: clubselecties, echte contractafspraken, geplande wedstrijden, klassementen en trofeeën voor je prijzenkast. Speel op je console of pc en breng de uitslag terug naar STAGE. Hier wordt een wedstrijdavond het begin van een carrière.',
  section2_title: 'Hoe doe ik mee?',
  section2_text: 'Maak je spelersprofiel aan, sluit je aan bij een club of richt er zelf een op als Manager. De Club Board regelt jouw eigen overeenkomsten; Managers bieden contracten aan hun spelers aan. Kies een toernooi of een gepubliceerd regionaal seizoen, accepteer de regels en het speelschema en ga naar GameDay. Selecteer je spelers, speel de wedstrijd en dien samen met je tegenstander de uitslag in.',
  section3_title: 'Waar speel ik voor?',
  section3_text: 'Strijd om leaguetitels, Regional Cups en toernooitrofeeën. Bevestigde wedstrijden in de officiële Regional League, Regional Cup en GOST leveren Card XP op voor spelers die daadwerkelijk hebben meegespeeld. Volg je statistieken, verzamel toegekende trofeeën en vul je prijzenkast. GOST gaat open zodra deelname en kwalificatie zijn aangekondigd. Regionale resultaten reserveren geen toekomstige plaats.',
  footer_tagline: 'Jouw spel. Jouw club. Jouw volgende hoofdstuk.',
};
const DUTCH_FAQ = [
  { question: 'Hoe word ik lid van STAGE?', answer: 'Maak je account en spelersprofiel aan. Sluit je met een contract aan bij een club, of richt een club op en word Manager. Je kunt spelen en managen met één account. Bekijk de gepubliceerde competities en kies je volgende uitdaging.' },
  { question: 'Voor welke game is STAGE bedoeld?', answer: 'STAGE is er voor spelers van EA SPORTS FC en Clubs. Je speelt de wedstrijden in de game; STAGE regelt de selecties, planning, uitslagen en het competitieverhaal. Controleer vóór deelname de platform- en crossplayregels van het evenement.' },
  { question: 'Hoe werken leagues en competities?', answer: 'Regionale seizoenen hebben geplande leaguewedstrijden, promotiestrijd en een Regional Cup. Toernooien volgen hun gepubliceerde format en regels. Lees en accepteer het speelschema vóór deelname; de Manager schrijft de club in. GOST blijft gesloten totdat de opening en kwalificatieregels zijn aangekondigd.' },
  { question: 'Wat zijn STC en credits?', answer: 'STC is de valuta binnen de app voor onder meer clubsalarissen, competitiebeloningen en Lifestyle-aankopen. Credits staan daar los van en worden gebruikt voor bepaalde inschrijvingen en andere gepubliceerde kosten. Beide zijn iets anders dan Card XP. Credits kopen verhoogt je Card Level niet.' },
  { question: 'Kan ik STAGE gratis gebruiken?', answer: 'Je kunt gratis een account aanmaken en STAGE ontdekken. Voor officiële deelname aan de Regional League, Regional Cup en GOST is een persoonlijk STAGE Plus-abonnement nodig: het abonnement van een Manager geldt niet voor de hele selectie. Ook toernooien maken en andere premiumfuncties vereisen Plus. Bekijk de Store voor de actuele abonnementen, credittoelagen en deelnamekosten.' },
];

export function localizeHomeContent(record, faqItems, language) {
  return {
    content: { ...record, ...(language === 'nl' ? DUTCH_COPY : {}), hero_subtitle: 'STAGE' },
    faqItems: language === 'nl' ? DUTCH_FAQ : (faqItems?.length ? faqItems : HOME_FAQ),
  };
}

export function formatHomeDateTime(value, language = 'en') {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  const locale = language === 'en' ? 'en-GB' : language;
  return `${date.toLocaleDateString(locale, {day:'2-digit',month:'short'})} · ${date.toLocaleTimeString(locale, {hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}`;
}

export function formatHomeRelativeTime(value, language = 'en', now = Date.now()) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  const seconds = (date.getTime() - now) / 1000;
  const formatter = new Intl.RelativeTimeFormat(language, {numeric:'auto'});
  if (Math.abs(seconds) < 60) return formatter.format(0, 'second');
  const [divisor, unit] = Math.abs(seconds) < 3600 ? [60,'minute'] : Math.abs(seconds) < 86400 ? [3600,'hour'] : [86400,'day'];
  return formatter.format(Math.trunc(seconds / divisor), unit);
}

// Only translate known system labels. Club names and user-authored titles stay intact.
const HOME_LABEL_KEYS = {
  open:'homeStatusOpen', registration:'homeStatusOpen', live:'homeStatusLive',
  league_phase:'homeStatusLive', in_progress:'homeStatusLive', group_stage:'homeFormatGroups',
  playoffs:'homeStatusPlayoffs', knockout:'homeFormatKnockout', completed:'homeStatusCompleted',
  cancelled:'homeStatusCancelled', draft:'homeStatusDraft', scheduled:'homeStatusScheduled',
  league:'homeFormatLeague', swiss:'homeFormatSwiss', swiss_ucl:'homeFormatSwiss',
  player:'homeTypePlayer', club:'homeTypeClub', club_tournament:'homeTypeClub', player_tournament:'homeTypePlayer',
  general:'homeNewsGeneral', news:'homeNewsGeneral', update:'homeNewsUpdate', platform_update:'homeNewsUpdate',
  signing:'homeNewsSigning', transfer:'homeNewsSigning', match_preview:'homeNewsPreview', match_result:'homeNewsResult',
  tournament:'homeTournaments', regional_league:'homeNewsRegional', regional_cup:'homeNewsCup', gost:'homeNewsGost',
};
export function homeSystemLabel(value, t) {
  const key = HOME_LABEL_KEYS[String(value || '').toLowerCase().replaceAll(' ', '_')];
  return key ? t(`commonPages.${key}`) : String(value || '').replaceAll('_', ' ');
}
