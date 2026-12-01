import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardNumber, dashboardDate, dashboardDuration, dashboardSystemLabel, dashboardProgress } from '../dashboardLocalization.js';
import { getCoreTranslations } from '../../translations/coreTranslations.js';

const translations = getCoreTranslations('nl').commonPages;
const t = (key, params = {}) => Object.entries(params).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), translations[key.split('.').at(-1)] || key);

test('Dutch dashboard formats dates, balances, decimals and tenure', () => {
  assert.equal(dashboardNumber(22000, 'nl'), '22.000');
  assert.equal(dashboardNumber(7.5, 'nl', 1), '7,5');
  assert.match(dashboardDate('2026-11-28T20:40:00', 'nl'), /za.*28 nov.*20:40/);
  assert.equal(dashboardDate('invalid', 'nl', 'Nog te bepalen'), 'Nog te bepalen');
  assert.equal(dashboardDate(null, 'nl', 'Nog te bepalen'), 'Nog te bepalen');
  assert.equal(dashboardDuration(45, t), '1mnd');
  assert.equal(dashboardDuration(400, t), '1jr 1mnd');
  assert.equal(dashboardDuration(null, t), '—');
});

test('Dutch dashboard translates generated progress without changing identities', () => {
  assert.equal(dashboardProgress('Group B · #2', t), 'Groep B · #2');
  assert.equal(dashboardProgress('Round 2/5', t), 'Ronde 2/5');
  assert.equal(dashboardProgress('12 pts · 6 played', t), '12 punten · 6 gespeeld');
  assert.equal(dashboardProgress('3 pts', t), '3 punten');
  assert.equal(dashboardProgress('Eliminated', t), 'Uitgeschakeld');
  assert.equal(dashboardSystemLabel('Squad Player', t), 'Selectiespeler');
  assert.equal(dashboardSystemLabel('The Hooded FC', t), 'The Hooded FC');
  assert.equal(dashboardProgress('STAGE Summer Cup', t), 'STAGE Summer Cup');
  assert.equal(t('commonPages.dashboardDrawShort'), 'G');
  assert.equal(t('commonPages.dashboardLossShort'), 'V');
  assert.equal(getCoreTranslations('en').commonPages.dashboardCommandCenter, 'Command Center');
});
