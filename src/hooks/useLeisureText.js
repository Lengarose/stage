import { useTranslation } from './useTranslation';
import { leisureText } from '@/lib/leisureLocalization';

export function useLeisureText() {
  const { language } = useTranslation();
  const text = (value, params) => leisureText(value, language, params);
  text.language = language;
  text.locale = language === 'nl' ? 'nl-NL' : 'en-GB';
  return text;
}
