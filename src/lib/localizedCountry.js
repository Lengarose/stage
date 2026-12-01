// Stored country values remain stable; only the dropdown label is localized.
const homeNations = {
  en: { ENG: 'England', SCO: 'Scotland', WAL: 'Wales', NIR: 'Northern Ireland' },
  nl: { ENG: 'Engeland', SCO: 'Schotland', WAL: 'Wales', NIR: 'Noord-Ierland' },
  fr: { ENG: 'Angleterre', SCO: 'Écosse', WAL: 'Pays de Galles', NIR: 'Irlande du Nord' },
  es: { ENG: 'Inglaterra', SCO: 'Escocia', WAL: 'Gales', NIR: 'Irlanda del Norte' },
  pt: { ENG: 'Inglaterra', SCO: 'Escócia', WAL: 'País de Gales', NIR: 'Irlanda do Norte' },
};
export function localizedCountry(country, language = 'en') {
  const { code, name } = country;
  if (language === 'en') return name;
  const flag = name.match(/^\S+\s/u)?.[0] || '';
  if (homeNations[language]?.[code]) return flag + homeNations[language][code];
  if (!/^[A-Z]{2}$/.test(code)) return name;
  try {
    return flag + (new Intl.DisplayNames([language], { type: 'region' }).of(code) || name);
  } catch {
    return name;
  }
}
