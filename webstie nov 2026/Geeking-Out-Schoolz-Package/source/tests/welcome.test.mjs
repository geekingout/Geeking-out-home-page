import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowWelcome } from '../src/welcome-rules.js';

test('a first visit to the studio shows the welcome', () => {
  assert.equal(shouldShowWelcome({ pathname: '/studio/', hash: '', search: '', remembered: null }), true);
});

test('a visitor who already chose is not asked again', () => {
  assert.equal(shouldShowWelcome({ pathname: '/', remembered: '2026-12-01' }), false);
});

test('deep links open their page, not the welcome', () => {
  assert.equal(shouldShowWelcome({ pathname: '/services/' }), false);
  assert.equal(shouldShowWelcome({ pathname: '/studio/', hash: '#menu' }), false);
  assert.equal(shouldShowWelcome({ pathname: '/contact/' }), false);
});

test('a tour link goes straight to the tour', () => {
  assert.equal(shouldShowWelcome({ pathname: '/', search: '?tour=1' }), false);
});

test('?welcome=1 brings the card back for a returning visitor', () => {
  assert.equal(shouldShowWelcome({ pathname: '/', search: '?welcome=1', remembered: '2026-12-01' }), true);
});
