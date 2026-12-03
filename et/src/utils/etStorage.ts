import type {
  AccentColorId,
  AssessmentType,
  CalculatorWorkspaceState,
  CumulativeSemesterRow,
  EtSettings,
  Exam,
  ExamInput,
  Semester,
  SemesterInput,
  Subject,
  SubjectAssessment,
  SubjectInput,
  ThemeMode,
} from '../types/et';
import { calculateWeightedGrade } from './calculations';
import { createPresetScale, validateGradingScale } from './gradingScale';

export const CURRENT_ET_SCHEMA_VERSION = 3;

export const STORAGE_KEYS = {
  THEME: 'draft_theme',
  SETTINGS: 'draft_et_settings',
  SUBJECTS: 'draft_et_subjects',
  EXAMS: 'draft_et_exams',
  SEMESTERS: 'draft_et_semesters',
  CALCULATORS: 'draft_et_calculators',
  SCHEMA_VERSION: 'draft_et_schema_version',
} as const;

export const DEFAULT_SETTINGS: EtSettings = {
  theme: 'light',
  accentColor: 'ink',
  customAccentHex: '#2563eb',
  academic: {
    gradingSystem: 'percentage-standard',
    gpaScale: '4.0',
    decimalPrecision: 2,
    gradingScale: createPresetScale('4.0-us'),
  },
  calculations: {
    roundingMode: 'nearest',
    weightValidation: 'flexible',
  },
  overview: {
    showQuickActions: true,
    maxUpcomingExams: 4,
  },
};

export const SUBJECT_COLORS = [
  { id: 'zinc', label: 'Neutral', hex: '#52525b' },
  { id: 'blue', label: 'Cobalt', hex: '#2563eb' },
  { id: 'emerald', label: 'Emerald', hex: '#059669' },
  { id: 'amber', label: 'Amber', hex: '#d97706' },
  { id: 'rose', label: 'Rose', hex: '#e11d48' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
] as const;

export const ACCENT_OPTIONS: {
  id: Exclude<AccentColorId, 'custom'>;
  label: string;
  swatch: string;
}[] = [
  { id: 'ink', label: 'Draft Ink', swatch: '#18181b' },
  { id: 'blue', label: 'Cobalt', swatch: '#2563eb' },
  { id: 'emerald', label: 'Sage', swatch: '#059669' },
  { id: 'amber', label: 'Ochre', swatch: '#d97706' },
  { id: 'violet', label: 'Plum', swatch: '#6d28d9' },
];

export const ASSESSMENT_TYPE_OPTIONS: { id: AssessmentType; label: string }[] = [
  { id: 'assignment', label: 'Assignment' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'exam', label: 'Exam' },
  { id: 'project', label: 'Project' },
  { id: 'participation', label: 'Participation' },
  { id: 'custom', label: 'Custom' },
];

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function validateSubjectInput(input: SubjectInput): { valid: boolean; error?: string } {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { valid: false, error: 'Subject name is required.' };
  }
  if (input.creditHours !== undefined && input.creditHours.trim() !== '') {
    const num = Number(input.creditHours);
    if (!Number.isFinite(num) || num < 0 || num > 30) {
      return { valid: false, error: 'Credit hours must be a number between 0 and 30.' };
    }
  }
  return { valid: true };
}

