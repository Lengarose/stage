import { leisureCopyNl } from '../translations/leisureCopyNl.js';
import { discoveryText } from './discoveryLocalization.js';

// Only known system copy is translated; names and custom editorial text survive.
export function leisureText(value, language = 'en', params = {}) {
  const template = language === 'nl' && Object.hasOwn(leisureCopyNl, value)
    ? leisureCopyNl[value] : discoveryText(value, language);
  return String(template ?? '').replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(params, key) ? String(params[key]) : token);
}
