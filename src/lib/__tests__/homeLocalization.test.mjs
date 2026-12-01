import test from 'node:test';
import assert from 'node:assert/strict';
import { localizeHomeContent, formatHomeDateTime, formatHomeRelativeTime, homeSystemLabel } from '../homeLocalization.js';
import { HOME_COPY, HOME_FAQ } from '../homePageCopy.js';
import { getCoreTranslations } from '../../translations/coreTranslations.js';

test('Dutch Home localizes Admin English copy and FAQs without changing images, URLs or source', () => {
  const record = {...HOME_COPY, hero_subtitle:'Podium',hero_image_url:'/uploads/home.png',hero_image_zoom:130,hero_cta_1_url:'/competitions',contact_email:'contact@example.test'};
  const faq = [{question:'English Admin question',answer:'English Admin answer'}];
  const localized = localizeHomeContent(record, faq, 'nl');
  assert.equal(localized.content.hero_subtitle,'STAGE');
  assert.equal(localized.content.section1_title,'Wat is STAGE?');
  assert.match(localized.content.hero_description,/Jouw voetbalverhaal/);
  assert.equal(localized.content.hero_image_url,record.hero_image_url);
  assert.equal(localized.content.hero_image_zoom,130);
  assert.equal(localized.content.hero_cta_1_url,record.hero_cta_1_url);
  assert.equal(localized.content.contact_email,record.contact_email);
  assert.equal(localized.faqItems.length,HOME_FAQ.length);
  assert.match(localized.faqItems[4].answer,/persoonlijk STAGE Plus/);
  assert.equal(record.hero_subtitle,'Podium');
  assert.equal(localizeHomeContent(record,faq,'en').faqItems,faq);
  assert.equal(localizeHomeContent(record,[],'en').faqItems,HOME_FAQ);
  assert.equal(localizeHomeContent(record,faq,'en').content.section1_text,HOME_COPY.section1_text);
});

test('Home formats Dutch dates and times, including future and invalid values', () => {
  const date = '2026-11-27T12:30:00';
  assert.match(formatHomeDateTime(date,'nl'),/27 nov.*12:30/);
  const now = new Date('2026-11-27T12:00:00Z').getTime();
  assert.equal(formatHomeRelativeTime('2026-11-27T10:00:00Z','nl',now),'2 uur geleden');
  assert.equal(formatHomeRelativeTime('2026-11-27T13:00:00Z','nl',now),'over 1 uur');
  assert.equal(formatHomeDateTime('invalid','nl'),'');
  assert.equal(formatHomeRelativeTime(null,'nl',now),'');
});

test('Home system labels translate while names and user copy remain intact', () => {
  const copy=getCoreTranslations('nl').commonPages;
  const t=key=>copy[key.replace('commonPages.','')];
  assert.equal(homeSystemLabel('completed',t),'Afgelopen');
  assert.equal(homeSystemLabel('group_stage',t),'Groepsfase');
  assert.equal(homeSystemLabel('signing',t),'Nieuwe aanwinst');
  assert.equal(homeSystemLabel('The Hooded FC',t),'The Hooded FC');
});
