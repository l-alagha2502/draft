import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBackupBundle,
  buildExportBackup,
  getBackupFilename,
  parseAndValidateBackup,
  serializeBackupJson,
} from './etBackup';
import {
  DEFAULT_CALCULATOR_STATE,
  DEFAULT_SETTINGS,
  createAssessment,
  createExam,
  createSemester,
  createSubject,
} from './etStorage';

test('buildExportBackup, serializeBackupJson, and parseAndValidateBackup round-trip cleanly', () => {
  const sem = createSemester({ name: 'Fall 2026', kind: 'tracked', isActive: true });
  const subj = {
    ...createSubject({ name: 'Calculus I', semesterId: sem.id, creditHours: '4' }),
    assessments: [createAssessment({ name: 'Quiz 1', weight: '20', scorePercent: '92' })],
  };
  const exam = createExam({ name: 'Final', date: '2026-12-18', subjectId: subj.id });

  const bundle = {
    settings: DEFAULT_SETTINGS,
    subjects: [subj],
    exams: [exam],
    semesters: [sem],
    calculatorState: DEFAULT_CALCULATOR_STATE,
  };

  const payload = buildExportBackup(bundle);
  const raw = serializeBackupJson(payload);
  const parsed = parseAndValidateBackup(raw);

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.summary.subjectCount, 1);
    assert.equal(parsed.summary.assessmentCount, 1);
    assert.equal(parsed.summary.examCount, 1);
    assert.equal(parsed.summary.semesterCount, 1);
  }
  assert.equal(getBackupFilename(new Date(2026, 11, 2)), 'draft-et-backup-2026-12-02.json');
});

test('parseAndValidateBackup rejects malformed JSON, future versions, invalid dates, and missing fields safely', () => {
  assert.equal(parseAndValidateBackup('').ok, false);
  assert.equal(parseAndValidateBackup('{not json').ok, false);
  assert.equal(parseAndValidateBackup('[]').ok, false);
  assert.equal(
    parseAndValidateBackup(JSON.stringify({ app: 'OtherApp', schemaVersion: 3 })).ok,
    false,
  );
  // Future incompatible schemaVersion rejected
  const futureVer = parseAndValidateBackup(
    JSON.stringify({
      app: 'Draft ET',
      schemaVersion: 999,
      settings: DEFAULT_SETTINGS,
      subjects: [],
      exams: [],
      semesters: [],
    }),
  );
  assert.equal(futureVer.ok, false);

  // Invalid subject name rejected
  assert.equal(
    parseAndValidateBackup(
      JSON.stringify({
        app: 'Draft ET',
        schemaVersion: 3,
        settings: DEFAULT_SETTINGS,
        subjects: [{ id: 's1', name: '' }],
        exams: [],
        semesters: [],
      }),
    ).ok,
    false,
  );

  // Impossible exam calendar date rejected
  assert.equal(
    parseAndValidateBackup(
      JSON.stringify({
        app: 'Draft ET',
        schemaVersion: 3,
        settings: DEFAULT_SETTINGS,
        subjects: [],
        exams: [{ id: 'e1', name: 'Final', date: '2026-02-31' }],
        semesters: [],
      }),
    ).ok,
    false,
  );

  // Out-of-bounds negative creditHours are sanitized safely to undefined
  const negCredits = parseAndValidateBackup(
    JSON.stringify({
      app: 'Draft ET',
      schemaVersion: 3,
      settings: DEFAULT_SETTINGS,
      subjects: [{ id: 's1', name: 'Physics', creditHours: -5 }],
      exams: [],
      semesters: [],
    }),
  );
  assert.equal(negCredits.ok, true);
  if (negCredits.ok) {
    assert.equal(negCredits.payload.subjects[0].creditHours, undefined);
  }
});

test('applyBackupBundle supports replace and deduplicated merge without duplicates', () => {
  const sem1 = createSemester({ name: 'Sem 1', kind: 'tracked', isActive: true });
  const sem2 = createSemester({
    name: 'Prior Sem',
    kind: 'historical',
    isActive: false,
    historicalGpa: '3.5',
    historicalCredits: '15',
  });
  const subj1 = {
    ...createSubject({ name: 'Math', semesterId: sem1.id, creditHours: '3' }),
    assessments: [createAssessment({ id: 'a1', name: 'HW1', weight: '10', scorePercent: '90' })],
  };
  const exam1 = createExam({ name: 'Exam 1', date: '2026-12-10', subjectId: subj1.id });

  const current = {
    settings: DEFAULT_SETTINGS,
    subjects: [subj1],
    exams: [exam1],
    semesters: [sem1],
    calculatorState: DEFAULT_CALCULATOR_STATE,
  };

  const incomingPayload = buildExportBackup({
    settings: DEFAULT_SETTINGS,
    subjects: [
      {
        ...subj1,
        assessments: [
          createAssessment({ id: 'a1', name: 'HW1', weight: '10', scorePercent: '90' }),
          createAssessment({ id: 'a2', name: 'Midterm', weight: '30', scorePercent: '85' }),
        ],
      },
      createSubject({ name: 'Chemistry', semesterId: sem1.id, creditHours: '4' }),
    ],
    exams: [exam1, createExam({ name: 'Exam 2', date: '2026-12-15' })],
    semesters: [sem1, sem2],
    calculatorState: DEFAULT_CALCULATOR_STATE,
  });

  const merged = applyBackupBundle(current, incomingPayload, 'merge');
  assert.equal(merged.subjects.length, 2); // Math deduplicated + Chemistry added
  assert.equal(merged.subjects[0].assessments?.length, 2); // a1 deduplicated + a2 merged
  assert.equal(merged.exams.length, 2);
  assert.equal(merged.semesters.length, 2);
  assert.equal(merged.semesters.filter((s) => s.isActive).length, 1);

  const replaced = applyBackupBundle(current, incomingPayload, 'replace');
  assert.equal(replaced.subjects.length, 2);
  assert.equal(replaced.semesters.length, 2);
});
