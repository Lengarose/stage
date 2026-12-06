import { PROFILE_COPY_NL } from '../translations/profileCopyNl.js';

export function profileText(value, language = 'en') {
  if (language !== 'nl' || typeof value !== 'string') return value;
  if (Object.hasOwn(PROFILE_COPY_NL, value)) return PROFILE_COPY_NL[value];
  const copies = value.match(/^(\d+) copies available\.$/);
  if (copies) return `${copies[1]} exemplaren beschikbaar.`;
  const season = value.match(/^(Current|Next) published season — ends (\d{4}-\d{2}-\d{2})$/);
  if (season) return `${season[1] === 'Current' ? 'Huidige' : 'Volgende'} gepubliceerde seizoen — eindigt op ${profileDate(season[2], language)}`;
  const position = value.match(/^Match or improve the previous final position \((\d+)\)$/);
  if (position) return `Evenaar of verbeter de vorige eindpositie (${position[1]})`;
  const review = value.match(/^Our combined official review is (\w+)\. We propose these future terms; this is not an automatic raise\.$/);
  if (review) return `Onze gezamenlijke officiële beoordeling is ${profileText(review[1], language)}. We stellen deze toekomstige voorwaarden voor; dit is geen automatische salarisverhoging.`;
  return value;
}

export function profileDate(value, language = 'en', options = { dateStyle: 'medium' }) {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return profileText('TBD', language);
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language, options).format(date);
}

export function profileNumber(value, language = 'en', digits = 0) {
  return new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(Number(value) || 0);
}
