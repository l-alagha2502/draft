import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCTS,
  PRINCIPLES,
  getProductByPath,
  normalizePathname,
} from '../data/draftContent';
import {
  getNextTheme,
  isTheme,
  resolveInitialTheme,
} from './theme';
import { isNavbarScrolled } from './scroll';

test('resolveInitialTheme honors valid stored preference over system preference', () => {
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme('dark', false), 'dark');
});

test('resolveInitialTheme falls back to system preference when stored value is missing or invalid', () => {
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
  assert.equal(resolveInitialTheme('sepia', true), 'dark');
  assert.equal(resolveInitialTheme('', false), 'light');
});

test('getNextTheme toggles cleanly between light and dark', () => {
  assert.equal(getNextTheme('light'), 'dark');
  assert.equal(getNextTheme('dark'), 'light');
  assert.equal(isTheme('light'), true);
  assert.equal(isTheme('dark'), true);
  assert.equal(isTheme('auto'), false);
});

test('PRODUCTS defines exact three Draft tools with expected destinations', () => {
  assert.equal(PRODUCTS.length, 3);
  assert.deepEqual(
    PRODUCTS.map((p) => p.href),
    [
      'https://draft.vastx.app/ft',
      'https://draft.vastx.app/et',
      'https://draft.vastx.app/notebook',
    ],
  );
  assert.equal(PRODUCTS[0].shortName, 'FT');
  assert.equal(
    PRODUCTS[0].description,
    'A timer tool designed to help you get things done, focus on your work and build better working habits too.',
  );
  assert.equal(PRODUCTS[1].shortName, 'ET');
  assert.equal(PRODUCTS[2].shortName, 'Notebook');
});

test('PRINCIPLES defines Free, Private, and Offline pillars', () => {
  assert.deepEqual(
    PRINCIPLES.map((p) => p.id),
    ['free', 'private', 'offline'],
  );
});

test('getProductByPath resolves tool routes and ignores trailing slashes', () => {
  assert.equal(normalizePathname('/ft/'), '/ft');
  assert.equal(normalizePathname('/'), '/');
  assert.equal(getProductByPath('/ft')?.shortName, 'FT');
  assert.equal(getProductByPath('/et/')?.shortName, 'ET');
  assert.equal(getProductByPath('/notebook')?.shortName, 'Notebook');
  assert.equal(getProductByPath('/unknown'), undefined);
});

test('isNavbarScrolled activates only after crossing scroll threshold', () => {
  assert.equal(isNavbarScrolled(0), false);
  assert.equal(isNavbarScrolled(12), false);
  assert.equal(isNavbarScrolled(13), true);
  assert.equal(isNavbarScrolled(Number.NaN), false);
});
