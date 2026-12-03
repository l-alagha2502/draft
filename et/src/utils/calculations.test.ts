import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSemesterGpaHistory,
  buildUnifiedGpaHistory,
  calculateAverage,
  calculateCumulativeFromPrevious,
  calculateCumulativeFromSemesters,
  calculateFinalExam,
  calculatePercentageChange,
  calculatePercentageDifference,
  calculatePercentageOfNumber,
  calculatePercentageToPoints,
  calculatePointsToPercentage,
  calculateSemesterGpa,
  calculateWeightedGrade,
  computeCumulativeFromUnifiedSemesters,
  computeSubjectAcademicSummary,
  computeUnifiedSemesterSummaries,
  formatCalculatedNumber,
  roundValue,
} from './calculations';
import { createPresetScale } from './gradingScale';
import type { Semester, Subject } from '../types/et';

// ----------------------------------------------------------------------------
// Rounding & formatting
// ----------------------------------------------------------------------------
test('roundValue and formatCalculatedNumber handle precision and rounding modes', () => {
  assert.equal(roundValue(3.456, 2, 'nearest'), 3.46);
  assert.equal(roundValue(3.456, 2, 'floor'), 3.45);
  assert.equal(roundValue(3.451, 2, 'ceil'), 3.46);
  assert.equal(formatCalculatedNumber(2.3, 2, 'floor'), '2.30');
  assert.equal(formatCalculatedNumber(3.75, 1, 'nearest'), '3.8');
  assert.equal(formatCalculatedNumber(3.7512, 3, 'nearest'), '3.751');
});

// ----------------------------------------------------------------------------
// GPA Calculators
// ----------------------------------------------------------------------------
test('Semester GPA handles empty, single, multiple courses, zero credits, and scale switches', () => {
  const scale4 = createPresetScale('4.0-us');

  // Empty
  const empty = calculateSemesterGpa([], scale4);
  assert.equal(empty.status, 'empty');
  assert.equal(empty.gpa, null);

  // Single course
  const one = calculateSemesterGpa(
    [{ id: '1', name: 'Math', creditHours: '4', gradeId: 'g_a' }],
    scale4,
  );
  assert.equal(one.status, 'valid');
  assert.equal(one.gpa, 4.0);
  assert.equal(one.totalCredits, 4);

  // Multiple courses with different credit hours
  // (4 * 4.0 + 3 * 3.3 + 2 * 3.0) / 9 = (16 + 9.9 + 6) / 9 = 31.9 / 9 = 3.544444...
  const multi = calculateSemesterGpa(
    [
      { id: '1', name: 'Math', creditHours: '4', gradeId: 'g_a' },
      { id: '2', name: 'Biology', creditHours: '3', gradeId: 'g_bp' },
      { id: '3', name: 'History', creditHours: '2', gradeId: 'g_b' },
    ],
    scale4,
  );
  assert.equal(multi.status, 'valid');
  assert.ok(Math.abs((multi.gpa ?? 0) - 31.9 / 9) < 1e-12);
  assert.equal(multi.totalCredits, 9);

  // Zero credit hours -> invalid (prevents division by zero)
  const zero = calculateSemesterGpa(
    [{ id: '1', name: 'Seminar', creditHours: '0', gradeId: 'g_a' }],
    scale4,
  );
  assert.equal(zero.status, 'invalid');
  assert.equal(zero.gpa, null);

  // Switching scale flags unmapped gradeIds without mutating inputs
  const scale5 = createPresetScale('5.0');
  const unmapped = calculateSemesterGpa(
    [{ id: '1', name: 'Math', creditHours: '4', gradeId: 'g_a' }],
    scale5,
  );
  assert.equal(unmapped.status, 'invalid');
  assert.equal(unmapped.hasUnmappedGrades, true);

  // Valid on 5.0 scale
  const on5 = calculateSemesterGpa(
    [
      { id: '1', name: 'Math', creditHours: '4', gradeId: 'g5_a' },
      { id: '2', name: 'CS', creditHours: '2', gradeId: 'g5_b' },
    ],
    scale5,
  );
  assert.equal(on5.status, 'valid');
  assert.ok(Math.abs((on5.gpa ?? 0) - (4 * 5 + 2 * 4) / 6) < 1e-12);
});

