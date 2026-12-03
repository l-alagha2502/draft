import type {
  CalculatorWorkspaceState,
  DraftEtBackupPayload,
  EtSettings,
  Exam,
  Semester,
  Subject,
  SubjectAssessment,
} from '../types/et';
import {
  CURRENT_ET_SCHEMA_VERSION,
  createAssessment,
  isValidCalendarDate,
  normalizeCalculatorState,
  normalizeSettings,
} from './etStorage';
import { validateGradingScale } from './gradingScale';

export interface BackupDataBundle {
  settings: EtSettings;
  subjects: Subject[];
  exams: Exam[];
  semesters: Semester[];
  calculatorState: CalculatorWorkspaceState;
}

export interface BackupSummary {
  schemaVersion: number;
  exportedAt: string;
  subjectCount: number;
  assessmentCount: number;
  examCount: number;
  semesterCount: number;
}

export type BackupParseResult =
  | { ok: true; payload: DraftEtBackupPayload; summary: BackupSummary }
  | { ok: false; error: string };

export function getBackupFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `draft-et-backup-${yyyy}-${mm}-${dd}.json`;
}

export function buildExportBackup(data: BackupDataBundle): DraftEtBackupPayload {
  return {
    app: 'Draft ET',
    schemaVersion: CURRENT_ET_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    settings: data.settings,
    subjects: data.subjects,
    exams: data.exams,
    semesters: data.semesters,
    calculatorState: data.calculatorState,
  };
}

export function serializeBackupJson(payload: DraftEtBackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

function validateAndNormalizeAssessment(raw: unknown): SubjectAssessment | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  return createAssessment({
    id: item.id,
    name: typeof item.name === 'string' ? item.name : '',
    type:
      item.type === 'exam' ||
      item.type === 'quiz' ||
      item.type === 'assignment' ||
      item.type === 'project' ||
      item.type === 'participation' ||
      item.type === 'custom'
        ? item.type
        : 'assignment',
    customTypeLabel: typeof item.customTypeLabel === 'string' ? item.customTypeLabel : undefined,
    weight: typeof item.weight === 'string' ? item.weight : String(item.weight ?? ''),
    mode: item.mode === 'points' ? 'points' : 'percent',
    scorePercent:
      typeof item.scorePercent === 'string' ? item.scorePercent : String(item.scorePercent ?? ''),
    pointsEarned:
      typeof item.pointsEarned === 'string' ? item.pointsEarned : String(item.pointsEarned ?? ''),
    maxPoints: typeof item.maxPoints === 'string' ? item.maxPoints : String(item.maxPoints ?? ''),
    ungraded: Boolean(item.ungraded),
    notes: typeof item.notes === 'string' ? item.notes : undefined,
  });
}

function validateAndNormalizeSubject(raw: unknown): Subject | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.name !== 'string' || !item.name.trim()) return null;

  let assessments: SubjectAssessment[] | undefined;
  if (item.assessments !== undefined) {
    if (!Array.isArray(item.assessments)) return null;
    assessments = [];
    for (const row of item.assessments) {
      const normalized = validateAndNormalizeAssessment(row);
      if (!normalized) return null;
      assessments.push(normalized);
    }
  }

  const now = new Date().toISOString();
  return {
    id: item.id,
    name: item.name.trim(),
    semesterId: typeof item.semesterId === 'string' && item.semesterId ? item.semesterId : undefined,
    color: typeof item.color === 'string' ? item.color : undefined,
    icon: typeof item.icon === 'string' ? (item.icon as Subject['icon']) : undefined,
    teacherName: typeof item.teacherName === 'string' ? item.teacherName : undefined,
    creditHours:
      typeof item.creditHours === 'number' &&
      Number.isFinite(item.creditHours) &&
      item.creditHours >= 0 &&
      item.creditHours <= 30
        ? item.creditHours
        : undefined,
    targetGrade: typeof item.targetGrade === 'string' ? item.targetGrade : undefined,
    notes: typeof item.notes === 'string' ? item.notes : undefined,
    assessments,
    currentGrade:
      typeof item.currentGrade === 'number' && Number.isFinite(item.currentGrade)
        ? item.currentGrade
        : undefined,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
  };
}

