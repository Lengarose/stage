import { competitionCopyNl } from '../translations/competitionCopyNl.js';
import { gameDayText } from './gameDayLocalization.js';

// Translate complete system templates before interpolating user-owned names.
export function competitionText(value, language = 'en', params = {}) {
  const template = language === 'nl' && Object.hasOwn(competitionCopyNl, value)
    ? competitionCopyNl[value] : gameDayText(value, language);
  return String(template ?? '').replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(params, key) ? String(params[key]) : token);
}

// Generated edition/round labels have stable numeric structure; IDs stay untouched.
export function competitionLabel(value, language = 'en') {
  if (language !== 'nl' || typeof value !== 'string') return competitionText(value, language);
  if (Object.hasOwn(competitionCopyNl, value)) return competitionCopyNl[value];
  return value
    .replace(/\bSeason (\d+)\b/g, 'Seizoen $1')
    .replace(/\bSeries (\d+)\b/g, 'Reeks $1')
    .replace(/\bGroup ([A-Z]|\d+)\b/g, 'Groep $1')
    .replace(/\bMatchday (\d+)\b/g, 'Speeldag $1')
    .replace(/\bRound of (\d+)\b/g, 'Laatste $1')
    .replace(/\bRound (\d+)\b/g, 'Ronde $1')
    .replace(/\bLeg (\d+)\b/g, 'Wedstrijd $1')
    .replace(/\bDecider (\d+)\b/g, 'Beslissingswedstrijd $1')
    .replace(/^(Group stage|League phase|Quarterfinal|Semifinal|Qualification playoff)(?= · )/, word => competitionText(word, language));
}

// Only the known pathway sentences are templates; captured club names stay verbatim.
export function competitionPathwayText(path, language = 'en') {
  const value = path?.text;
  if (language !== 'nl' || !value) return competitionText(value, language);
  for (const suffix of [': no applicable regional season is available.', ': regional placement needs review before a pathway can be shown.']) {
    if (value.endsWith(suffix)) return competitionText('{club}' + suffix, language, {club: value.slice(0, -suffix.length)});
  }
  if (value.startsWith('Confirmed qualification: ') && value.endsWith('.')) {
    return competitionText('Confirmed qualification: {competition}.', language, {competition: value.slice(25, -1)});
  }
  if (path.destination && path.position) {
    return competitionText('{kind}: {position}. {competition} pathway; qualification not yet confirmed.', language, {
      kind: competitionText(path.final ? 'Final position' : 'Provisional position', language),
      position: path.position, competition: path.destination,
    });
  }
  return competitionText(value, language);
}
