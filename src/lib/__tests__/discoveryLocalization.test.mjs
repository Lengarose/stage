import test from 'node:test';
import assert from 'node:assert/strict';
import { discoveryText, discoveryCountry } from '../discoveryLocalization.js';
import { formatWindowDeadline } from '../transferWindowDeadline.js';

test('Dutch summaries interpolate values after translation without translating identity names', () => {
  assert.equal(discoveryText('Contract ends in {v0} days', 'nl', {v0: 12}), 'Contract eindigt over 12 dagen');
  assert.equal(discoveryText('STAGE Captain United', 'nl'), 'STAGE Captain United');
  assert.equal(discoveryText('Page {page} of {pages}', 'nl', {page: 2, pages: 4}), 'Pagina 2 van 4');
  assert.equal(discoveryText('Search {v0}', 'nl', {v0: 'STAGE Captain'}), 'STAGE Captain zoeken');
  assert.equal(discoveryText('{wins}W {draws}D {losses}L', 'nl', {wins: 5,draws: 2,losses: 1}), '5W 2G 1V');
});
test('English copy and interpolation are retained when Dutch is not selected', () => {
  assert.equal(discoveryText('Contract ends in {v0} days','en',{v0:12}), 'Contract ends in 12 days');
  assert.equal(discoveryText('How rankings work','en'), 'How rankings work');
  assert.equal(discoveryText('STAGE Directory','nl'), 'STAGE Directory');
});
test('country labels localize without changing codes or fallback names', () => {
  assert.equal(discoveryCountry('BE','Belgium','nl'), 'België');
  assert.equal(discoveryCountry('ENG','England','nl'), 'Engeland');
  assert.equal(discoveryCountry('BE','Belgium','en'), 'Belgium');
  assert.equal(discoveryCountry('invalid','My region','nl'), 'My region');
});
test('Dutch deadline formatting preserves the same global closing moment', () => {
  const deadline='2026-12-20T23:00:00Z';
  const brussels=formatWindowDeadline(deadline,'Europe/Brussels','nl');
  const newYork=formatWindowDeadline(deadline,'America/New_York','nl');
  assert.match(brussels,/21 dec 2026/);
  assert.match(brussels,/00:00/);
  assert.match(newYork,/20 dec 2026/);
  assert.match(newYork,/18:00/);
  assert.equal(formatWindowDeadline('invalid','Europe/Brussels','nl'),null);
});

test('the saved legacy Transfer Room introduction translates without changing custom copy', () => {
  const saved = 'Discover free agents, explore players approaching the end of their contracts, and find the right signing for your club. Review a profile, compare performances and start a conversation with an offer.';
  assert.equal(discoveryText(saved, 'nl'), 'Ontdek vrije spelers en spelers met een aflopend contract. Vind de juiste aanwinst voor je club, bekijk profielen, vergelijk prestaties en begin het gesprek met een aanbod.');
  assert.equal(discoveryText(saved, 'en'), saved);
  assert.equal(discoveryText('Our club recruitment desk: meet STAGE Captain.', 'nl'), 'Our club recruitment desk: meet STAGE Captain.');
});
