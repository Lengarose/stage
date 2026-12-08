import { settingsCopyNl } from '../translations/settingsCopyNl.js';
import { updatesText } from './updatesLocalization.js';

export function settingsText(value, language = 'en') {
  if (language === 'nl' && Object.hasOwn(settingsCopyNl, value)) return settingsCopyNl[value];
  return updatesText(value, language);
}
