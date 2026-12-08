import { useTranslation } from './useTranslation';
import { competitionText, competitionLabel, competitionPathwayText } from '@/lib/competitionLocalization';
import { scheduleDate } from '@/lib/scheduleLocalization';
export function useCompetitionText() {
  const { language } = useTranslation();
  const text = (value, params) => competitionText(value, language, params);
  text.pathway = path => competitionPathwayText(path, language);
  text.label = value => competitionLabel(value, language);
  text.date = (value, options) => scheduleDate(value, language, options);
  text.number = (value, options = {}) => Number(value || 0).toLocaleString(language === 'nl' ? 'nl-NL' : 'en-GB', options);
  text.language = language;
  return text;
}