test('Cumulative GPA handles previous GPA method and previous semesters method', () => {
  // Method 1: Previous GPA
  const prevRes = calculateCumulativeFromPrevious({
    previousGpa: '3.5',
    previousCredits: '30',
    currentGpa: '3.9',
    currentCredits: '15',
    maxGpa: 4.0,
  });
  assert.equal(prevRes.status, 'valid');
  assert.ok(Math.abs((prevRes.gpa ?? 0) - (3.5 * 30 + 3.9 * 15) / 45) < 1e-12);
  assert.equal(prevRes.totalCredits, 45);

  // Rejects GPA > maxGpa
  const overMax = calculateCumulativeFromPrevious({
    previousGpa: '4.5',
    previousCredits: '30',
    currentGpa: '3.9',
    currentCredits: '15',
    maxGpa: 4.0,
  });
  assert.equal(overMax.status, 'invalid');

  // Rejects zero combined credits
  const zeroCredits = calculateCumulativeFromPrevious({
    previousGpa: '3.5',
    previousCredits: '0',
    currentGpa: '3.9',
    currentCredits: '0',
    maxGpa: 4.0,
  });
  assert.equal(zeroCredits.status, 'invalid');

  // Method 2: Semesters list
  const sems = calculateCumulativeFromSemesters(
    [
      { id: 's1', label: 'Sem 1', gpa: '3.2', credits: '15' },
      { id: 's2', label: 'Sem 2', gpa: '3.8', credits: '15' },
      { id: 's3', label: 'Sem 3', gpa: '4.0', credits: '12' },
    ],
    4.0,
  );
  assert.equal(sems.status, 'valid');
  assert.ok(Math.abs((sems.gpa ?? 0) - (3.2 * 15 + 3.8 * 15 + 4.0 * 12) / 42) < 1e-12);
  assert.equal(sems.totalCredits, 42);
});

test('buildSemesterGpaHistory preserves chronological order and skips invalid entries', () => {
  assert.deepEqual(buildSemesterGpaHistory([], 4.0), []);

  const one = buildSemesterGpaHistory(
    [{ id: 's1', label: 'Fall 2025', gpa: '3.65', credits: '15' }],
    4.0,
  );
  assert.deepEqual(one, [{ id: 's1', label: 'Fall 2025', gpa: 3.65 }]);

  const multi = buildSemesterGpaHistory(
    [
      { id: 's1', label: 'Fall 2024', gpa: '3.2', credits: '15' },
      { id: 's2', label: '', gpa: '3.75', credits: '' },
      { id: 's3', label: 'Bad GPA', gpa: '4.5', credits: '15' },
      { id: 's4', label: 'Spring 2025', gpa: '3.9', credits: '16' },
    ],
    4.0,
  );
  assert.deepEqual(multi, [
    { id: 's1', label: 'Fall 2024', gpa: 3.2 },
    { id: 's2', label: 'Semester 2', gpa: 3.75 },
    { id: 's4', label: 'Spring 2025', gpa: 3.9 },
  ]);
});

