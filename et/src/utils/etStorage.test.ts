import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_ET_SCHEMA_VERSION,
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  clearAllEtData,
  createAssessment,
  createExam,
  createSemester,
  createSubject,
  filterSubjects,
  formatDaysUntilLabel,
  getDaysUntilExam,
  isValidCalendarDate,
  migrateEtStorage,
  normalizeSettings,
  partitionExams,
  setActiveSemesterInList,
  updateSubjectAssessments,
  validateExamInput,
  validateSemesterInput,
  validateSubjectInput,
} from './etStorage';

function createMemoryStorage(seed: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(seed));
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

test('validateSubjectInput enforces required name and credit bounds', () => {
  assert.equal(validateSubjectInput({ name: '   ' }).valid, false);
  assert.equal(validateSubjectInput({ name: 'Organic Chemistry' }).valid, true);
  assert.equal(validateSubjectInput({ name: 'Physics', creditHours: '-1' }).valid, false);
  assert.equal(validateSubjectInput({ name: 'Physics', creditHours: '4' }).valid, true);
});

test('createSubject trims fields, supports semesterId, and preserves optional fields as undefined when blank', () => {
  const created = createSubject({
    name: '  Linear Algebra  ',
    semesterId: 'sem_1',
    teacherName: '   ',
    creditHours: '3',
    targetGrade: '90%',
  });
  assert.equal(created.name, 'Linear Algebra');
  assert.equal(created.semesterId, 'sem_1');
  assert.equal(created.teacherName, undefined);
  assert.equal(created.creditHours, 3);
  assert.equal(created.targetGrade, '90%');
});

test('updateSubjectAssessments computes currentGrade from valid assessments and clears when ungraded', () => {
  const subj = createSubject({ name: 'Biology', creditHours: '4' });
  const a1 = createAssessment({ name: 'Quiz 1', weight: '20', scorePercent: '88' });
  const updated = updateSubjectAssessments(subj, [a1]);
  assert.equal(updated.assessments?.length, 1);
  assert.ok(Math.abs((updated.currentGrade ?? 0) - 88) < 1e-9);

  const cleared = updateSubjectAssessments(updated, [
    createAssessment({ name: 'Quiz 1', weight: '20', ungraded: true }),
  ]);
  assert.equal(cleared.currentGrade, undefined);
});

test('filterSubjects matches across name, teacher, and notes', () => {
  const s1 = createSubject({ name: 'Calculus II', teacherName: 'Dr. Rivera' });
  const s2 = createSubject({ name: 'Macroeconomics', notes: 'Focus on monetary policy' });
  assert.equal(filterSubjects([s1, s2], '').length, 2);
  assert.deepEqual(
    filterSubjects([s1, s2], 'rivera').map((s) => s.name),
    ['Calculus II'],
  );
  assert.deepEqual(
    filterSubjects([s1, s2], 'monetary').map((s) => s.name),
    ['Macroeconomics'],
  );
});

test('validateExamInput requires name and valid YYYY-MM-DD calendar date', () => {
  assert.equal(validateExamInput({ name: '', date: '2026-12-15' }).valid, false);
  assert.equal(validateExamInput({ name: 'Midterm', date: '' }).valid, false);
  assert.equal(validateExamInput({ name: 'Midterm', date: '2026-02-31' }).valid, false);
  assert.equal(validateExamInput({ name: 'Midterm', date: '2024-02-29' }).valid, true);
  assert.equal(validateExamInput({ name: 'Midterm', date: '2025-02-29' }).valid, false);
  assert.equal(validateExamInput({ name: 'Midterm', date: '2026-12-15' }).valid, true);
  assert.equal(isValidCalendarDate('2026-13-01'), false);
});

test('partitionExams separates and sorts upcoming and completed exams', () => {
  const e1 = createExam({ name: 'Late Exam', date: '2026-12-20', time: '09:00' });
  const e2 = createExam({ name: 'Early Exam', date: '2026-12-10', time: '14:00' });
  const e3 = { ...createExam({ name: 'Done Exam', date: '2026-11-28' }), completed: true };

  const { upcoming, completed } = partitionExams([e1, e2, e3]);
  assert.deepEqual(
    upcoming.map((e) => e.name),
    ['Early Exam', 'Late Exam'],
  );
  assert.deepEqual(
    completed.map((e) => e.name),
    ['Done Exam'],
  );
});

test('getDaysUntilExam and formatDaysUntilLabel compute relative days accurately', () => {
  const ref = new Date(2026, 11, 1); // Dec 1, 2026
  assert.equal(getDaysUntilExam('2026-12-01', ref), 0);
  assert.equal(getDaysUntilExam('2026-12-02', ref), 1);
  assert.equal(getDaysUntilExam('2026-12-06', ref), 5);
  assert.equal(formatDaysUntilLabel(0), 'Today');
  assert.equal(formatDaysUntilLabel(1), 'Tomorrow');
  assert.equal(formatDaysUntilLabel(5), 'In 5 days');
});

