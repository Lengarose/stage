import { discoveryCopyNl } from '../translations/discoveryCopyNl.js';
import { competitionText } from './competitionLocalization.js';

// Translate complete system templates before inserting names or values.
export function discoveryText(value, language = 'en', params = {}) {
  const template = language === 'nl' && Object.hasOwn(discoveryCopyNl, value)
    ? discoveryCopyNl[value] : competitionText(value, language);
  return String(template ?? '').replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(params, key) ? String(params[key]) : token);
}

export function discoveryCountry(code, fallback, language = 'en') {
  if (language !== 'nl' || !code) return fallback;
  const special = { ENG: 'Engeland', SCO: 'Schotland', WAL: 'Wales', NIR: 'Noord-Ierland' };
  if (special[code]) return special[code];
  try { return new Intl.DisplayNames(['nl'], { type: 'region' }).of(code) || fallback; }
  catch { return fallback; }
}
