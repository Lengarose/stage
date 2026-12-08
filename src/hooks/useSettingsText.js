import { useTranslation } from './useTranslation';
import { settingsText } from '../lib/settingsLocalization';

export function useSettingsText() {
  const { language } = useTranslation();
  return value => settingsText(value, language);
}