function validateAndNormalizeExam(raw: unknown): Exam | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.name !== 'string' || !item.name.trim()) return null;
  if (typeof item.date !== 'string' || !isValidCalendarDate(item.date)) return null;

  const now = new Date().toISOString();
  return {
    id: item.id,
    name: item.name.trim(),
    subjectId: typeof item.subjectId === 'string' && item.subjectId ? item.subjectId : undefined,
    date: item.date,
    time: typeof item.time === 'string' ? item.time : undefined,
    description: typeof item.description === 'string' ? item.description : undefined,
    color: typeof item.color === 'string' ? item.color : undefined,
    completed: Boolean(item.completed),
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
  };
}

function validateAndNormalizeSemester(raw: unknown): Semester | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.name !== 'string' || !item.name.trim()) return null;
  if (item.kind !== 'tracked' && item.kind !== 'historical') return null;

  const now = new Date().toISOString();
  return {
    id: item.id,
    name: item.name.trim(),
    kind: item.kind,
    isActive: Boolean(item.isActive),
    startDate: typeof item.startDate === 'string' && item.startDate ? item.startDate : undefined,
    endDate: typeof item.endDate === 'string' && item.endDate ? item.endDate : undefined,
    historicalGpa:
      item.kind === 'historical'
        ? typeof item.historicalGpa === 'string'
          ? item.historicalGpa
          : ''
        : undefined,
    historicalCredits:
      item.kind === 'historical'
        ? typeof item.historicalCredits === 'string'
          ? item.historicalCredits
          : ''
        : undefined,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : now,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : now,
  };
}

