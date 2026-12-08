import { useTranslation } from './useTranslation';
import { gameDayText } from '@/lib/gameDayLocalization';
import { scheduleDate } from '@/lib/scheduleLocalization';
export function useGameDayText() {
  const { language } = useTranslation();
  const text = (value, params) => gameDayText(value, language, params);
  text.date = (value, options) => scheduleDate(value, language, options);
  text.language = language;
  return text;
}
