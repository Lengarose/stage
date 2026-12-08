import { formatSideClaim } from "./gameDayResultFlow.js";
import { gameDayCopyNl } from '../translations/gameDayCopyNl.js';
import { scheduleText } from './scheduleLocalization.js';
import { profileText } from './profileLocalization.js';

// Look up complete UI templates before inserting names or other user-owned content.
export function gameDayText(value, language = 'en', params = {}) {
  let template = language === 'nl' ? (Object.hasOwn(gameDayCopyNl, value) ? gameDayCopyNl[value] : profileText(scheduleText(value, language), language)) : value;
  if (language === 'nl' && typeof value === 'string') {
    const goalQuota = value.match(/^Add exactly (\d+) goal events? for your club \(currently (\d+)\)\.$/);
    if (goalQuota) template = `Voeg precies ${goalQuota[1]} doelpunt${goalQuota[1] === '1' ? '' : 'en'} voor je club toe (nu ${goalQuota[2]}).`;
  }
  return String(template ?? '').replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(params, key) ? String(params[key]) : token);
}

// Domain score orientation stays canonical; only its explanatory labels change.
export function localizedSideClaim(submission, side, language = 'en') {
  const claim = formatSideClaim(submission, side);
  return language === 'nl' ? claim.replace(/Home/g, 'Thuis').replace(/Away/g, 'Uit') : claim;
}