export function parseAndValidateBackup(rawJson: string): BackupParseResult {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file. Could not parse backup contents.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Invalid backup format: expected a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'Draft ET') {
    return {
      ok: false,
      error: 'Unrecognized backup file. Expected a Draft ET JSON export ("app": "Draft ET").',
    };
  }

  if (
    typeof obj.schemaVersion !== 'number' ||
    !Number.isFinite(obj.schemaVersion) ||
    !Number.isInteger(obj.schemaVersion) ||
    obj.schemaVersion < 1
  ) {
    return { ok: false, error: 'Backup file is missing a valid schemaVersion.' };
  }

  if (obj.schemaVersion > CURRENT_ET_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Incompatible backup version (v${obj.schemaVersion}). This version of Draft ET supports up to v${CURRENT_ET_SCHEMA_VERSION}.`,
    };
  }

  if (!obj.settings || typeof obj.settings !== 'object' || Array.isArray(obj.settings)) {
    return { ok: false, error: 'Backup file is missing valid settings.' };
  }

  const rawSettings = obj.settings as Partial<EtSettings>;
  const scaleCandidate = rawSettings.academic?.gradingScale;
  if (scaleCandidate && !validateGradingScale(scaleCandidate).valid) {
    return { ok: false, error: 'Backup file contains an invalid grading scale configuration.' };
  }

  const theme = rawSettings.theme === 'dark' ? 'dark' : 'light';
  const settings = normalizeSettings(rawSettings, theme);

  if (!Array.isArray(obj.subjects)) {
    return { ok: false, error: 'Backup file is missing a valid subjects list.' };
  }
  const subjects: Subject[] = [];
  for (const s of obj.subjects) {
    const normalized = validateAndNormalizeSubject(s);
    if (!normalized) {
      return { ok: false, error: 'Backup file contains a malformed subject record.' };
    }
    subjects.push(normalized);
  }

  if (!Array.isArray(obj.exams)) {
    return { ok: false, error: 'Backup file is missing a valid exams list.' };
  }
  const exams: Exam[] = [];
  for (const ex of obj.exams) {
    const normalized = validateAndNormalizeExam(ex);
    if (!normalized) {
      return { ok: false, error: 'Backup file contains a malformed exam record.' };
    }
    exams.push(normalized);
  }

  const rawSemesters = obj.semesters ?? [];
  if (!Array.isArray(rawSemesters)) {
    return { ok: false, error: 'Backup file contains an invalid semesters list.' };
  }
  const semesters: Semester[] = [];
  for (const sem of rawSemesters) {
    const normalized = validateAndNormalizeSemester(sem);
    if (!normalized) {
      return { ok: false, error: 'Backup file contains a malformed semester record.' };
    }
    semesters.push(normalized);
  }

  if (
    obj.calculatorState !== undefined &&
    (typeof obj.calculatorState !== 'object' || obj.calculatorState === null || Array.isArray(obj.calculatorState))
  ) {
    return { ok: false, error: 'Backup file contains malformed calculator state.' };
  }
  const calculatorState = normalizeCalculatorState(
    (obj.calculatorState as Partial<CalculatorWorkspaceState> | undefined) ?? {},
  );

  const exportedAt =
    typeof obj.exportedAt === 'string' && obj.exportedAt ? obj.exportedAt : new Date().toISOString();

  const assessmentCount = subjects.reduce(
    (sum, s) => sum + (s.assessments ? s.assessments.length : 0),
    0,
  );

  const payload: DraftEtBackupPayload = {
    app: 'Draft ET',
    schemaVersion: obj.schemaVersion,
    exportedAt,
    settings,
    subjects,
    exams,
    semesters,
    calculatorState,
  };

  return {
    ok: true,
    payload,
    summary: {
      schemaVersion: obj.schemaVersion,
      exportedAt,
      subjectCount: subjects.length,
      assessmentCount,
      examCount: exams.length,
      semesterCount: semesters.length,
    },
  };
}

function dedupeSingleActiveSemester(semesters: Semester[]): Semester[] {
  let foundActive = false;
  return semesters.map((sem) => {
    if (sem.isActive && !foundActive) {
      foundActive = true;
      return sem;
    }
    if (sem.isActive) {
      return { ...sem, isActive: false };
    }
    return sem;
  });
}

export function applyBackupBundle(
  current: BackupDataBundle,
  imported: DraftEtBackupPayload,
  mode: 'replace' | 'merge',
): BackupDataBundle {
  if (mode === 'replace') {
    return {
      settings: imported.settings,
      subjects: imported.subjects,
      exams: imported.exams,
      semesters: dedupeSingleActiveSemester(imported.semesters),
      calculatorState: imported.calculatorState,
    };
  }

  // Merge by stable ID without creating duplicates
  const mergedSemesters = [...current.semesters];
  const existingSemIds = new Set(mergedSemesters.map((s) => s.id));
  for (const sem of imported.semesters) {
    if (!existingSemIds.has(sem.id)) {
      mergedSemesters.push({
        ...sem,
        isActive: false, // Keep current active semester on merge unless none existed
      });
      existingSemIds.add(sem.id);
    }
  }
  const hasActive = mergedSemesters.some((s) => s.isActive);
  const finalSemesters = hasActive
    ? dedupeSingleActiveSemester(mergedSemesters)
    : dedupeSingleActiveSemester(
        mergedSemesters.map((sem, idx) =>
          idx === 0 && sem.kind === 'tracked' ? { ...sem, isActive: true } : sem,
        ),
      );

  const mergedSubjectsMap = new Map<string, Subject>();
  for (const subj of current.subjects) {
    mergedSubjectsMap.set(subj.id, subj);
  }
  for (const incoming of imported.subjects) {
    const existing = mergedSubjectsMap.get(incoming.id);
    if (!existing) {
      mergedSubjectsMap.set(incoming.id, incoming);
    } else {
      // Merge unique assessments by ID if incoming has items missing locally
      const existingAssessments = existing.assessments ?? [];
      const existingAssessIds = new Set(existingAssessments.map((a) => a.id));
      const newAssessments = (incoming.assessments ?? []).filter(
        (a) => !existingAssessIds.has(a.id),
      );
      if (newAssessments.length > 0) {
        mergedSubjectsMap.set(incoming.id, {
          ...existing,
          assessments: [...existingAssessments, ...newAssessments],
        });
      }
    }
  }

  const mergedExams = [...current.exams];
  const existingExamIds = new Set(mergedExams.map((e) => e.id));
  for (const exam of imported.exams) {
    if (!existingExamIds.has(exam.id)) {
      mergedExams.push(exam);
      existingExamIds.add(exam.id);
    }
  }

  return {
    settings: current.settings,
    subjects: Array.from(mergedSubjectsMap.values()),
    exams: mergedExams,
    semesters: finalSemesters,
    calculatorState: current.calculatorState,
  };
}
