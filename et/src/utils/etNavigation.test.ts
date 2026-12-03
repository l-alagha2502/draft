import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEtRouteHash, parseEtRouteHash } from './etNavigation';

test('parseEtRouteHash and buildEtRouteHash round-trip all ET routes accurately', () => {
  assert.deepEqual(parseEtRouteHash(''), {
    tab: 'overview',
    calculatorId: 'semester-gpa',
    mobileCalcWorkspace: false,
    subjectId: null,
  });

  assert.deepEqual(parseEtRouteHash('#overview'), {
    tab: 'overview',
    calculatorId: 'semester-gpa',
    mobileCalcWorkspace: false,
    subjectId: null,
  });

  assert.deepEqual(parseEtRouteHash('#calculators', 'weighted-grade'), {
    tab: 'calculators',
    calculatorId: 'weighted-grade',
    mobileCalcWorkspace: false,
    subjectId: null,
  });

  assert.deepEqual(parseEtRouteHash('#calculators/final-exam'), {
    tab: 'calculators',
    calculatorId: 'final-exam',
    mobileCalcWorkspace: true,
    subjectId: null,
  });

  // Unknown calculator slug falls back to calculator selector safely
  assert.deepEqual(parseEtRouteHash('#calculators/does-not-exist', 'average'), {
    tab: 'calculators',
    calculatorId: 'average',
    mobileCalcWorkspace: false,
    subjectId: null,
  });

  // Subject list vs encoded subject detail route
  assert.deepEqual(parseEtRouteHash('#subjects'), {
    tab: 'subjects',
    calculatorId: 'semester-gpa',
    mobileCalcWorkspace: false,
    subjectId: null,
  });

  assert.deepEqual(parseEtRouteHash('#subjects/subj_math%20101'), {
    tab: 'subjects',
    calculatorId: 'semester-gpa',
    mobileCalcWorkspace: false,
    subjectId: 'subj_math 101',
  });

  assert.deepEqual(parseEtRouteHash('#exams'), {
    tab: 'exams',
    calculatorId: 'semester-gpa',
    mobileCalcWorkspace: false,
    subjectId: null,
  });

  assert.deepEqual(parseEtRouteHash('#settings'), {
    tab: 'settings',
    calculatorId: 'semester-gpa',
    mobileCalcWorkspace: false,
    subjectId: null,
  });

  assert.equal(buildEtRouteHash({ tab: 'overview' }), '#overview');
  assert.equal(
    buildEtRouteHash({ tab: 'calculators', calculatorId: 'final-exam', mobileCalcWorkspace: false }),
    '#calculators',
  );
  assert.equal(
    buildEtRouteHash({ tab: 'calculators', calculatorId: 'final-exam', mobileCalcWorkspace: true }),
    '#calculators/final-exam',
  );
  assert.equal(buildEtRouteHash({ tab: 'subjects', subjectId: 'subj_1' }), '#subjects/subj_1');
  assert.equal(buildEtRouteHash({ tab: 'subjects', subjectId: null }), '#subjects');
  assert.equal(buildEtRouteHash({ tab: 'exams' }), '#exams');
  assert.equal(buildEtRouteHash({ tab: 'settings' }), '#settings');
});
