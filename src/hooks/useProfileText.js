import { useTranslation } from './useTranslation';
import { profileText, profileDate, profileNumber } from '@/lib/profileLocalization';
import { localizedCountry } from '@/lib/localizedCountry';
import { COUNTRIES } from '@/lib/countries';

// Translate known system copy only. Callers must never pass user-written content.
export function useProfileText() {
  const { language } = useTranslation();
  const pt = (value) => profileText(value, language);
  pt.date = (value, options) => profileDate(value, language, options);
  pt.number = (value, digits) => profileNumber(value, language, digits);
  pt.country = (code, name) => {
    const country = COUNTRIES.find(country => country.code === code || country.code === name || country.name === name || country.name.replace(/^\S+\s/u, '') === name);
    if (country) return localizedCountry(country, language).replace(/^\p{Regional_Indicator}{2}\s*/u, '');
    return name || code || '—';
  };
  return pt;
}