export function createSubject(input: SubjectInput, existing?: Subject): Subject {
  const now = new Date().toISOString();
  const parsedCredits =
    input.creditHours !== undefined && input.creditHours.trim() !== ''
      ? Number(input.creditHours)
      : undefined;

  const resolvedSemesterId =
    'semesterId' in input ? input.semesterId || undefined : existing?.semesterId;

  return {
    id: existing?.id ?? generateId('subj'),
    name: input.name.trim(),
    semesterId: resolvedSemesterId,
    color: input.color || undefined,
    icon: input.icon || undefined,
    teacherName: input.teacherName?.trim() || undefined,
    creditHours:
      parsedCredits !== undefined && Number.isFinite(parsedCredits) ? parsedCredits : undefined,
    targetGrade: input.targetGrade?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    assessments: existing?.assessments,
    currentGrade: existing?.currentGrade,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function createAssessment(partial?: Partial<SubjectAssessment>): SubjectAssessment {
  return {
    id: partial?.id ?? generateId('assess'),
    name: partial?.name ?? '',
    type: partial?.type ?? 'assignment',
    customTypeLabel: partial?.customTypeLabel,
    weight: partial?.weight ?? '',
    mode: partial?.mode ?? 'percent',
    scorePercent: partial?.scorePercent ?? '',
    pointsEarned: partial?.pointsEarned ?? '',
    maxPoints: partial?.maxPoints ?? '',
    ungraded: partial?.ungraded ?? false,
    notes: partial?.notes,
  };
}

export function updateSubjectAssessments(
  subject: Subject,
  assessments: SubjectAssessment[],
): Subject {
  const weighted = calculateWeightedGrade(assessments);
  const nextCurrentGrade =
    weighted.status !== 'invalid' && weighted.currentAverage !== null
      ? weighted.currentAverage
      : undefined;

  return {
    ...subject,
    assessments,
    currentGrade: nextCurrentGrade,
    updatedAt: new Date().toISOString(),
  };
}

export function validateSemesterInput(
  input: SemesterInput,
  maxGpa: number,
): { valid: boolean; error?: string } {
  if (!input.name.trim()) {
    return { valid: false, error: 'Semester name is required.' };
  }
  if (input.startDate && input.endDate && input.startDate > input.endDate) {
    return { valid: false, error: 'Start date cannot be after end date.' };
  }
  if (input.kind === 'historical') {
    const rawGpa = (input.historicalGpa ?? '').trim();
    const rawCredits = (input.historicalCredits ?? '').trim();
    if (rawGpa !== '') {
      const gpa = Number(rawGpa);
      if (!Number.isFinite(gpa) || gpa < 0 || gpa > maxGpa + 1e-9) {
        return { valid: false, error: `GPA must be between 0 and ${maxGpa}.` };
      }
    }
    if (rawCredits !== '') {
      const credits = Number(rawCredits);
      if (!Number.isFinite(credits) || credits <= 0) {
        return { valid: false, error: 'Credit hours must be greater than 0.' };
      }
    }
  }
  return { valid: true };
}

export function createSemester(input: SemesterInput, existing?: Semester): Semester {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? generateId('sem'),
    name: input.name.trim(),
    kind: input.kind,
    isActive: input.isActive ?? existing?.isActive ?? false,
    startDate: input.startDate?.trim() || undefined,
    endDate: input.endDate?.trim() || undefined,
    historicalGpa: input.kind === 'historical' ? input.historicalGpa?.trim() ?? '' : undefined,
    historicalCredits:
      input.kind === 'historical' ? input.historicalCredits?.trim() ?? '' : undefined,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function setActiveSemesterInList(semesters: Semester[], activeId: string): Semester[] {
  const now = new Date().toISOString();
  return semesters.map((sem) =>
    sem.id === activeId
      ? { ...sem, isActive: true, updatedAt: now }
      : sem.isActive
        ? { ...sem, isActive: false, updatedAt: now }
        : sem,
  );
}

export function filterSubjects(subjects: Subject[], query: string): Subject[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return subjects;
  return subjects.filter((s) => {
    const haystack = [s.name, s.teacherName ?? '', s.targetGrade ?? '', s.notes ?? '']
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(year, month - 1, day);
  return (
    check.getFullYear() === year &&
    check.getMonth() === month - 1 &&
    check.getDate() === day
  );
}

export function validateExamInput(input: ExamInput): { valid: boolean; error?: string } {
  if (!input.name.trim()) {
    return { valid: false, error: 'Exam name is required.' };
  }
  if (!input.date || !isValidCalendarDate(input.date)) {
    return { valid: false, error: 'Please choose a valid exam date.' };
  }
  return { valid: true };
}

export function createExam(input: ExamInput, existing?: Exam): Exam {
  const now = new Date().toISOString();
  return {
    id: existing?.id ?? generateId('exam'),
    name: input.name.trim(),
    subjectId: input.subjectId || undefined,
    date: input.date,
    time: input.time?.trim() || undefined,
    description: input.description?.trim() || undefined,
    color: input.color || undefined,
    completed: existing?.completed ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export function partitionExams(exams: Exam[]): { upcoming: Exam[]; completed: Exam[] } {
  const sortAsc = (a: Exam, b: Exam) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;
    return (a.time ?? '23:59').localeCompare(b.time ?? '23:59');
  };

  const sortDesc = (a: Exam, b: Exam) => b.date.localeCompare(a.date);

  const upcoming = exams.filter((e) => !e.completed).sort(sortAsc);
  const completed = exams.filter((e) => e.completed).sort(sortDesc);

  return { upcoming, completed };
}

export function formatExamDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDaysUntilExam(dateStr: string, referenceDate: Date = new Date()): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return 0;
  const target = new Date(year, month - 1, day);
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDaysUntilLabel(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1) return `In ${days} days`;
  if (days === -1) return 'Yesterday';
  return `${Math.abs(days)} days ago`;
}

// Safe browser storage helpers
function safeGetStorage(override?: Storage | null): Storage | null {
  if (override) return override;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadThemePreference(storageOverride?: Storage | null): ThemeMode {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return 'light';
  const stored = storage.getItem(STORAGE_KEYS.THEME);
  return stored === 'dark' ? 'dark' : 'light';
}

export function saveThemePreference(theme: ThemeMode, storageOverride?: Storage | null): void {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return;
  storage.setItem(STORAGE_KEYS.THEME, theme);
}

export function normalizeSettings(
  parsed: Partial<EtSettings> | null | undefined,
  theme: ThemeMode,
): EtSettings {
  if (!parsed || typeof parsed !== 'object') {
    return { ...DEFAULT_SETTINGS, theme };
  }
  const candidateScale = parsed.academic?.gradingScale;
  const validScale =
    candidateScale && validateGradingScale(candidateScale).valid
      ? candidateScale
      : createPresetScale('4.0-us');

  const rawPrecision = parsed.academic?.decimalPrecision;
  const decimalPrecision: 1 | 2 | 3 =
    rawPrecision === 1 || rawPrecision === 2 || rawPrecision === 3
      ? rawPrecision
      : DEFAULT_SETTINGS.academic.decimalPrecision;

  const rawRounding = parsed.calculations?.roundingMode;
  const roundingMode: EtSettings['calculations']['roundingMode'] =
    rawRounding === 'nearest' || rawRounding === 'floor' || rawRounding === 'ceil'
      ? rawRounding
      : DEFAULT_SETTINGS.calculations.roundingMode;

  const rawAccent = parsed.accentColor;
  const accentColor: AccentColorId =
    rawAccent === 'ink' ||
    rawAccent === 'blue' ||
    rawAccent === 'emerald' ||
    rawAccent === 'amber' ||
    rawAccent === 'violet' ||
    rawAccent === 'custom'
      ? rawAccent
      : DEFAULT_SETTINGS.accentColor;

  const rawCustomHex =
    typeof parsed.customAccentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.customAccentHex.trim())
      ? parsed.customAccentHex.trim().toLowerCase()
      : DEFAULT_SETTINGS.customAccentHex;

  const rawMaxExams = parsed.overview?.maxUpcomingExams;
  const maxUpcomingExams =
    typeof rawMaxExams === 'number' && Number.isFinite(rawMaxExams) && rawMaxExams >= 1
      ? Math.min(20, Math.round(rawMaxExams))
      : DEFAULT_SETTINGS.overview.maxUpcomingExams;

  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    theme,
    accentColor,
    customAccentHex: rawCustomHex,
    academic: {
      ...DEFAULT_SETTINGS.academic,
      ...(parsed.academic ?? {}),
      decimalPrecision,
      gradingScale: validScale,
    },
    calculations: {
      ...DEFAULT_SETTINGS.calculations,
      ...(parsed.calculations ?? {}),
      roundingMode,
    },
    overview: {
      ...DEFAULT_SETTINGS.overview,
      ...(parsed.overview ?? {}),
      showQuickActions:
        typeof parsed.overview?.showQuickActions === 'boolean'
          ? parsed.overview.showQuickActions
          : DEFAULT_SETTINGS.overview.showQuickActions,
      maxUpcomingExams,
    },
  };
}

export function loadSettings(storageOverride?: Storage | null): EtSettings {
  const storage = safeGetStorage(storageOverride);
  const theme = loadThemePreference(storage);
  if (!storage) return { ...DEFAULT_SETTINGS, theme };
  try {
    const raw = storage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS, theme };
    const parsed = JSON.parse(raw) as Partial<EtSettings>;
    return normalizeSettings(parsed, theme);
  } catch {
    return { ...DEFAULT_SETTINGS, theme };
  }
}

export function saveSettings(settings: EtSettings, storageOverride?: Storage | null): void {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return;
  saveThemePreference(settings.theme, storage);
  storage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadSubjects(storageOverride?: Storage | null): Subject[] {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.SUBJECTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSubjects(subjects: Subject[], storageOverride?: Storage | null): void {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return;
  storage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
}

export function loadExams(storageOverride?: Storage | null): Exam[] {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.EXAMS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExams(exams: Exam[], storageOverride?: Storage | null): void {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return;
  storage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(exams));
}

export function loadSemesters(storageOverride?: Storage | null): Semester[] {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEYS.SEMESTERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSemesters(semesters: Semester[], storageOverride?: Storage | null): void {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return;
  storage.setItem(STORAGE_KEYS.SEMESTERS, JSON.stringify(semesters));
}

export function clearAllEtData(storageOverride?: Storage | null): void {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return;
  storage.removeItem(STORAGE_KEYS.SUBJECTS);
  storage.removeItem(STORAGE_KEYS.EXAMS);
  storage.removeItem(STORAGE_KEYS.SEMESTERS);
  storage.removeItem(STORAGE_KEYS.CALCULATORS);
  storage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(CURRENT_ET_SCHEMA_VERSION));
}

export const DEFAULT_CALCULATOR_STATE: CalculatorWorkspaceState = {
  semesterCourses: [],
  cumulativeMode: 'previous-gpa',
  cumulativePreviousGpa: '',
  cumulativePreviousCredits: '',
  cumulativeCurrentGpa: '',
  cumulativeCurrentCredits: '',
  cumulativeSemesters: [],
  weightedAssessments: [],
  selectedWeightedSubjectId: null,
  finalExamMode: 'current-average',
  finalExamCurrentValue: '',
  finalExamWeight: '',
  finalExamTarget: '',
  finalExamHypothetical: '',
  pctOfNumPercent: '',
  pctOfNumValue: '',
  pctChangeOriginal: '',
  pctChangeNew: '',
  pctDiffFirst: '',
  pctDiffSecond: '',
  averageValues: ['', '', ''],
  ptsToPctEarned: '',
  ptsToPctTotal: '',
  pctToPtsPercent: '',
  pctToPtsTotal: '',
};

export function normalizeCalculatorState(
  parsed: Partial<CalculatorWorkspaceState> | null | undefined,
): CalculatorWorkspaceState {
  if (!parsed || typeof parsed !== 'object') {
    return { ...DEFAULT_CALCULATOR_STATE };
  }
  return {
    ...DEFAULT_CALCULATOR_STATE,
    ...parsed,
    semesterCourses: Array.isArray(parsed.semesterCourses) ? parsed.semesterCourses : [],
    cumulativeSemesters: Array.isArray(parsed.cumulativeSemesters)
      ? parsed.cumulativeSemesters
      : [],
    weightedAssessments: Array.isArray(parsed.weightedAssessments)
      ? parsed.weightedAssessments
      : [],
    selectedWeightedSubjectId:
      typeof parsed.selectedWeightedSubjectId === 'string'
        ? parsed.selectedWeightedSubjectId
        : null,
    averageValues:
      Array.isArray(parsed.averageValues) && parsed.averageValues.length > 0
        ? parsed.averageValues
        : ['', '', ''],
  };
}

export function loadCalculatorState(storageOverride?: Storage | null): CalculatorWorkspaceState {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return { ...DEFAULT_CALCULATOR_STATE };
  try {
    const raw = storage.getItem(STORAGE_KEYS.CALCULATORS);
    if (!raw) return { ...DEFAULT_CALCULATOR_STATE };
    const parsed = JSON.parse(raw) as Partial<CalculatorWorkspaceState>;
    return normalizeCalculatorState(parsed);
  } catch {
    return { ...DEFAULT_CALCULATOR_STATE };
  }
}

export function saveCalculatorState(
  state: CalculatorWorkspaceState,
  storageOverride?: Storage | null,
): void {
  const storage = safeGetStorage(storageOverride);
  if (!storage) return;
  storage.setItem(STORAGE_KEYS.CALCULATORS, JSON.stringify(state));
}

function normalizeSubjectRecord(raw: unknown): Subject | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.name !== 'string' || !obj.name.trim()) {
    return null;
  }
  const assessments = Array.isArray(obj.assessments)
    ? obj.assessments
        .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
        .map((item) =>
          createAssessment({
            id: typeof item.id === 'string' ? item.id : undefined,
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
            customTypeLabel:
              typeof item.customTypeLabel === 'string' ? item.customTypeLabel : undefined,
            weight: typeof item.weight === 'string' ? item.weight : String(item.weight ?? ''),
            mode: item.mode === 'points' ? 'points' : 'percent',
            scorePercent:
              typeof item.scorePercent === 'string'
                ? item.scorePercent
                : String(item.scorePercent ?? ''),
            pointsEarned:
              typeof item.pointsEarned === 'string'
                ? item.pointsEarned
                : String(item.pointsEarned ?? ''),
            maxPoints:
              typeof item.maxPoints === 'string' ? item.maxPoints : String(item.maxPoints ?? ''),
            ungraded: Boolean(item.ungraded),
            notes: typeof item.notes === 'string' ? item.notes : undefined,
          }),
        )
    : undefined;

  const now = new Date().toISOString();
  return {
    id: obj.id,
    name: obj.name.trim(),
    semesterId: typeof obj.semesterId === 'string' && obj.semesterId ? obj.semesterId : undefined,
    color: typeof obj.color === 'string' ? obj.color : undefined,
    icon: typeof obj.icon === 'string' ? (obj.icon as Subject['icon']) : undefined,
    teacherName: typeof obj.teacherName === 'string' ? obj.teacherName : undefined,
    creditHours:
      typeof obj.creditHours === 'number' && Number.isFinite(obj.creditHours)
        ? obj.creditHours
        : undefined,
    targetGrade: typeof obj.targetGrade === 'string' ? obj.targetGrade : undefined,
    notes: typeof obj.notes === 'string' ? obj.notes : undefined,
    assessments,
    currentGrade:
      typeof obj.currentGrade === 'number' && Number.isFinite(obj.currentGrade)
        ? obj.currentGrade
        : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
  };
}

function safeReadJsonWithQuarantine<T>(
  storage: Storage,
  key: string,
  fallback: T,
  validator: (parsed: unknown) => T | null,
  notices: string[],
  label: string,
): T {
  const raw = storage.getItem(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    const validated = validator(parsed);
    if (validated === null) {
      storage.setItem(`draft_et_corrupted_${key}`, raw);
      notices.push(`Saved ${label} data had an unexpected format. The raw data was preserved safely.`);
      return fallback;
    }
    return validated;
  } catch {
    storage.setItem(`draft_et_corrupted_${key}`, raw);
    notices.push(`Saved ${label} data could not be parsed. A backup copy was preserved in local storage.`);
    return fallback;
  }
}

export interface MigratedEtData {
  settings: EtSettings;
  subjects: Subject[];
  exams: Exam[];
  semesters: Semester[];
  calculatorState: CalculatorWorkspaceState;
  migrationNotices: string[];
}

export function migrateEtStorage(storageOverride?: Storage | null): MigratedEtData {
  const storage = safeGetStorage(storageOverride);
  if (!storage) {
    return {
      settings: { ...DEFAULT_SETTINGS },
      subjects: [],
      exams: [],
      semesters: [],
      calculatorState: { ...DEFAULT_CALCULATOR_STATE },
      migrationNotices: [],
    };
  }

  const migrationNotices: string[] = [];
  const theme = loadThemePreference(storage);

  const settings = safeReadJsonWithQuarantine(
    storage,
    STORAGE_KEYS.SETTINGS,
    { ...DEFAULT_SETTINGS, theme },
    (parsed) =>
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? normalizeSettings(parsed as Partial<EtSettings>, theme)
        : null,
    migrationNotices,
    'settings',
  );

  let subjects = safeReadJsonWithQuarantine<Subject[]>(
    storage,
    STORAGE_KEYS.SUBJECTS,
    [],
    (parsed) =>
      Array.isArray(parsed)
        ? parsed.map(normalizeSubjectRecord).filter((s): s is Subject => s !== null)
        : null,
    migrationNotices,
    'subjects',
  );

  const exams = safeReadJsonWithQuarantine<Exam[]>(
    storage,
    STORAGE_KEYS.EXAMS,
    [],
    (parsed) => (Array.isArray(parsed) ? (parsed as Exam[]) : null),
    migrationNotices,
    'exams',
  );

  let semesters = safeReadJsonWithQuarantine<Semester[]>(
    storage,
    STORAGE_KEYS.SEMESTERS,
    [],
    (parsed) => (Array.isArray(parsed) ? (parsed as Semester[]) : null),
    migrationNotices,
    'semesters',
  );

  const calculatorState = safeReadJsonWithQuarantine<CalculatorWorkspaceState>(
    storage,
    STORAGE_KEYS.CALCULATORS,
    { ...DEFAULT_CALCULATOR_STATE },
    (parsed) =>
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? normalizeCalculatorState(parsed as Partial<CalculatorWorkspaceState>)
        : null,
    migrationNotices,
    'calculator',
  );

  const rawVersion = storage.getItem(STORAGE_KEYS.SCHEMA_VERSION);
  const currentVersion = rawVersion ? Number(rawVersion) : 0;

  if (!Number.isFinite(currentVersion) || currentVersion < CURRENT_ET_SCHEMA_VERSION) {
    const now = new Date().toISOString();
    const existingIds = new Set(semesters.map((s) => s.id));

    // Upgrade Phase 2 cumulativeSemesters rows into unified historical Semester records
    const legacyHistoricalRows: CumulativeSemesterRow[] = calculatorState.cumulativeSemesters ?? [];
    for (let i = 0; i < legacyHistoricalRows.length; i++) {
      const row = legacyHistoricalRows[i];
      if (!row || typeof row.id !== 'string' || existingIds.has(row.id)) continue;
      semesters.push({
        id: row.id,
        name: row.label?.trim() || `Previous semester ${i + 1}`,
        kind: 'historical',
        isActive: false,
        historicalGpa: row.gpa ?? '',
        historicalCredits: row.credits ?? '',
        createdAt: now,
        updatedAt: now,
      });
      existingIds.add(row.id);
    }

    // Ensure a default active tracked semester exists on initial upgrade / first run
    const trackedSemesters = semesters.filter((s) => s.kind === 'tracked');
    let activeTracked = trackedSemesters.find((s) => s.isActive);

    if (trackedSemesters.length === 0) {
      const defaultTracked = createSemester({
        name: 'Semester 1',
        kind: 'tracked',
        isActive: true,
      });
      semesters = [...semesters, defaultTracked];
      activeTracked = defaultTracked;
    } else if (!activeTracked) {
      const fallbackId = trackedSemesters[0].id;
      semesters = setActiveSemesterInList(semesters, fallbackId);
      activeTracked = semesters.find((s) => s.id === fallbackId);
    }

    // Assign any legacy unassigned subjects to the active tracked semester
    if (activeTracked) {
      let assignedAny = false;
      subjects = subjects.map((subj) => {
        if (!subj.semesterId) {
          assignedAny = true;
          return { ...subj, semesterId: activeTracked!.id };
        }
        return subj;
      });
      if (assignedAny) {
        saveSubjects(subjects, storage);
      }
    }

    saveSemesters(semesters, storage);
    storage.setItem(STORAGE_KEYS.SCHEMA_VERSION, String(CURRENT_ET_SCHEMA_VERSION));
  }

  return {
    settings,
    subjects,
    exams,
    semesters,
    calculatorState,
    migrationNotices,
  };
}