test('validateSemesterInput and setActiveSemesterInList manage semester integrity', () => {
  assert.equal(validateSemesterInput({ name: '  ', kind: 'tracked' }, 4).valid, false);
  assert.equal(
    validateSemesterInput(
      { name: 'Fall 2026', kind: 'tracked', startDate: '2026-12-01', endDate: '2026-09-01' },
      4,
    ).valid,
    false,
  );
  assert.equal(
    validateSemesterInput(
      { name: 'Spring 2025', kind: 'historical', historicalGpa: '4.5', historicalCredits: '15' },
      4,
    ).valid,
    false,
  );

  const s1 = createSemester({ name: 'Sem 1', kind: 'tracked', isActive: true });
  const s2 = createSemester({ name: 'Sem 2', kind: 'tracked', isActive: false });
  const switched = setActiveSemesterInList([s1, s2], s2.id);
  assert.equal(switched[0].isActive, false);
  assert.equal(switched[1].isActive, true);
});

test('normalizeSettings sanitizes corrupted precision, rounding, and accent settings safely', () => {
  const corrupted = {
    theme: 'invalid',
    accentColor: 'neon-pink',
    customAccentHex: 'not-a-color',
    academic: {
      decimalPrecision: 99,
    },
    calculations: {
      roundingMode: 'bogus',
    },
    overview: {
      showQuickActions: 'yes',
      maxUpcomingExams: 999,
    },
  } as unknown as Parameters<typeof normalizeSettings>[0];

  const normalized = normalizeSettings(corrupted, 'light');
  assert.equal(normalized.theme, 'light');
  assert.equal(normalized.accentColor, DEFAULT_SETTINGS.accentColor);
  assert.equal(normalized.customAccentHex, DEFAULT_SETTINGS.customAccentHex);
  assert.equal(normalized.academic.decimalPrecision, 2);
  assert.equal(normalized.calculations.roundingMode, 'nearest');
  assert.equal(normalized.overview.showQuickActions, true);
  assert.equal(normalized.overview.maxUpcomingExams, 20);
  const negNormalized = normalizeSettings(
    { overview: { showQuickActions: false, maxUpcomingExams: -5 } },
    'dark',
  );
  assert.equal(negNormalized.overview.maxUpcomingExams, 4);
});

test('migrateEtStorage upgrades Phase 2 storage idempotently and quarantines malformed JSON', () => {
  const legacySubject = createSubject({ name: 'Physics', creditHours: '4' });
  const legacyExam = createExam({ name: 'Midterm', date: '2026-11-15', subjectId: legacySubject.id });
  const storage = createMemoryStorage({
    [STORAGE_KEYS.THEME]: 'dark',
    [STORAGE_KEYS.SUBJECTS]: JSON.stringify([legacySubject]),
    [STORAGE_KEYS.EXAMS]: JSON.stringify([legacyExam]),
    [STORAGE_KEYS.CALCULATORS]: JSON.stringify({
      cumulativeSemesters: [
        { id: 'hist_1', label: 'Fall 2024', gpa: '3.60', credits: '15' },
      ],
    }),
  });

  const firstRun = migrateEtStorage(storage);
  assert.equal(firstRun.settings.theme, 'dark');
  assert.equal(firstRun.subjects.length, 1);
  assert.equal(firstRun.exams.length, 1);
  assert.equal(firstRun.semesters.length, 2); // hist_1 + default active Semester 1
  const active = firstRun.semesters.find((s) => s.kind === 'tracked' && s.isActive);
  assert.ok(active);
  assert.equal(firstRun.subjects[0].semesterId, active.id);
  assert.equal(storage.getItem(STORAGE_KEYS.SCHEMA_VERSION), String(CURRENT_ET_SCHEMA_VERSION));

  // Deleting migrated historical semester must NOT be resurrected on second migration pass
  const remaining = firstRun.semesters.filter((s) => s.id !== 'hist_1');
  storage.setItem(STORAGE_KEYS.SEMESTERS, JSON.stringify(remaining));
  const secondRun = migrateEtStorage(storage);
  assert.equal(secondRun.semesters.length, 1);

  // Corrupted JSON is quarantined safely without losing raw text
  const corruptedStorage = createMemoryStorage({
    [STORAGE_KEYS.SUBJECTS]: '{bad json!!!',
  });
  const badRes = migrateEtStorage(corruptedStorage);
  assert.equal(badRes.subjects.length, 0);
  assert.equal(badRes.migrationNotices.length, 1);
  assert.equal(
    corruptedStorage.getItem(`draft_et_corrupted_${STORAGE_KEYS.SUBJECTS}`),
    '{bad json!!!',
  );

  // clearAllEtData resets data cleanly
  clearAllEtData(storage);
  assert.equal(storage.getItem(STORAGE_KEYS.SUBJECTS), null);
  assert.equal(storage.getItem(STORAGE_KEYS.EXAMS), null);
  assert.equal(storage.getItem(STORAGE_KEYS.SEMESTERS), null);
  assert.equal(storage.getItem(STORAGE_KEYS.CALCULATORS), null);
});


