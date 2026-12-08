import test from 'node:test';
import assert from 'node:assert/strict';
import { SUPPORTED_LANGUAGES, DISPLAY_LANGUAGES, isSupportedLanguage, getLanguageMeta } from '../languages.js';
import { getCoreTranslations } from '../../translations/coreTranslations.js';
import { listLoadedPacks } from '../../translations/localePacks.js';

test('three languages are visible while five locales remain supported for later', () => {
  assert.deepEqual(SUPPORTED_LANGUAGES.map(item => item.value), ['en','fr','es','pt','nl']);
  assert.deepEqual(DISPLAY_LANGUAGES.map(item => item.value), ['en', 'fr', 'nl']);
  for (const code of ['it','de','ar','ja','ru','zh','ko','pl','tr','xx']) {
    assert.equal(isSupportedLanguage(code), false);
    assert.equal(getLanguageMeta(code).value, 'en');
    assert.equal(getCoreTranslations(code).commonPages.landHeroYour, getCoreTranslations('en').commonPages.landHeroYour);
  }
  assert.ok(listLoadedPacks().every(pack => isSupportedLanguage(pack.split('.')[0])));
});

test('landing brand remains STAGE in each language and Dutch explains current participation', () => {
  for (const {value} of SUPPORTED_LANGUAGES) assert.equal(getCoreTranslations(value).commonPages.landHeroStage, 'STAGE');
  const copy = getCoreTranslations('nl').commonPages;
  assert.match(copy.landV2GostBody, /reserveren geen toekomstige plaats/);
  assert.match(copy.landStep2Desc, /persoonlijk STAGE Plus/);
  assert.match(copy.landFeat5Desc, /zonder transfersom/);
});
