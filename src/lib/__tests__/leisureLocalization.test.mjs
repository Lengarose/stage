import test from 'node:test';
import assert from 'node:assert/strict';
import { leisureText } from '../leisureLocalization.js';
import { LIFESTYLE_PRESENTATION_DEFAULTS } from '../lifestylePresentation.js';
import { DISCORD_PRESENTATION_DEFAULTS } from '../discordPresentation.js';

test('Lifestyle and Discord stock hero descriptions translate, custom copy survives', () => {
  for (const config of [LIFESTYLE_PRESENTATION_DEFAULTS, DISCORD_PRESENTATION_DEFAULTS]) {
    assert.notEqual(leisureText(config.hero_description, 'nl'), config.hero_description);
    assert.equal(leisureText(config.hero_description, 'en'), config.hero_description);
  }
  assert.equal(leisureText('STAGE Captain’s custom collection', 'nl'), 'STAGE Captain’s custom collection');
  assert.equal(leisureText('THE STANDS', 'nl'), 'THE STANDS');
});
test('Names are interpolated after lookup and never translated as interface labels', () => {
  assert.equal(leisureText('{club}: #{position} · {played} played · {points} points', 'nl', {club:'Upcoming',position:3,played:12,points:21}), 'Upcoming: nr. 3 · 12 gespeeld · 21 punten');
  assert.equal(leisureText('{action}: {name}', 'nl', {action:leisureText('Purchased','nl'),name:'Cars'}), 'Gekocht: Cars');
  assert.equal(leisureText('{club} stream', 'en', {club:'Today United'}), 'Today United stream');
});
test('Prediction restrictions, wallet errors and asset durations translate without changing policy', () => {
  assert.equal(leisureText('Predictions are closed for this match.', 'nl'), 'Voorspellingen voor deze wedstrijd zijn gesloten.');
  assert.equal(leisureText('{days} days', 'nl', {days:14}), '14 dagen');
  assert.equal(leisureText('{percent}% of buy price', 'nl', {percent:60}), '60% van de aankoopprijs');
  assert.equal(leisureText('Your wallet could not be loaded. Please try again.', 'nl'), 'Je portemonnee kon niet worden geladen. Probeer het opnieuw.');
  assert.equal(leisureText('Predict the score', 'fr'), 'Predict the score');
});
