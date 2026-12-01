import assert from 'node:assert/strict';
import test from 'node:test';
import {getCoreTranslations} from '../../translations/coreTranslations.js';
import {getTutorialSteps} from '../tutorialSteps.js';

test('Dutch setup resolves auth, Board and image-editor copy without English fallbacks', () => {
  const nl = getCoreTranslations('nl');
  assert.equal(nl.auth.signIn, 'Inloggen');
  assert.equal(nl.auth.resetTitle, 'Wachtwoord herstellen');
  assert.equal(nl.commonPages.obStepClubSetup, 'Club aanmaken');
  assert.match(nl.commonPages.obFounderWagesDesc, /Club Board/);
  assert.match(nl.commonPages.obPresidentContractDuration, /12 weken/);
  assert.equal(nl.commonPages.playerFrameParallelogram, 'Parallellogram');
  assert.equal(nl.commonPages.imageSave, 'Opslaan');
  assert.equal(nl.tutorial.heading, 'Zo werkt STAGE');
  assert.equal(nl.commonPages.landHeroStage, 'STAGE');
  assert.equal(getCoreTranslations('en').auth.signIn, 'Sign In');
});

test('both Dutch tutorial paths preserve progression, participation and compensation rules', () => {
  for (const role of ['player', 'both']) {
    const steps = getTutorialSteps(role, 'nl');
    assert.equal(steps.length, getTutorialSteps(role).length);
    assert.ok(steps.every(s => s.points.length <= 3 && s.description.length < 240));
    const copy = JSON.stringify(steps);
    for (const rule of ['niveau 1', '0 XP', '100 XP', 'ANY', 'GOST', 'Club Board']) {
      if (rule === 'Club Board' && role === 'player') continue;
      assert.ok(copy.includes(rule), rule);
    }
    assert.doesNotMatch(copy, /president|voorzitter|Podium|Find it in|Your path/);
  }
  assert.match(JSON.stringify(getTutorialSteps('both', 'nl')), /12 weken/);
  assert.equal(getTutorialSteps('manager', 'nl')[0].title, 'Je club en je rollen');
});

import {localizedCountry} from '../localizedCountry.js';
import {COUNTRIES} from '../countries.js';
test('all country labels, including FIFA home nations, work in the five languages', () => {
  for (const language of ['en','nl','fr','es','pt']) {
    for (const country of COUNTRIES) assert.ok(localizedCountry(country, language));
  }
  assert.match(localizedCountry(COUNTRIES.find(c => c.code === 'ENG'), 'nl'), /Engeland/);
  assert.match(localizedCountry(COUNTRIES.find(c => c.code === 'BE'), 'nl'), /België/);
});
