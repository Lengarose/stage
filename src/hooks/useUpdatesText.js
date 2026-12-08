import { useTranslation } from './useTranslation';
import { updatesText, updatesRelativeTime } from '@/lib/updatesLocalization';

export function useUpdatesText() {
  const { language } = useTranslation();
  const text = (value, params) => updatesText(value, language, params);
  text.language = language;
  text.locale = language === 'nl' ? 'nl-NL' : 'en-GB';
  text.relative = value => updatesRelativeTime(value, language);
  return text;
}
