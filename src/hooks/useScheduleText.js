import { useTranslation } from './useTranslation';
import { scheduleText } from '@/lib/scheduleLocalization';
export function useScheduleText() {
  const { language } = useTranslation();
  return (value, params) => scheduleText(value, language, params);
}
