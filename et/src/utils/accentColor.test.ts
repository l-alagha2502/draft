import test from 'node:test';
import assert from 'node:assert/strict';
import { getAccentTokens, getContrastForeground, normalizeHexColor } from './accentColor';

test('normalizeHexColor validates and expands shorthand hex codes', () => {
  assert.equal(normalizeHexColor('#2563EB'), '#2563eb');
  assert.equal(normalizeHexColor('#0af'), '#00aaff');
  assert.equal(normalizeHexColor('invalid'), null);
});

test('getContrastForeground selects readable text for dark and bright backgrounds', () => {
  assert.equal(getContrastForeground('#18181b'), '#ffffff');
  assert.equal(getContrastForeground('#2563eb'), '#ffffff');
  assert.equal(getContrastForeground('#facc15'), '#09090b');
  assert.equal(getContrastForeground('#f4f4f5'), '#09090b');
});

test('getAccentTokens computes preset and custom tokens for light and dark themes', () => {
  const blueLight = getAccentTokens('blue', undefined, 'light');
  assert.equal(blueLight.accent, '#2563eb');

  const customDark = getAccentTokens('custom', '#0f766e', 'dark');
  assert.equal(customDark.accent, '#0f766e');
  assert.equal(customDark.accentFg, '#ffffff');
  assert.ok(customDark.accentSubtle.startsWith('rgba('));
  assert.notEqual(customDark.accentSubtleFg, '#0f766e');
});