// ----------------------------------------------------------------------------
// Weighted Grade Calculator
// ----------------------------------------------------------------------------
test('Weighted Grade Calculator distinguishes graded average from ungraded assessments', () => {
  // Prompt example: Homework 20%@90, Quizzes 20%@85, Midterm 25%@78, Final 35% ungraded
  const partial = calculateWeightedGrade([
    {
      id: '1',
      name: 'Homework',
      weight: '20',
      mode: 'percent',
      scorePercent: '90',
      pointsEarned: '',
      maxPoints: '',
      ungraded: false,
    },
    {
      id: '2',
      name: 'Quizzes',
      weight: '20',
      mode: 'percent',
      scorePercent: '85',
      pointsEarned: '',
      maxPoints: '',
      ungraded: false,
    },
    {
      id: '3',
      name: 'Midterm',
      weight: '25',
      mode: 'percent',
      scorePercent: '78',
      pointsEarned: '',
      maxPoints: '',
      ungraded: false,
    },
    {
      id: '4',
      name: 'Final',
      weight: '35',
      mode: 'percent',
      scorePercent: '',
      pointsEarned: '',
      maxPoints: '',
      ungraded: true,
    },
  ]);

  assert.equal(partial.status, 'valid');
  assert.equal(partial.gradedWeight, 65);
  assert.equal(partial.ungradedWeight, 35);
  assert.equal(partial.remainingWeight, 35);
  // 18 + 17 + 19.5 = 54.5 earned contribution
  assert.ok(Math.abs(partial.earnedContribution - 54.5) < 1e-12);
  // Current average = 54.5 / 65 * 100 = 83.8461538...
  assert.ok(Math.abs((partial.currentAverage ?? 0) - (54.5 / 65) * 100) < 1e-12);
  assert.ok(Math.abs(partial.minPossibleFinal - 54.5) < 1e-12);
  assert.ok(Math.abs(partial.maxPossibleFinal - 89.5) < 1e-12);

  // Points mode + weights < 100%
  const pointsMode = calculateWeightedGrade([
    {
      id: '1',
      name: 'Lab',
      weight: '40',
      mode: 'points',
      scorePercent: '',
      pointsEarned: '45',
      maxPoints: '50',
      ungraded: false,
    },
  ]);
  assert.equal(pointsMode.status, 'valid');
  assert.equal(pointsMode.currentAverage, 90);
  assert.equal(pointsMode.earnedContribution, 36);
  assert.equal(pointsMode.unassignedWeight, 60);

  // Weights > 100% -> invalid (never normalized)
  const over100 = calculateWeightedGrade([
    {
      id: '1',
      name: 'A',
      weight: '60',
      mode: 'percent',
      scorePercent: '90',
      pointsEarned: '',
      maxPoints: '',
      ungraded: false,
    },
    {
      id: '2',
      name: 'B',
      weight: '50',
      mode: 'percent',
      scorePercent: '80',
      pointsEarned: '',
      maxPoints: '',
      ungraded: false,
    },
  ]);
  assert.equal(over100.status, 'invalid');
  assert.equal(over100.currentAverage, null);

  // All ungraded -> incomplete, never 0 average
  const allUngraded = calculateWeightedGrade([
    {
      id: '1',
      name: 'Final',
      weight: '100',
      mode: 'percent',
      scorePercent: '',
      pointsEarned: '',
      maxPoints: '',
      ungraded: true,
    },
  ]);
  assert.equal(allUngraded.status, 'incomplete');
  assert.equal(allUngraded.currentAverage, null);
});

