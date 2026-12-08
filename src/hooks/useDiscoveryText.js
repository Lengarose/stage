import { useTranslation } from './useTranslation';
import { discoveryText, discoveryCountry } from '@/lib/discoveryLocalization';
import { getCountryShortName, normalizeCountryCode } from '@/lib/countryDisplay';
export function useDiscoveryText() {
  const { language } = useTranslation();
  const text = (value, params) => discoveryText(value, language, params);
  text.country = (code, country) => discoveryCountry(normalizeCountryCode(code, country), getCountryShortName(code, country), language);
  text.number = (value, options = {}) => Number(value || 0).toLocaleString(language === 'nl' ? 'nl-NL' : 'en-GB', options);
  text.language = language;
  return text;
}
