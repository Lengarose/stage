import LANGUAGE_CATALOG from "../../server/src/constants/languages.json" with { type: "json" };

/** Active locales only — used by translation system & legacy selects. */
export const SUPPORTED_LANGUAGES = LANGUAGE_CATALOG.filter((item) => item.enabled);

/** Temporarily hidden locales retain their translations and saved preferences. */
export const DISPLAY_LANGUAGES = SUPPORTED_LANGUAGES.filter((item) => item.visible !== false);

export const DEFAULT_LANGUAGE = "en";

export function isSupportedLanguage(language) {
  return SUPPORTED_LANGUAGES.some((item) => item.value === language);
}

export function getLanguageMeta(code) {
  return LANGUAGE_CATALOG.find((item) => item.value === code) || SUPPORTED_LANGUAGES[0];
}