// ----------------------------------------------------------------------------
// Final Exam Calculator
// ----------------------------------------------------------------------------
test('Final Exam Calculator handles achievable, impossible, achieved, hypothetical, and invalid cases', () => {
  // Achievable: current 84%, weight 25%, target 86% -> (86 - 84*0.75)/0.25 = (86 - 63)/0.25 = 92%
  const achievable = calculateFinalExam({
    mode: 'current-average',
    currentValue: '84',
    examWeight: '25',
    targetGrade: '86',
    hypotheticalScore: '80',
  });
  assert.equal(achievable.status, 'valid');
  assert.equal(achievable.outcome, 'achievable');
  assert.ok(Math.abs((achievable.requiredScore ?? 0) - 92) < 1e-12);
  assert.ok(Math.abs((achievable.hypotheticalOverall ?? 0) - 83) < 1e-12);

  // Impossible: current 70%, weight 20%, target 90% -> max possible = 70*0.8 + 20 = 76% -> req 170%
  const impossible = calculateFinalExam({
    mode: 'current-average',
    currentValue: '70',
    examWeight: '20',
    targetGrade: '90',
  });
  assert.equal(impossible.status, 'valid');
  assert.equal(impossible.outcome, 'impossible');
  assert.ok((impossible.requiredScore ?? 0) > 100);

  // Already achieved: current 95%, weight 10%, target 80% -> min possible = 95*0.9 = 85.5%
  const achieved = calculateFinalExam({
    mode: 'current-average',
    currentValue: '95',
    examWeight: '10',
    targetGrade: '80',
  });
  assert.equal(achieved.status, 'valid');
  assert.equal(achieved.outcome, 'achieved');
  assert.ok((achieved.requiredScore ?? 1) <= 0);

  // Weighted contribution mode: earned 54.5 out of 65%, exam 35%, target 80% -> (80 - 54.5)/0.35 = 72.8571...
  const contrib = calculateFinalExam({
    mode: 'weighted-contribution',
    currentValue: '54.5',
    examWeight: '35',
    targetGrade: '80',
  });
  assert.equal(contrib.status, 'valid');
  assert.equal(contrib.outcome, 'achievable');
  assert.ok(Math.abs((contrib.requiredScore ?? 0) - (80 - 54.5) / 0.35) < 1e-12);

  // Zero exam weight -> invalid
  const zeroWeight = calculateFinalExam({
    mode: 'current-average',
    currentValue: '85',
    examWeight: '0',
    targetGrade: '90',
  });
  assert.equal(zeroWeight.status, 'invalid');

  // Invalid percentage > 100 -> invalid
  const badPct = calculateFinalExam({
    mode: 'current-average',
    currentValue: '105',
    examWeight: '25',
    targetGrade: '90',
  });
  assert.equal(badPct.status, 'invalid');

  // Floating-point exact boundary: 70% on 70% completed + 30% exam targeting 79% -> exact 100% achievable
  const exact100 = calculateFinalExam({
    mode: 'current-average',
    currentValue: '70',
    examWeight: '30',
    targetGrade: '79',
  });
  assert.equal(exact100.status, 'valid');
  assert.equal(exact100.outcome, 'achievable');
  assert.ok(Math.abs((exact100.requiredScore ?? 0) - 100) < 1e-9);

  // Invalid hypothetical exam score produces clear error
  const badWhatIf = calculateFinalExam({
    mode: 'current-average',
    currentValue: '80',
    examWeight: '25',
    targetGrade: '85',
    hypotheticalScore: '120',
  });
  assert.equal(badWhatIf.hypotheticalOverall, null);
  assert.ok(badWhatIf.hypotheticalError);
});

// ----------------------------------------------------------------------------
// Quick Tools
// ----------------------------------------------------------------------------
test('Quick Tools handle standard, decimal, zero, negative, and division-by-zero inputs', () => {
  // Percentage of a number
  assert.equal(calculatePercentageOfNumber('20', '150').value, 30);
  assert.equal(calculatePercentageOfNumber('12.5', '80').value, 10);
  assert.equal(calculatePercentageOfNumber('0', '150').value, 0);
  assert.equal(calculatePercentageOfNumber('10', '-50').value, -5);

  // Percentage change
  assert.equal(calculatePercentageChange('80', '100').value, 25);
  assert.equal(calculatePercentageChange('100', '75').value, -25);
  assert.equal(calculatePercentageChange('0', '50').status, 'invalid');

  // Percentage difference
  const pd = calculatePercentageDifference('80', '100');
  assert.equal(pd.status, 'valid');
  assert.ok(Math.abs((pd.value ?? 0) - (20 / 90) * 100) < 1e-12);
  assert.equal(calculatePercentageDifference('0', '0').status, 'invalid');
  assert.equal(calculatePercentageDifference('-10', '10').status, 'invalid');

  // Average calculator (ignores blanks)
  const avg = calculateAverage(['80', '', '90', '  ', '100']);
  assert.equal(avg.status, 'valid');
  assert.equal(avg.count, 3);
  assert.equal(avg.mean, 90);
  assert.equal(avg.sum, 270);
  assert.equal(calculateAverage(['', '  ']).status, 'empty');

  // Points to percentage
  assert.equal(calculatePointsToPercentage('42', '50').value, 84);
  assert.equal(calculatePointsToPercentage('42', '0').status, 'invalid');

  // Percentage to points
  assert.equal(calculatePercentageToPoints('84.5', '50').value, 42.25);
  assert.equal(calculatePercentageToPoints('84', '0').status, 'invalid');
});

