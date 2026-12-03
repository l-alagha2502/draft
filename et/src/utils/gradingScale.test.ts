import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPresetScale,
  findGradeEntry,
  mapPercentToGradeEntry,
  moveGradeEntry,
  validateGradingScale,
} from './gradingScale';

test('all built-in grading scale presets validate cleanly', () => {
  for (const presetId of ['4.0-us', '5.0', '10.0', 'custom'] as const) {
    const scale = createPresetScale(presetId);
    const result = validateGradingScale(scale);
    assert.equal(result.valid, true, `${presetId} failed: ${result.errors.join('; ')}`);
  }
});

test('validateGradingScale rejects grade points above max GPA', () => {
  const scale = createPresetScale('4.0-us');
  scale.entries[0].gradePoints = 4.5;
  const res = validateGradingScale(scale);
  assert.equal(res.valid, false);
  assert.ok(res.entryErrors[scale.entries[0].id]);
});

test('validateGradingScale rejects overlapping and invalid percentage ranges', () => {
  const scale = createPresetScale('custom');
  // Overlap: A is 90-100, B is 85-92
  scale.entries[1].maxPercent = 92;
  const overlap = validateGradingScale(scale);
  assert.equal(overlap.valid, false);
  assert.ok(overlap.entryErrors[scale.entries[0].id]);
  assert.ok(overlap.entryErrors[scale.entries[1].id]);

  // Inverted range: min > max
  const scale2 = createPresetScale('custom');
  scale2.entries[0].minPercent = 95;
  scale2.entries[0].maxPercent = 90;
  const inverted = validateGradingScale(scale2);
  assert.equal(inverted.valid, false);
  assert.ok(inverted.entryErrors[scale2.entries[0].id]);
});

test('validateGradingScale allows entries with optional blank percentage ranges', () => {
  const scale = createPresetScale('custom');
  scale.entries = scale.entries.map((e) => ({
    ...e,
    minPercent: undefined,
    maxPercent: undefined,
  }));
  assert.equal(validateGradingScale(scale).valid, true);
});

test('validateGradingScale rejects duplicate labels and empty scales', () => {
  const scale = createPresetScale('custom');
  scale.entries[1].label = 'a';
  assert.equal(validateGradingScale(scale).valid, false);

  scale.entries = [];
  assert.equal(validateGradingScale(scale).valid, false);
});

test('moveGradeEntry and findGradeEntry work safely', () => {
  const scale = createPresetScale('4.0-us');
  const firstId = scale.entries[0].id;
  const secondId = scale.entries[1].id;

  const movedDown = moveGradeEntry(scale.entries, 0, 'down');
  assert.equal(movedDown[0].id, secondId);
  assert.equal(movedDown[1].id, firstId);

  assert.equal(findGradeEntry(scale, firstId)?.label, 'A');
  assert.equal(findGradeEntry(scale, 'missing'), undefined);
});

test('mapPercentToGradeEntry resolves bands across 4.0, 5.0, 10.0, extra credit, and rangeless scales', () => {
  const scale4 = createPresetScale('4.0-us');
  assert.equal(mapPercentToGradeEntry(95, scale4)?.label, 'A');
  assert.equal(mapPercentToGradeEntry(90.9615, scale4)?.label, 'A-');
  assert.equal(mapPercentToGradeEntry(90.9615, scale4)?.gradePoints, 3.7);
  assert.equal(mapPercentToGradeEntry(92.996, scale4)?.label, 'A');
  assert.equal(mapPercentToGradeEntry(104, scale4)?.label, 'A');
  assert.equal(mapPercentToGradeEntry(55, scale4)?.label, 'F');

  const scale5 = createPresetScale('5.0');
  assert.equal(mapPercentToGradeEntry(85, scale5)?.gradePoints, 4.0);

  const scale10 = createPresetScale('10.0');
  assert.equal(mapPercentToGradeEntry(72, scale10)?.gradePoints, 8.0);

  const rangeless = createPresetScale('custom');
  rangeless.entries = rangeless.entries.map((e) => ({
    ...e,
    minPercent: undefined,
    maxPercent: undefined,
  }));
  assert.equal(mapPercentToGradeEntry(92, rangeless), undefined);
});
