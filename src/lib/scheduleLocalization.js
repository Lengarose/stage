import { scheduleCopyNl } from '../translations/scheduleCopyNl.js';

// Translate UI templates, never interpolate user names before looking up the copy.
export function scheduleText(value, language = 'en', params = {}) {
  const template = language === 'nl' ? scheduleCopyNl[value] ?? value : value;
  return String(template ?? '').replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(params, key) ? String(params[key]) : token);
}
export function scheduleDate(value, language = 'en', options = { dateStyle: 'full', timeStyle: 'short' }) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language, options).format(date);
}