// ----------------------------------------------------------------------------
// Shared Subject, Unified Semester & Cumulative Academic Engine (Phase 3)
// ----------------------------------------------------------------------------
function makeTestSubject(overrides: Partial<Subject> & { id: string; name: string }): Subject {
  return {
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeTestSemester(overrides: Partial<Semester> & { id: string; name: string; kind: Semester['kind'] }): Semester {
  return {
    isActive: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('computeSubjectAcademicSummary calculates live grade, weight breakdown, status, and GPA mapping', () => {
  const scale4 = createPresetScale('4.0-us');

  // Empty assessments -> not-graded
  const emptySubj = makeTestSubject({ id: 's1', name: 'Biology', creditHours: 3, assessments: [] });
  const emptySummary = computeSubjectAcademicSummary(emptySubj, scale4);
  assert.equal(emptySummary.status, 'not-graded');
  assert.equal(emptySummary.currentGrade, null);
  assert.equal(emptySummary.gpaPoints, null);

  // Mixed percent + points + ungraded -> exact calculation:
  // Assignment 1: 12% @ 95% -> 11.40 earned
  // Quiz 1: 14% @ 17.5/20 (87.5%) -> 12.25 earned
  // Midterm: 16% ungraded
  // Total graded weight = 26%, earned = 23.65, average = (23.65 / 26) * 100 = 90.961538...
  // Ungraded = 16%, declared = 42%, unassigned = 58%
  const mixedSubj = makeTestSubject({
    id: 's2',
    name: 'Calculus II',
    creditHours: 4,
    assessments: [
      {
        id: 'a1',
        name: 'Assignment 1',
        type: 'assignment',
        weight: '12',
        mode: 'percent',
        scorePercent: '95',
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
      {
        id: 'a2',
        name: 'Quiz 1',
        type: 'quiz',
        weight: '14',
        mode: 'points',
        scorePercent: '',
        pointsEarned: '17.5',
        maxPoints: '20',
        ungraded: false,
      },
      {
        id: 'a3',
        name: 'Midterm',
        type: 'exam',
        weight: '16',
        mode: 'percent',
        scorePercent: '',
        pointsEarned: '',
        maxPoints: '',
        ungraded: true,
      },
    ],
  });

  const mixedSummary = computeSubjectAcademicSummary(mixedSubj, scale4);
  assert.equal(mixedSummary.status, 'in-progress');
  assert.ok(Math.abs((mixedSummary.currentGrade ?? 0) - 90.9615384615) < 1e-6);
  assert.ok(Math.abs(mixedSummary.weightedResult.earnedContribution - 23.65) < 1e-9);
  assert.equal(mixedSummary.weightedResult.gradedWeight, 26);
  assert.equal(mixedSummary.weightedResult.ungradedWeight, 16);
  assert.equal(mixedSummary.weightedResult.unassignedWeight, 58);
  assert.equal(mixedSummary.gradeEntry?.label, 'A-');
  assert.equal(mixedSummary.gpaPoints, 3.7);
  assert.equal(mixedSummary.gpaReason, undefined);

  // Fully graded 100% -> graded status
  const fullSubj = makeTestSubject({
    id: 's3',
    name: 'Linear Algebra',
    creditHours: 3,
    assessments: [
      {
        id: 'a4',
        name: 'Final',
        type: 'exam',
        weight: '100',
        mode: 'percent',
        scorePercent: '94',
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
    ],
  });
  const fullSummary = computeSubjectAcademicSummary(fullSubj, scale4);
  assert.equal(fullSummary.status, 'graded');
  assert.equal(fullSummary.gradeEntry?.label, 'A');
  assert.equal(fullSummary.gpaPoints, 4.0);

  // Over 100% weights -> invalid status
  const overWeightSubj = makeTestSubject({
    id: 's4',
    name: 'Chemistry',
    creditHours: 4,
    assessments: [
      {
        id: 'a5',
        name: 'Part 1',
        type: 'exam',
        weight: '60',
        mode: 'percent',
        scorePercent: '85',
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
      {
        id: 'a6',
        name: 'Part 2',
        type: 'exam',
        weight: '50',
        mode: 'percent',
        scorePercent: '90',
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
    ],
  });
  const overSummary = computeSubjectAcademicSummary(overWeightSubj, scale4);
  assert.equal(overSummary.status, 'invalid');
  assert.equal(overSummary.currentGrade, null);

  // Missing credit hours gives helpful gpaReason while still computing grade
  const noCreditSubj = makeTestSubject({
    id: 's5',
    name: 'Seminar',
    assessments: [
      {
        id: 'a7',
        name: 'Essay',
        type: 'assignment',
        weight: '100',
        mode: 'percent',
        scorePercent: '88',
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
    ],
  });
  const noCreditSummary = computeSubjectAcademicSummary(noCreditSubj, scale4);
  assert.equal(noCreditSummary.status, 'graded');
  assert.equal(noCreditSummary.currentGrade, 88);
  assert.ok(noCreditSummary.gpaReason?.includes('credit hours'));
});

test('computeUnifiedSemesterSummaries, computeCumulativeFromUnifiedSemesters, and buildUnifiedGpaHistory integrate without double-counting', () => {
  const scale4 = createPresetScale('4.0-us');

  const semHist = makeTestSemester({
    id: 'sem-hist',
    name: 'Fall 2025',
    kind: 'historical',
    historicalGpa: '3.6',
    historicalCredits: '15',
  });
  const semActive = makeTestSemester({
    id: 'sem-active',
    name: 'Spring 2026',
    kind: 'tracked',
    isActive: true,
  });
  const semEmpty = makeTestSemester({
    id: 'sem-empty',
    name: 'Summer 2026',
    kind: 'tracked',
  });

  const subjCalc = makeTestSubject({
    id: 'subj-1',
    name: 'Calculus II',
    semesterId: 'sem-active',
    creditHours: 4,
    assessments: [
      {
        id: 'x1',
        name: 'Exam 1',
        type: 'exam',
        weight: '100',
        mode: 'percent',
        scorePercent: '91', // A- = 3.7
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
    ],
  });
  const subjNoCredits = makeTestSubject({
    id: 'subj-2',
    name: 'Lab Pass/Fail',
    semesterId: 'sem-active',
    assessments: [
      {
        id: 'x2',
        name: 'Lab',
        type: 'assignment',
        weight: '100',
        mode: 'percent',
        scorePercent: '100',
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
    ],
  });

  const summaries = computeUnifiedSemesterSummaries(
    [semHist, semActive, semEmpty],
    [subjCalc, subjNoCredits],
    scale4,
  );

  assert.equal(summaries[0].status, 'valid');
  assert.equal(summaries[0].gpa, 3.6);
  assert.equal(summaries[0].credits, 15);

  assert.equal(summaries[1].status, 'valid');
  assert.equal(summaries[1].gpa, 3.7);
  assert.equal(summaries[1].credits, 4);
  assert.equal(summaries[1].includedSubjectCount, 1);
  assert.equal(summaries[1].excludedSubjects.length, 1);

  assert.equal(summaries[2].status, 'empty');

  // Cumulative across all valid semesters: (3.6 * 15 + 3.7 * 4) / 19 = (54 + 14.8) / 19 = 68.8 / 19 = 3.62105...
  const cumAll = computeCumulativeFromUnifiedSemesters(summaries);
  assert.equal(cumAll.status, 'valid');
  assert.equal(cumAll.totalCredits, 19);
  assert.equal(cumAll.includedSemesterCount, 2);
  assert.ok(Math.abs((cumAll.gpa ?? 0) - 68.8 / 19) < 1e-9);

  // Excluding active semester prevents double-counting when syncing prior GPA + active semester
  const cumPriorOnly = computeCumulativeFromUnifiedSemesters(summaries, {
    excludeActiveSemester: true,
  });
  assert.equal(cumPriorOnly.status, 'valid');
  assert.equal(cumPriorOnly.totalCredits, 15);
  assert.equal(cumPriorOnly.gpa, 3.6);

  // History includes only valid non-empty semesters
  const history = buildUnifiedGpaHistory(summaries);
  assert.deepEqual(history, [
    { id: 'sem-hist', label: 'Fall 2025', gpa: 3.6 },
    { id: 'sem-active', label: 'Spring 2026', gpa: 3.7 },
  ]);
});

test('Weighted Grade & Subject Summary exact mixed case: 26% @ 91% + 16% ungraded = 58% unassigned, 74% remaining, 23.66-97.66%', () => {
  const scale4 = createPresetScale('4.0-us');
  const subject = makeTestSubject({
    id: 'subj-exact',
    name: 'Organic Chemistry',
    creditHours: 4,
    assessments: [
      {
        id: 'g1',
        name: 'Coursework',
        type: 'assignment',
        weight: '26',
        mode: 'percent',
        scorePercent: '91',
        pointsEarned: '',
        maxPoints: '',
        ungraded: false,
      },
      {
        id: 'u1',
        name: 'Midterm',
        type: 'exam',
        weight: '16',
        mode: 'percent',
        scorePercent: '',
        pointsEarned: '',
        maxPoints: '',
        ungraded: true,
      },
    ],
  });

  const summary = computeSubjectAcademicSummary(subject, scale4);
  assert.equal(summary.status, 'in-progress');
  assert.equal(summary.currentGrade, 91);
  assert.ok(Math.abs(summary.weightedResult.earnedContribution - 23.66) < 1e-12);
  assert.equal(summary.weightedResult.gradedWeight, 26);
  assert.equal(summary.weightedResult.ungradedWeight, 16);
  assert.equal(summary.weightedResult.unassignedWeight, 58);
  assert.equal(summary.weightedResult.remainingWeight, 74);
  assert.ok(Math.abs(summary.weightedResult.minPossibleFinal - 23.66) < 1e-12);
  assert.ok(Math.abs(summary.weightedResult.maxPossibleFinal - 97.66) < 1e-12);
  assert.equal(summary.gradeEntry?.label, 'A-');
  assert.equal(summary.gpaPoints, 3.7);
});

test('Extra credit score > 100%, percentage change near zero, and floating point GPA boundaries', () => {
  const scale4 = createPresetScale('4.0-us');
  const bonus = calculateWeightedGrade([
    {
      id: 'b1',
      name: 'Quiz with bonus',
      weight: '100',
      mode: 'points',
      scorePercent: '',
      pointsEarned: '55',
      maxPoints: '50',
      ungraded: false,
    },
  ]);
  assert.equal(bonus.status, 'valid');
  assert.ok(Math.abs((bonus.currentAverage ?? 0) - 110) < 1e-12);

  // Percentage change tiny non-zero rounds to 0.00 under nearest 2 decimals
  const tinyChange = calculatePercentageChange('100000', '100001');
  assert.equal(tinyChange.status, 'valid');
  assert.equal(roundValue(tinyChange.value ?? 99, 2, 'nearest'), 0);

  // Cumulative boundary: invalid empty/negative values rejected cleanly
  assert.equal(
    calculateCumulativeFromSemesters([{ id: 's1', label: 'Sem', gpa: '-0.1', credits: '12' }], 4.0)
      .status,
    'invalid',
  );
  assert.equal(
    calculateSemesterGpa([{ id: 'c1', name: 'Course', creditHours: '0', gradeId: 'g_a' }], scale4)
      .status,
    'invalid',
  );
});


